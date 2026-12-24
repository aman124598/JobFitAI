import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { template, fromLatex, toLatex, readable } from "@/lib/resume";
import type { Draft } from "./document-input";

async function request(action: string, resume: File | string) {
  const data = new FormData();
  data.set("action", action);
  data.set("resume", resume);
  const result = await fetch("/api/analyze", {
    method: "POST",
    body: data,
    signal: AbortSignal.timeout(40000),
  });
  const body = await result.json();
  if (!result.ok) throw new Error(body.error);
  return body;
}

function download(content: string, extension: string) {
  const a = document.createElement("a");
  a.download = "resume." + extension;
  a.href = URL.createObjectURL(
    new Blob([content], { type: "text/plain;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Builder({
  value,
  apply,
}: {
  value: Draft;
  apply: (text: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const [opened, setOpened] = useState(false);
  const [source, setSource] = useState("");
  const [tex, setTex] = useState(false);
  const [style, setStyle] = useState("Modern");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [undo, setUndo] = useState<string[]>([]);
  const [proposal, setProposal] = useState<{
    start: number;
    end: number;
    text: string;
  } | null>(null);

  const formatted = tex ? fromLatex(source) : source;
  const plain = readable(formatted).trim();
  const valid = plain.length >= 20 && plain.length <= 40000;
  function replace(text: string, latex = tex) {
    if (tex === latex) setUndo((prev) => [source, ...prev].slice(0, 12));
    else setUndo([]);
    setSource(text);
    setTex(latex);
    setError("");
    setProposal(null);
  }
  function open() {
    setOpened(true);
    if (!source) {
      if (!value.upload && value.text) replace(value.text, false);
      else if (value.file && value.upload) load(value.file);
      else replace(template, false);
    }
  }
  async function load(file: File) {
    if (file.size > 5242880) {
      setError("Choose a file up to 5 MB.");
      return;
    }
    setBusy("Reading file…");
    setError("");
    try {
      if (/\.tex$/i.test(file.name)) {
        const text = await file.text();
        if (text.length > 100000)
          throw new Error("Choose a .tex file under 100,000 characters.");
        replace(text, true);
      } else replace((await request("extract", file)).resume, false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to read file.");
    } finally {
      setBusy("");
    }
  }
  function insert(snippet: string) {
    const el = area.current!;
    const start = el.selectionStart;
    replace(source.slice(0, start) + snippet + source.slice(el.selectionEnd));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  }
  async function rewrite() {
    const el = area.current!;
    const start = el.selectionStart,
      end = el.selectionEnd;
    const passage = source.slice(start, end);
    if (passage.trim().length < 20 || passage.length > 3000) {
      setError("Highlight 20–3,000 characters in the editor first.");
      return;
    }
    setBusy("Rewriting selection…");
    setError("");
    try {
      const result = await request("rewrite", passage);
      setProposal({ start, end, text: result.suggestion });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Try again later.");
    } finally {
      setBusy("");
    }
  }
  function close() {
    dialog.current?.close();
    setOpened(false);
  }
  const hasInput = value.upload ? !!value.file : !!value.text;
  const confirmReplace = () =>
    !source ||
    window.confirm(
      "Replace the current builder draft? Download a copy first to keep it.",
    );
  return (
    <>
      <button type="button" className="samples" onClick={open}>
        <svg
          aria-hidden="true"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="m4 15 13-13 5 5-13 13-6 1zM14 5l5 5" />
        </svg>
        Build or edit
      </button>
      {opened &&
        createPortal(
          <dialog
            className="studio"
            ref={(node) => {
              dialog.current = node;
              if (node && !node.open) node.showModal();
            }}
            onCancel={(e) => {
              e.preventDefault();
              if (!busy) close();
            }}
            aria-label="Resume builder"
          >
            <div className="heading">
              <h2>Resume builder</h2>
              <button disabled={!!busy} onClick={close}>
                Close ×
              </button>
            </div>
            <p>
              Import a .tex, PDF, DOCX or TXT file. Download before analyzing or
              reloading. Use resume copies the preview text to the form.
            </p>
            <fieldset disabled={!!busy || !!proposal}>
              <div className="tools">
                <button
                  onClick={() => {
                    if (confirmReplace())
                      replace(tex ? toLatex(template) : template);
                  }}
                >
                  New template
                </button>
                <button
                  onClick={() => {
                    if (confirmReplace()) replace("", false);
                  }}
                >
                  Blank
                </button>
                <button
                  onClick={() =>
                    document.getElementById("builder-file")?.click()
                  }
                >
                  Import file
                </button>
                <input
                  hidden
                  id="builder-file"
                  type="file"
                  accept=".tex,.txt,.docx,.pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f && (source === template || confirmReplace())) load(f);
                  }}
                />
                {hasInput && (
                  <button
                    onClick={() => {
                      if (confirmReplace()) {
                        if (value.upload && value.file) load(value.file);
                        else replace(value.text, false);
                      }
                    }}
                  >
                    Load current resume
                  </button>
                )}
                <button
                  disabled={!undo.length}
                  onClick={() => {
                    setSource(undo[0]);
                    setUndo(undo.slice(1));
                    setError("");
                  }}
                >
                  Undo tool edit
                </button>
                <button
                  disabled={!source.trim()}
                  onClick={() =>
                    download(tex ? source : toLatex(source), "tex")
                  }
                >
                  Download .tex
                </button>
                <button
                  disabled={!plain}
                  onClick={() => download(plain, "txt")}
                >
                  TXT
                </button>
                <button disabled={!plain} onClick={() => window.print()}>
                  Print / PDF
                </button>
              </div>
              <div className="split">
                <div>
                  <div className="switch">
                    <button
                      aria-pressed={!tex}
                      onClick={() => {
                        if (
                          tex &&
                          confirm(
                            "Convert the preview to plain text? Custom LaTeX formatting will be lost. Download your .tex source first.",
                          )
                        )
                          replace(formatted, false);
                      }}
                    >
                      Text editor
                    </button>
                    <button
                      aria-pressed={tex}
                      onClick={() => {
                        if (!tex)
                          replace(
                            !source.trim()
                              ? ""
                              : source.includes("\\begin{document}")
                                ? source
                                : toLatex(source),
                            true,
                          );
                      }}
                    >
                      LaTeX code
                    </button>
                  </div>
                  <div className="tools">
                    <select
                      aria-label="Insert section"
                      value=""
                      onChange={(e) =>
                        insert(
                          tex
                            ? "\n\\section*{" + e.target.value + "}\n"
                            : "\n## " + e.target.value + "\n",
                        )
                      }
                    >
                      <option value="" disabled>
                        + Section
                      </option>
                      {[
                        "Summary",
                        "Experience",
                        "Projects",
                        "Skills",
                        "Education",
                        "Certifications",
                        "Awards",
                        "Languages",
                        "Volunteer work",
                      ].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <button
                      onClick={() =>
                        insert(
                          tex
                            ? "\n\\begin{itemize}\n\\item Achievement\n\\end{itemize}\n"
                            : "\n- Achievement",
                        )
                      }
                    >
                      + Bullet
                    </button>
                    <button
                      onClick={() => {
                        const el = area.current!;
                        const t =
                          source.slice(el.selectionStart, el.selectionEnd) ||
                          "Title";
                        insert(tex ? "\\textbf{" + t + "}" : "**" + t + "**");
                      }}
                    >
                      Bold
                    </button>
                  </div>
                  <textarea
                    ref={area}
                    className={tex ? "code" : ""}
                    spellCheck={!tex}
                    aria-label="Resume source"
                    value={source}
                    onChange={(e) => {
                      setSource(e.target.value);
                      setError("");
                    }}
                  />
                  {tex ? (
                    <p>
                      Approximate preview for sections, lists and bold text.
                      Custom macros and layout may differ. Compile the
                      downloaded .tex for exact typesetting.
                    </p>
                  ) : (
                    <>
                      <button className="jump" onClick={rewrite}>
                        Rewrite selection with Gemini
                      </button>
                      <p>
                        Highlight a passage first. Only the selection is sent to
                        Google.
                      </p>
                    </>
                  )}
                </div>
                <div>
                  <div className="heading">
                    <h3>Live preview</h3>
                    <select
                      aria-label="Preview and print style"
                      value={style}
                      onChange={(e) => setStyle(e.target.value)}
                    >
                      {["Modern", "Classic", "Compact"].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className={"sheet " + style}>
                    {formatted
                      .trim()
                      .split(/\r?\n/)
                      .map((line, i) => {
                        const parts = line
                          .replace(/^## /, "")
                          .replace(/^[-*] /, "• ")
                          .split(/\*\*([^*]+)\*\*/g);
                        return (
                          <div
                            key={i}
                            className={
                              line.startsWith("## ")
                                ? "section-title"
                                : i === 0
                                  ? "person"
                                  : ""
                            }
                          >
                            {parts.map((part, j) =>
                              j % 2 ? <strong key={j}>{part}</strong> : part,
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            </fieldset>
            {proposal && (
              <div className="proposal">
                <strong>Suggested wording</strong>
                <p>{proposal.text}</p>
                <div className="tools">
                  <button
                    onClick={() =>
                      replace(
                        source.slice(0, proposal.start) +
                          proposal.text +
                          source.slice(proposal.end),
                      )
                    }
                  >
                    Accept revision
                  </button>
                  <button onClick={() => setProposal(null)}>
                    Keep original
                  </button>
                </div>
              </div>
            )}
            {error && <p role="alert">{error}</p>}
            {busy && <p role="status">{busy}</p>}
            <div className="foot">
              {plain.length} characters ·{" "}
              {valid ? "Ready to analyze" : "Use 20–40,000 characters"}
              <button
                className="primary"
                disabled={!valid || !!busy || !!proposal}
                onClick={() => {
                  apply(plain);
                  close();
                }}
              >
                Use resume
              </button>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
