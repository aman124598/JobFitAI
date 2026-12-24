"use client";

import { Builder } from "@/components/builder";
import { Revision } from "@/components/revision";
import { useEffect, useRef, useState } from "react";
import {
  DocumentInput,
  Draft,
  Icon,
  sampleResume,
  sampleJob,
} from "@/components/document-input";

type Report = {
  title: string;
  analysis: string | null;
  score: number;
  matched: string[];
  missing: string[];
  date: string;
  legacy?: boolean;
  ai: boolean;
};
const storageKey = "jobfit-history";
const empty = { file: null, text: "", upload: false };

function readHistory(): Report[] {
  try {
    const rows = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return rows.flatMap(
      (row: Report & { jobTitle: string; timestamp: string }) => {
        if (typeof row.analysis !== "string" && row.analysis !== null)
          return [];
        if (
          typeof row.title === "string" &&
          [row.matched, row.missing].every(
            (list) =>
              Array.isArray(list) && list.every((t) => typeof t === "string"),
          ) &&
          Number.isFinite(row.score)
        )
          return [row];
        if (
          row.legacy === true &&
          typeof row.title === "string" &&
          typeof row.analysis === "string"
        )
          return [row];
        if (typeof row.jobTitle === "string" && row.analysis)
          return [
            {
              title: row.jobTitle,
              date: row.timestamp,
              analysis: row.analysis,
              legacy: true,
            },
          ];
        return [];
      },
    );
  } catch {
    return [];
  }
}

