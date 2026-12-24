import { compare } from "@/lib/match";
import { feedback } from "@/lib/gemini";
import mammoth from "mammoth";

class InputError extends Error {}

async function read(value: FormDataEntryValue | null, label: string) {
  let text = "";
  if (typeof value === "string") text = value;
  else if (value) {
    if (value.size > 5 * 1024 * 1024)
      throw new InputError("Choose a file under 5 MB.");
    const buffer = Buffer.from(await value.arrayBuffer());
    try {
      switch (value.name.split(".").pop()?.toLowerCase()) {
        case "txt":
          text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
          break;
        case "docx":
          text = (await mammoth.extractRawText({ buffer })).value;
          break;
        case "pdf": {
          const parse = (await import("pdf-parse/lib/pdf-parse.js")).default;
          text = (await parse(buffer)).text;
          break;
        }
        default:
          throw new Error();
      }
    } catch {
      throw new InputError(
        "Could not read the " +
          label +
          ". Use a readable PDF, DOCX or UTF-8 TXT file, or paste text.",
      );
    }
  }
  text = text.trim();
  if (text.length < 20 || text.includes("\0") || !/\p{L}/u.test(text))
    throw new InputError(
      "Provide at least 20 characters of readable " +
        label +
        " text. For scans, paste the text instead.",
    );
  if (text.length > 40000)
    throw new InputError("Shorten the " + label + " to 40,000 characters.");
  return text;
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > 11 * 1024 * 1024)
    return Response.json(
      { error: "Files must be 5 MB or smaller." },
      { status: 413 },
    );
  try {
    const data = await request.formData();
    const resume = await read(data.get("resume"), "resume");
    if (data.get("action") === "extract") {
      return Response.json(
        { resume },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (data.get("action") === "rewrite") {
      if (resume.length > 3000)
        throw new InputError("Select up to 3,000 characters.");
      const suggestion = await feedback(resume, "", request.signal, true);
      return Response.json(
        suggestion
          ? { suggestion }
          : {
              error: "Gemini could not rewrite this passage. Try again later.",
            },
        {
          status: suggestion ? 200 : 503,
          headers: { "Cache-Control": "no-store" },
        },
      );
    }
    const job = await read(
      data.get("jobDescriptionFile") ?? data.get("jobDescription"),
      "job description",
    );
    const match = compare(resume, job);
    if (match.score === null)
      throw new InputError(
        "Include specific duties or skills in the job description.",
      );
    const analysis =
      data.get("ai") === "off"
        ? null
        : await feedback(resume, job, request.signal);
    return Response.json(
      {
        success: true,
        ...match,
        draftText: data.get("includeDraft") === "yes" ? resume : undefined,
        analysis,
        title: job.split(/\r?\n/)[0].slice(0, 70),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof InputError
            ? error.message
            : "Could not process these documents. Try pasting text.",
      },
      { status: 400 },
    );
  }
}
