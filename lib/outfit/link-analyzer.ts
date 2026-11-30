// Turns a link (its page text, URL and an optional note) into taste signals.
// Pure: fetching the page happens in the agent script.

import {
  PATTERN_KEYWORDS,
  PATTERNS,
  STYLE_DEFS,
  STYLES,
  DENIM,
  type Pattern,
} from "./catalog";
import { emptySignals, type Signals } from "./preferences";
import { normalizeText, scoreKeyword } from "../fashion/text";
import { detect } from "../fashion/analyze";

export { normalizeText, scoreKeyword };

export const CUT_KEYWORDS = [
  "baggy",
  "wide leg",
  "oversized",
  "boxy",
  "cropped",
  "slim",
  "straight",
  "flared",
  "bootcut",
  "relaxed",
  "cargo",
  "carpenter",
  "pleated",
  "plissee",
  "tailored",
  "loafer",
  "derby",
  "high-top",
  "chunky",
  "runner",
  "skate",
  "canvas",
  "suede",
  "zip",
  "half-zip",
  "fleece",
  "nylon",
  "track",
  "kaschmir",
  "merino",
  "ringer",
  "pocket",
  "pom-pom",
  "fisherman",
];

const safeDecode = (url: string) => {
  try {
    return decodeURIComponent(url.replace(/\+/g, " "));
  } catch {
    return url;
  }
};

const allColorTags = (): string[] => {
  const tags = new Set<string>();
  for (const s of STYLES)
    for (const p of STYLE_DEFS[s].palettes)
      for (const col of [p.base, p.mid, p.accent, p.light])
        col.tags.forEach((t) => tags.add(t));
  DENIM.forEach((d) => d.tags.forEach((t) => tags.add(t)));
  return [...tags].map(normalizeText).filter((t) => t.length > 2);
};
export const COLOR_TAGS = allColorTags();

const sumKeywords = (text: string, keywords: string[]) =>
  keywords.reduce((sum, k) => sum + scoreKeyword(text, k), 0);

/** Scale positive values so their sum is at most `budget`. */
const capTotal = <K extends string>(
  m: Partial<Record<K, number>>,
  budget: number
) => {
  const pos = Object.values<number | undefined>(m).reduce<number>(
    (s, v) => s + Math.max(0, v ?? 0),
    0
  );
  if (pos <= budget) return m;
  const f = budget / pos;
  return Object.fromEntries(
    Object.entries<number | undefined>(m).map(([k, v]) => [
      k,
      Math.round((v ?? 0) * (v! > 0 ? f : 1) * 100) / 100,
    ])
  ) as Partial<Record<K, number>>;
};

// Only the style's own name can count against it ("kein streetwear").
// "keine baggy" is a dislike of a cut, not of streetwear as a whole.
const STYLE_NAMES: Record<(typeof STYLES)[number], string[]> = {
  oldMoney: ["old money", "oldmoney", "quiet luxury"],
  streetwear: ["streetwear", "street"],
  retro: ["retro", "vintage"],
};

const styleScore = (text: string, st: (typeof STYLES)[number]) =>
  STYLE_DEFS[st].keywords.reduce((sum, k) => {
    const v = scoreKeyword(text, k);
    return sum + (v < 0 && !STYLE_NAMES[st].includes(k) ? 0 : v);
  }, 0);

/**
 * Extract signals from link material. The user's own note counts double,
 * since it says directly what they want.
 */
export const extractSignals = (input: {
  url: string;
  pageText?: string;
  note?: string;
}): Signals => {
  const parts = [
    { text: normalizeText(safeDecode(input.url)), weight: 1 },
    { text: normalizeText(input.pageText ?? ""), weight: 1 },
    { text: normalizeText(input.note ?? ""), weight: 2 },
  ];
  const signals = emptySignals();
  const items: Record<string, number> = {};
  const features: Record<string, number> = {};
  const add = <M extends Record<string, number | undefined>>(
    m: M,
    key: keyof M & string,
    v: number
  ) => {
    if (v !== 0) (m as Record<string, number>)[key] = (m[key] ?? 0) + v;
  };

  for (const { text, weight } of parts) {
    if (!text) continue;
    for (const st of STYLES)
      add(signals.styles, st, styleScore(text, st) * weight);
    for (const tag of COLOR_TAGS)
      add(signals.colors, tag, scoreKeyword(text, tag) * weight);
    for (const p of PATTERNS)
      add(
        signals.patterns,
        p as Pattern,
        sumKeywords(text, PATTERN_KEYWORDS[p as Pattern]) * weight
      );
    for (const cut of CUT_KEYWORDS)
      add(signals.cuts, cut, scoreKeyword(text, cut) * weight);
    // garments and form features from the fashion lexicon
    const d = detect(text);
    for (const [id, v] of Object.entries(d.items)) add(items, id, v * weight);
    for (const [id, v] of Object.entries(d.features))
      add(features, id, v * weight);
  }

  return {
    styles: capTotal(signals.styles, 3),
    colors: capTotal(signals.colors, 4) as Record<string, number>,
    patterns: capTotal(signals.patterns, 3),
    cuts: capTotal(signals.cuts, 3) as Record<string, number>,
    items: capTotal(items, 5) as Record<string, number>,
    features: capTotal(features, 6) as Record<string, number>,
  };
};

const decodeEntities = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

/**
 * Pull the descriptive bits out of an HTML page: title, meta/OG descriptions,
 * keywords, headings and image alt texts. Body copy is skipped on purpose,
 * since shop pages are full of unrelated navigation text.
 */
export const extractPageText = (html: string) => {
  const out: string[] = [];
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  if (title) out.push(title);
  for (const m of html.matchAll(/<meta\s+[^>]*>/gi)) {
    const tag = m[0];
    const key = tag.match(/(?:name|property)\s*=\s*["']([^"']+)["']/i)?.[1];
    const content = tag.match(/content\s*=\s*["']([^"']*)["']/i)?.[1];
    if (
      key &&
      content &&
      /^(description|keywords|og:title|og:description|twitter:title|twitter:description|pinterestapp:.*)$/i.test(
        key
      )
    )
      out.push(content);
  }
  for (const m of html.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi))
    out.push(m[1].replace(/<[^>]+>/g, " "));
  for (const m of html.matchAll(/<img\s+[^>]*alt\s*=\s*["']([^"']{3,})["']/gi))
    out.push(m[1]);
  return {
    title: title ? decodeEntities(title).trim() : undefined,
    text: decodeEntities(out.join(" \n ")).slice(0, 20000),
  };
};
