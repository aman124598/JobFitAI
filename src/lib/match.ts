const common = new Set(
  "the a an and in of for on to or with as at by our your you we are is be have has from this that will who can all their more than years year experience role team job description looking work working skills required requirements strong ability knowledge must should about position including using use such into it other they do would plus nice preferred join us great good excellent responsibilities new company candidate ideal seeking needs need proven understanding similar also minimum related".split(
    " ",
  ),
);

export function terms(text: string) {
  return (
    text
      .normalize("NFKC")
      .toLowerCase()
      .match(/\.?[\p{L}][\p{L}\p{M}\d]*(?:[.-][\p{L}\d]+)*(?:\+\+|#)?/gu)
      ?.filter(
        (word) =>
          !common.has(word) && (word.length > 1 || ["r", "c"].includes(word)),
      ) ?? []
  );
}

export function compare(resume: string, job: string) {
  const keywords = [...new Set(terms(job))];
  return coverage(resume, keywords);
}

export function coverage(resume: string, keywords: string[]) {
  const words = new Set(terms(resume));
  const matched = keywords.filter((term) => words.has(term));
  const missing = keywords.filter((term) => !words.has(term));
  return {
    matched,
    missing,
    score: keywords.length
      ? Math.round((100 * matched.length) / keywords.length)
      : null,
  };
}
