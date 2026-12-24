import test from "node:test";
import assert from "node:assert/strict";
import { toLatex, fromLatex, readable, template } from "./src/lib/resume.ts";
import { jobs } from "./src/lib/jobs.ts";

test("template exports a standalone document with balanced lists", () => {
  const source = toLatex(template);
  assert.ok(source.startsWith("\\documentclass"));
  assert.ok(source.endsWith("\\end{document}"));
  assert.equal(source.match(/\\begin\{itemize\}/g)?.length, 1);
  assert.equal(source.match(/\\end\{itemize\}/g)?.length, 1);
  assert.match(readable(fromLatex(source)), /Role — Company/);
});
test("reserved characters survive export and preview", () => {
  const text = "Alex & Rose\n## Skills\n- C# _ 50% $5 {text} ~ ^";
  assert.equal(fromLatex(toLatex(text)).replace(/\n+/g, "\n"), text);
});
test("sample roles are distinct and have substantial descriptions", () => {
  assert.ok(jobs.length >= 16);
  assert.equal(new Set(jobs.map(([title]) => title)).size, jobs.length);
  assert.ok(jobs.every(([, description]) => description.length > 100));
});
