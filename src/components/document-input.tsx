import { Folder } from "./folder";
import { useId, useState } from "react";

const paths = {
  upload: "M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5",
  text: "M4 6V4h16v2M12 4v16m-4 0h8",
  history: "M3 11a9 9 0 1 1 2 7M3 4v7h6m3-4v6l4 2",
  help: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2.2c-1.5 1-2 1.2-2 2.8m0 3h.01",
  file: "M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h6",
  job: "M3 7h18v13H3zM9 7V4h6v3M3 12q9 4 18 0m-9 1v3",
  spark:
    "M10 5Q11 13 19 14Q11 15 10 23Q9 15 1 14Q9 13 10 5ZM19 1Q19 5 23 5Q19 5 19 9Q19 5 15 5Q19 5 19 1Z",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  close: "M6 6l12 12M6 18 18 6",
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export type Draft = { upload: boolean; file: File | null; text: string };
export const sampleJob = `Product Designer
Design accessible web and mobile experiences in Figma. Collaborate with engineering and product managers on prototypes, usability testing and design systems. Use analytics and customer research to improve onboarding.`;
export const sampleResume = `Alex Morgan — Product Designer
Built accessible web prototypes in Figma and ran usability testing with 24 customers. Worked with engineering to improve onboarding completion by 18%. Maintained design systems for two products.`;

import { jobs } from "@/lib/jobs";
export function DocumentInput({
  builder,
  resume = false,
  value,
  change,
}: {
  builder?: React.ReactNode;
  resume?: boolean;
  value: Draft;
  change: (draft: Draft) => void;
}) {
  const id = useId();
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const title = resume ? "Your resume" : "Job description";
  function update(patch: Partial<Draft>) {
    setError("");
    change({ ...value, ...patch });
  }
  function choose(file?: File) {
    if (!file) return;
    update({ file: null });
    if (!/\.(pdf|txt|docx)$/i.test(file.name))
      return setError("Use a PDF, DOCX or TXT file.");
    if (!file.size || file.size > 5242880)
      return setError("Choose a nonempty file up to 5 MB.");
    update({ file });
  }
  return (
    <section className="panel">
      <div className="heading">
        <h2>{title}</h2>
        {resume ? (
          builder
        ) : (
          <select
            className="samples"
            title="Choose a sample job description"
            aria-label="Sample job descriptions"
            value=""
            onChange={(e) => {
              const selected = jobs[Number(e.target.value)];
              if (
                selected &&
                (!value.text ||
                  confirm(
                    "Replace the pasted job description with this sample?",
                  ))
              )
                update({ text: selected.join("\n\n"), upload: false });
            }}
          >
            <option disabled value="">
              Sample jobs ({jobs.length})
            </option>
            {jobs.map(([title], i) => (
              <option value={i} key={title}>
                {title}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="switch" role="group" aria-label={title}>
        {(resume ? [true, false] : [false, true]).map((upload) => (
          <button
            key={String(upload)}
            aria-pressed={upload === value.upload}
            onClick={() => update({ upload })}
          >
            <Icon name={upload ? "upload" : "text"} />
            {upload ? "Upload file" : "Paste text"}
          </button>
        ))}
      </div>
      {value.upload ? (
        <>
          <input
            hidden
            type="file"
            id={id}
            accept=".txt,.pdf,.docx"
            onChange={(e) => {
              choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            className={"drop " + (drag ? "drag" : "")}
            onClick={() => document.getElementById(id)?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              choose(e.dataTransfer.files[0]);
            }}
          >
            <Folder ready={!!value.file} />
            <strong>
              {value.file?.name ||
                (resume
                  ? "Drop your resume here"
                  : "Drop a job description here")}
            </strong>
            <span>
              {value.file ? (
                "Click to replace"
              ) : (
                <>
                  or <b>browse files</b>
                </>
              )}
            </span>
          </button>
          <div className="foot">
            PDF, DOCX or TXT up to 5 MB{" "}
            {value.file && (
              <button onClick={() => update({ file: null })}>Remove</button>
            )}
          </div>
        </>
      ) : (
        <>
          <textarea
            aria-label={title}
            value={value.text}
            placeholder={
              resume
                ? "Paste your resume here…"
                : "Paste the job description here. Include the responsibilities, skills and qualifications."
            }
            onChange={(e) => update({ text: e.target.value })}
          />
          <div className="foot">
            {value.text ? (
              <button onClick={() => update({ text: "" })}>Clear text</button>
            ) : (
              <button
                onClick={() =>
                  update({ text: resume ? sampleResume : sampleJob })
                }
              >
                {resume ? "Use sample" : "Use design example"}
              </button>
            )}
            <span>{value.text.length.toLocaleString("en-US")} / 40,000</span>
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
