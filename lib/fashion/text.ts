// Text helpers shared by the link analyzer and the fashion analysis.

const NEGATIONS = new Set([
  "kein",
  "keine",
  "keinen",
  "nicht",
  "ohne",
  "no",
  "not",
  "without",
  "never",
  "nie",
]);

const FILLERS = new Set([
  "zu",
  "so",
  "allzu",
  "mehr",
  "richtig",
  "echte",
  "echten",
  "ganz",
  "too",
  "so",
  "very",
]);

export const normalizeText = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[_/+.\-]+/g, " ")
    .replace(/[^a-z0-9äöüé'& ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Count keyword hits in normalized text. A hit right after a negation like
 * "kein"/"no" (or after negation + filler word) counts as -1 instead of +1.
 */
export const scoreKeyword = (text: string, keyword: string) => {
  const kw = normalizeText(keyword);
  if (!kw) return 0;
  const words = text.split(" ");
  const kwWords = kw.split(" ");
  let score = 0;
  for (let i = 0; i <= words.length - kwWords.length; i++) {
    if (kwWords.every((w, j) => words[i + j] === w)) {
      // a negation covers the next word only ("keine baggy jeans": baggy, not
      // jeans), or the one after a filler ("keine zu weiten hosen")
      const prev = words[i - 1];
      const prev2 = words[i - 2];
      const negated =
        NEGATIONS.has(prev) || (FILLERS.has(prev) && NEGATIONS.has(prev2));
      score += negated ? -1 : 1;
    }
  }
  return Math.max(-3, Math.min(3, score));
};
