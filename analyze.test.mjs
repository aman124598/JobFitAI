import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import JSZip from "jszip";

const resume = "Built dashboards using SQL and Python.";
const job = "Python SQL Kubernetes Python";
async function analyze(input, description = job, draft = false) {
  const data = new FormData();
  if (draft) data.set("includeDraft", "yes");
  data.set("ai", "off");
  data.set("resume", input);
  data.set(
    typeof description === "string" ? "jobDescription" : "jobDescriptionFile",
    description,
  );
  const response = await fetch(
    new URL("/api/analyze", process.env.TEST_URL || "http://localhost:3000"),
    { method: "POST", body: data },
  );
  return { status: response.status, ...(await response.json()) };
}
test("counts distinct matches without AI", async () => {
  const result = await analyze(resume);
  assert.equal(result.score, 67);
  assert.deepEqual(result.missing, ["kubernetes"]);
  assert.equal(result.analysis, null);
  assert.equal((await analyze("Managing a team of gardeners")).score, 0);
});
test("TXT resume with DOCX job", async () => {
  const zip = new JSZip();
  zip.file(
    "word/document.xml",
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>' +
      job +
      "</w:t></w:r></w:p></w:body></w:document>",
  );
  const doc = new File(
    [await zip.generateAsync({ type: "nodebuffer" })],
    "job.docx",
  );
  assert.equal(
    (await analyze(new File([resume], "resume.txt"), doc)).score,
    67,
  );
});
test("text PDF", async () => {
  const pdf = await readFile("node_modules/pdf-parse/test/data/02-valid.pdf");
  assert.equal((await analyze(new File([pdf], "resume.pdf"))).status, 200);
});
test("rejects unusable documents", async () => {
  for (const input of [
    " ",
    new File([resume], "old.doc"),
    new File(["bad"], "bad.pdf"),
    new File([new Uint8Array(5242881)], "big.txt"),
  ]) {
    assert.equal((await analyze(input)).status, 400);
  }
});
test("draft text is opt-in and can be revised against the same job", async () => {
  assert.equal((await analyze(resume)).draftText, undefined);
  const result = await analyze(new File([resume], "resume.txt"), job, true);
  assert.equal(result.draftText, resume);
  assert.equal((await analyze(result.draftText + " Kubernetes")).score, 100);
});
test("builder extracts plain text without a job or AI request", async () => {
  const data = new FormData();
  data.set("action", "extract");
  data.set("resume", new File([resume], "resume.txt"));
  const response = await fetch(
    new URL("/api/analyze", process.env.TEST_URL || "http://localhost:3000"),
    { method: "POST", body: data },
  );
  assert.deepEqual(await response.json(), { resume });
});