export default function Home() {
  const [dirty, setDirty] = useState(false);
  function canLeave() {
    return (
      !dirty ||
      window.confirm("Leave this report and discard your edited draft?")
    );
  }
  const [original, setOriginal] = useState("");
  const [resume, setResume] = useState<Draft>({ ...empty, upload: true });
  const [job, setJob] = useState<Draft>(empty);
  const [ai, setAi] = useState(true);
  const [save, setSave] = useState(false);
  const [history, setHistory] = useState<Report[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState("History");
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setHistory(readHistory());
    return () => request.current?.abort();
  }, []);
  useEffect(() => {
    heading.current?.focus();
  }, [report]);

  function example() {
    if (
      (resume.text || resume.file || job.text || job.file) &&
      !confirm("Replace both inputs with the sample documents?")
    )
      return;
    setResume({ ...empty, text: sampleResume });
    setJob({ ...empty, text: sampleJob });
    setNotice("");
    dialog.current?.close();
  }
  function open(title: string) {
    setModal(title);
    dialog.current?.showModal();
  }
  function show(item: Report | null) {
    dialog.current?.close();
    setNotice("");
    if (!item) setOriginal("");
    setDirty(false);
    setReport(item);
    window.scrollTo(0, 0);
  }
  function persist(rows: Report[]) {
    try {
      if (rows.length) localStorage.setItem(storageKey, JSON.stringify(rows));
      else localStorage.removeItem(storageKey);
      setHistory(rows);
    } catch {
      setNotice("Browser storage unavailable. History could not be updated.");
    }
  }
  async function analyze() {
    if (request.current) return;
    const data = new FormData();
    for (const [draft, label] of [
      [resume, "resume"],
      [job, "job description"],
    ] as const) {
      const value = draft.upload ? draft.file : draft.text.trim();
      if (
        !value ||
        (typeof value === "string" &&
          (value.length < 20 || value.length > 40000))
      ) {
        setNotice(
          "Please " +
            (draft.upload
              ? "upload a " + label + " file."
              : "enter 20 to 40,000 characters for the " + label + "."),
        );
        return;
      }
      data.set(
        label === "resume"
          ? "resume"
          : job.upload
            ? "jobDescriptionFile"
            : "jobDescription",
        value,
      );
    }
    data.set("includeDraft", "yes");
    data.set("ai", ai ? "on" : "off");
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setNotice("");
    const timeout = setTimeout(() => controller.abort("timeout"), 50000);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        body: data,
        signal: controller.signal,
      });
      const result = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!response.ok || !result?.success) {
        setNotice(
          result?.error ||
            (response.status === 413
              ? "Upload too large. Try pasting text."
              : "Analysis unavailable. Please try again."),
        );
        return;
      }
      const { draftText, ...summary } = result;
      setOriginal(draftText || "");
      const item = { ...summary, date: new Date().toISOString(), ai };
      show(item);
      if (save) persist([item, ...history].slice(0, 10));
    } catch {
      setNotice(
        controller.signal.aborted
          ? controller.signal.reason === "timeout"
            ? "Request timed out. Try without AI feedback."
            : "Analysis canceled."
          : "Connection failed. Please retry.",
      );
    } finally {
      clearTimeout(timeout);
      request.current = null;
      setBusy(false);
    }
  }

  const output = report
    ? [
        report.title,
        report.matched && "Keyword overlap " + report.score + "%",
        report.matched && "Matched terms — " + report.matched.join(", "),
        report.missing && "Terms to review — " + report.missing.join(", "),
        report.analysis,
      ]
        .filter(Boolean)
        .join("\n\n")
    : "";
  async function share(native = false) {
    try {
      if (native && navigator.share) {
        await navigator.share({ text: output });
        return;
      }
      await navigator.clipboard.writeText(output);
      setNotice("Report copied.");
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        setNotice("Could not share. Download the report instead.");
    }
  }
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([output], { type: "text/plain;charset=utf-8" }),
    );
    link.download = "JobFit-report.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <svg aria-hidden="true" width="34" height="36" viewBox="0 0 36 36">
              <path fill="#076157" d="M2 1h23v10h8v24H2z" />
              <path
                fill="none"
                stroke="#fff"
                strokeWidth="4"
                d="M8 18l7 7L34 5"
              />
            </svg>
            JobFit AI
          </div>
          <button onClick={() => open("How it works")}>
            <Icon name="help" />
            How it works
          </button>
          <button disabled={busy} onClick={() => open("History")}>
            <Icon name="history" />
            History
          </button>
        </nav>
      </header>
      <dialog ref={dialog} aria-label={modal}>
        <div className="heading">
          <h2>{modal}</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        {modal === "History" ? (
          <>
            <p>
              {history.length
                ? "Saved on this browser. Select a report to reopen it."
                : "No saved reports. Select “Save to history” before analyzing to keep up to 10 reports on this browser."}
            </p>
            {history.map((item, i) => (
              <button
                key={i}
                className="row"
                onClick={() => {
                  if (item === report) {
                    dialog.current?.close();
                    return;
                  }
                  if (canLeave()) {
                    setOriginal("");
                    show(item);
                  }
                }}
              >
                {item.title}
                <small>{new Date(item.date).toLocaleDateString()}</small>
              </button>
            ))}
            {!!history.length && (
              <button
                onClick={() => {
                  if (
                    window.confirm(
                      "Delete all saved reports from this browser?",
                    )
                  )
                    persist([]);
                }}
              >
                Clear history
              </button>
            )}
          </>
        ) : (
          <>
            <p>
              Upload or paste both documents. Use a text-based PDF, DOCX or TXT.
              Remove personal information you don’t want to share.
            </p>
            <p>
              JobFit compares unique job terms against your resume on the
              server, ignoring case and common English words. Exact matches can
              miss synonyms. The percentage measures word overlap, not hiring
              odds.
            </p>
            <p>
              AI feedback sends both texts to Google Gemini. Turn it off for
              keyword comparison only. Saving history stores the report, which
              may quote your resume, on this browser.
            </p>
            {!report && !busy && (
              <button className="primary" onClick={example}>
                Load sample documents
              </button>
            )}
          </>
        )}
      </dialog>
      <main
        onKeyDown={(e) => {
          if (!report && (e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            analyze();
          }
        }}
      >
        {!report ? (
          <>
            <div className="hero">
              <div>
                <h1 ref={heading} tabIndex={-1}>
                  Resume match
                </h1>
                <p>
                  Compare your resume with a job posting and see what to revise.
                </p>
              </div>
              <button disabled={busy} onClick={example}>
                <Icon name="file" />
                Try an example
              </button>
            </div>
            <div className="workspace">
              <fieldset disabled={busy}>
                <div className="columns">
                  <DocumentInput
                    resume
                    builder={
                      <Builder
                        value={resume}
                        apply={(text) => {
                          setResume({ ...empty, text });
                          setNotice("");
                        }}
                      />
                    }
                    value={resume}
                    change={(v) => {
                      setResume(v);
                      setNotice("");
                    }}
                  />
                  <DocumentInput
                    value={job}
                    change={(v) => {
                      setJob(v);
                      setNotice("");
                    }}
                  />
                </div>
              </fieldset>
              <div className="bar">
                <fieldset disabled={busy} className="options">
                  <label>
                    <input
                      type="checkbox"
                      checked={ai}
                      onChange={(e) => setAi(e.target.checked)}
                    />
                    Gemini feedback
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={save}
                      onChange={(e) => setSave(e.target.checked)}
                    />
                    Save to history
                  </label>
                </fieldset>
                {busy ? (
                  <div role="status">
                    Comparing your documents…{" "}
                    <button onClick={() => request.current?.abort()}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button className="primary" onClick={analyze}>
                    Analyze resume
                  </button>
                )}
              </div>
            </div>
            {notice && <p role="alert">{notice}</p>}
            <small>
              <Icon name="lock" />
              {ai
                ? "Both documents are sent to Gemini for feedback."
                : "Keyword comparison only. No documents sent to Gemini."}
            </small>
          </>
        ) : (
          <article className="panel">
            <div className="actions">
              <button
                onClick={() => {
                  if (canLeave()) show(null);
                }}
              >
                Back to inputs
              </button>
              <button onClick={() => share()}>Copy</button>
              <button onClick={() => share(true)}>Share</button>
              <button onClick={download}>Download</button>
              <button onClick={() => window.print()}>Print</button>
            </div>
            {notice && <p role="status">{notice}</p>}
            <h1 ref={heading} tabIndex={-1}>
              {report.title}
            </h1>
            {report.matched ? (
              <>
                <h2 className="score">
                  <em>{report.score}%</em> keyword overlap
                </h2>
                <p>
                  {report.matched.length} of{" "}
                  {report.matched.length + report.missing.length} distinct job
                  terms appear in your resume. Exact wording can miss synonyms.
                  This does not predict hiring outcomes.
                </p>
                <Revision
                  dirty={setDirty}
                  key={report.date}
                  report={report}
                  original={original}
                  apply={(text) => {
                    setResume({ ...empty, text });
                    show(null);
                  }}
                />
              </>
            ) : (
              <p>
                Earlier report · Scores from previous versions may be
                unreliable.
              </p>
            )}
            <h3>Feedback</h3>
            {report.analysis && (
              <p>
                Check suggested wording against your own experience. Only
                include qualifications and results you can verify.
              </p>
            )}
            <div className="feedback">
              {report.analysis ||
                (report.ai
                  ? "Gemini feedback unavailable. Your keyword comparison is complete. Retry from the inputs."
                  : "AI feedback was switched off.")}
            </div>
            <button
              className="primary"
              onClick={() => {
                if (!canLeave()) return;
                setResume({ ...empty, upload: true });
                setJob(empty);
                show(null);
              }}
            >
              Start over
            </button>
          </article>
        )}
      </main>
    </>
  );
}
