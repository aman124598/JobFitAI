import { useEffect, useMemo, useState } from "react";
import { coverage, terms } from "@/lib/match";

type Props = {
  report: { matched: string[]; missing: string[]; score: number };
  original: string;
  dirty: (value: boolean) => void;
  apply: (text: string) => void;
};

function saveText(text: string, name = "resume-draft.txt") {
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}

const checks = [
  "Support each relevant skill with a specific example.",
  "Describe the outcome of your work, using numbers where you have them.",
  "Check employment dates, job titles and contact details.",
  "Verify every claim and proofread the final document.",
];

export function Revision({ report, original, dirty, apply }: Props) {
  const [draft, setDraft] = useState(original);
  const [tab, setTab] = useState("Keywords");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [done, setDone] = useState<string[]>([]);
  const [focus, setFocus] = useState<string[]>([]);
  useEffect(() => {
    dirty(draft !== original);
    if (draft === original) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft, original, dirty]);
  const keywords = useMemo(
    () => [...report.matched, ...report.missing],
    [report],
  );
  const current = useMemo(() => coverage(draft, keywords), [draft, keywords]);
  const found = new Set(current.matched);
  const added = report.missing.filter((term) => found.has(term));
  const lost = report.matched.filter((term) => !found.has(term));
  const tasks = [
    ...checks,
    ...focus.map((t) => "Review evidence for “" + t + "”"),
  ];
  const completed = tasks.filter((t) => done.includes(t)).length;
  const valid = draft.trim().length >= 20 && draft.trim().length <= 40000;
  const delta = (current.score ?? 0) - report.score;
  const filter = (term: string) => term.includes(query.trim().toLowerCase());
  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((t) => t !== value) : [...list, value];
  return (
    <>
      <div className="revision-nav" role="group" aria-label="Report tools">
        {["Keywords", "Revise resume", "Checklist"].map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="keyword-view" hidden={tab !== "Keywords"}>
        <input
          type="search"
          placeholder="Search job terms"
          aria-label="Search job terms"
          value={query}
          onChange={(e) => {
            setSelected("");
            setQuery(e.target.value);
          }}
        />
        <h3>Matched terms</h3>
        {original && (
          <p>Select a term to see where it appears in your original resume.</p>
        )}
        <div className="terms">
          {report.matched.filter(filter).map((t) =>
            original ? (
              <button
                key={t}
                aria-pressed={selected === t}
                onClick={() => setSelected(selected === t ? "" : t)}
              >
                {t}
              </button>
            ) : (
              <span key={t}>{t}</span>
            ),
          )}
          {!report.matched.some(filter) && "No matching terms."}
        </div>
        {selected && (
          <div className="evidence" role="status">
            <strong>Original evidence for “{selected}”</strong>
            {original
              .split(/\n+|(?<=[!?।.])\s+/)
              .filter((line) => terms(line).includes(selected))
              .map((line, i) => (
                <p key={i}>{line}</p>
              ))}
          </div>
        )}
        <h3>Terms to review</h3>
        <p>
          Select relevant terms to add them to your checklist. Skip words that
          don’t reflect your experience.
        </p>
        <div className="terms review">
          {report.missing.filter(filter).map((t) => (
            <button
              key={t}
              aria-pressed={focus.includes(t)}
              onClick={() => setFocus(toggle(focus, t))}
            >
              {focus.includes(t) ? "✓ " : "+ "}
              {t}
            </button>
          ))}
          {!report.missing.some(filter) &&
            (report.missing.length
              ? "No terms match your search."
              : "All terms found.")}
        </div>
        {!!focus.length && (
          <button className="jump" onClick={() => setTab("Checklist")}>
            Review {focus.length} selected terms
          </button>
        )}
      </div>
      {tab === "Revise resume" && (
        <div className="work">
          <h3>Compare a draft</h3>
          <p>
            Edit plain text here to compare against the same job. Changes stay
            in this tab until you leave the report. Download your draft to keep
            it.
          </p>
          <div className="comparison" role="status">
            <div>
              Original<strong>{report.score}%</strong>
            </div>
            <div>
              Draft<strong>{valid ? current.score + "%" : "—"}</strong>
            </div>
            <div>
              Change
              <strong>
                {valid ? (delta > 0 ? "+" : "") + delta + " pts" : "—"}
              </strong>
            </div>
          </div>
          <textarea
            aria-label="Resume draft"
            placeholder="Paste your revised resume here…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="foot">
            {draft.trim() ? draft.trim().split(/\s+/).length : 0} words ·{" "}
            {draft.length} characters
            <button
              disabled={draft === original}
              onClick={() => {
                if (confirm("Discard your draft changes?")) setDraft(original);
              }}
            >
              Reset draft
            </button>
          </div>
          {valid ? (
            <>
              <p>
                <strong>New matches</strong> · {added.join(", ") || "None"}
              </p>
              <p>
                <strong>Lost matches</strong> · {lost.join(", ") || "None"}
              </p>
            </>
          ) : (
            <p>Enter 20 to 40,000 characters to compare.</p>
          )}
          <div className="actions">
            <button disabled={!valid} onClick={() => saveText(draft)}>
              Download draft
            </button>
            {original && (
              <button disabled={!valid} onClick={() => apply(draft)}>
                Use draft in inputs
              </button>
            )}
          </div>
          <p>
            The report and feedback below still refer to the original analysis.
          </p>
        </div>
      )}
      {tab === "Checklist" && (
        <div className="work">
          <h3>
            Revision checklist · {completed} of {tasks.length}
          </h3>
          <progress
            aria-label="Checklist progress"
            max={tasks.length}
            value={completed}
          />
          <p>
            Progress lasts until you leave this report. Add specific terms from
            Keywords.
          </p>
          {tasks.map((t) => (
            <label key={t}>
              <input
                type="checkbox"
                checked={done.includes(t)}
                onChange={() => setDone(toggle(done, t))}
              />
              {t}
            </label>
          ))}
          <button
            className="jump"
            onClick={() =>
              saveText(
                tasks
                  .map((t) => (done.includes(t) ? "[x] " : "[ ] ") + t)
                  .join("\n"),
                "revision-checklist.txt",
              )
            }
          >
            Download checklist
          </button>
          <button className="jump" onClick={() => setTab("Revise resume")}>
            Compare a draft
          </button>
        </div>
      )}
    </>
  );
}
