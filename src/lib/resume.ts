const escapes: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}",
};
function escapeTex(value: string) {
  return value.replace(/[\\%$#&_{}~^]/g, (c) => escapes[c] ?? "\\" + c);
}

export const template = `Your Name
City · email@example.com · portfolio URL

## Summary
Describe your specialty and the problems you solve.

## Experience
**Role — Company | Dates**
- Describe what you changed, how you did it and the result.
- Include a measurable outcome you can verify.

## Skills
List relevant tools and skills.

## Education
Qualification — Institution | Year`;

export function toLatex(text: string) {
  let list = false;
  const lines = [
    "\\documentclass[11pt]{article}",
    "\\usepackage[margin=0.8in]{geometry}",
    "\\usepackage[T1]{fontenc}",
    "\\pagestyle{empty}",
    "\\setlength{\\parindent}{0pt}",
    "\\begin{document}",
  ];
  text
    .trim()
    .split(/\r?\n/)
    .forEach((raw, i) => {
      const line = raw.trim();
      const bullet = /^[-•*] /.test(line);
      if (list && !bullet) lines.push("\\end{itemize}");
      if (!list && bullet) lines.push("\\begin{itemize}");
      list = bullet;
      const content = escapeTex(line.replace(/^(## |[-•*] )/, "")).replace(
        /\*\*([^*]+)\*\*/g,
        "\\textbf{$1}",
      );
      if (!line) lines.push("");
      else if (bullet) lines.push("\\item " + content);
      else if (line.startsWith("## "))
        lines.push("\\section*{" + content + "}");
      else if (i === 0) lines.push("{\\LARGE " + content + "}\\par");
      else lines.push(content + "\\par");
    });
  if (list) lines.push("\\end{itemize}");
  return [...lines, "\\end{document}"].join("\n");
}

export function fromLatex(source: string) {
  const body = source
    .split("\\begin{document}")
    .pop()!
    .split("\\end{document}")[0];
  return body
    .replace(/(?<!\\)%.*/g, "")
    .replace(/\\(?:sub)*section\*?\{([^{}]+)\}/g, "\n## $1\n")
    .replace(/\\(?:begin|end)\{[^{}]+\}(\[[^\]]*\])?/g, "\n")
    .replace(/\\href\{[^{}]*\}\{([^{}]*)\}/g, "$1")
    .replace(/\\textbf\{([^{}]*)\}/g, "**$1**")
    .replace(/\\(?:vspace|hspace|label)\*?\{[^{}]*\}/g, "")
    .replace(/\\item\b\s*/g, "\n- ")
    .replace(/\\\\|\\(?:par|newline)\b/g, "\n")
    .replace(/\\textbackslash\{\}/g, "\uE000")
    .replace(/\\textasciitilde\{\}/g, "~")
    .replace(/\\textasciicircum\{\}/g, "^")
    .replace(/\\[a-zA-Z]+\*?/g, "")
    .replace(/(?<!\\)[{}]/g, "")
    .replace(/\\([%$#&_{}])/g, "$1")
    .replace(/\uE000/g, "\\")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function readable(text: string) {
  return text.replace(/^## /gm, "").replace(/\*\*([^*]+)\*\*/g, "$1");
}
