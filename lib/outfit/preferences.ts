// The learned taste profile. Pure functions only: loading and saving live in
// the agent script. Every link adds signals; older signals fade by DECAY so
// recent links steer the generator more than old ones.

import { PATTERNS, STYLES, type Pattern, type Style } from "./catalog";

export type Signals = {
  styles: Partial<Record<Style, number>>;
  colors: Record<string, number>; // colour tag -> strength
  patterns: Partial<Record<Pattern, number>>;
  cuts: Record<string, number>; // cut keyword (e.g. "baggy") -> strength
  items?: Record<string, number>; // fashion lexicon item id (e.g. "lederjacke")
  features?: Record<string, number>; // form feature id (e.g. "stehkragen")
};

export type LinkRecord = {
  url: string;
  note?: string;
  title?: string;
  addedAt: string;
  signals: Signals;
};

export type Preferences = {
  version: number;
  updatedAt: string;
  styles: Record<Style, number>;
  colors: Record<string, number>;
  patterns: Record<Pattern, number>;
  cuts: Record<string, number>;
  items: Record<string, number>;
  features: Record<string, number>;
  links: LinkRecord[];
};

export const DECAY = 0.9;
const MIN_STYLE_WEIGHT = 0.15; // no style ever disappears completely
const MAX_LINKS = 200;

const fill = <K extends string>(keys: readonly K[], value: number) =>
  Object.fromEntries(keys.map((k) => [k, value])) as Record<K, number>;

export const defaultPreferences = (): Preferences => ({
  version: 0,
  updatedAt: new Date(0).toISOString(),
  styles: fill(STYLES, 1),
  colors: {},
  patterns: fill(PATTERNS, 0),
  cuts: {},
  items: {},
  features: {},
  links: [],
});

export const emptySignals = (): Signals => ({
  styles: {},
  colors: {},
  patterns: {},
  cuts: {},
  items: {},
  features: {},
});

export const hasSignals = (s: Signals) =>
  [
    s.styles,
    s.colors,
    s.patterns,
    s.cuts,
    s.items ?? {},
    s.features ?? {},
  ].some((m) => Object.keys(m).length > 0);

const round = (n: number) => Math.round(n * 1000) / 1000;

const decayAndAdd = (
  current: Record<string, number>,
  added: Record<string, number | undefined>
) => {
  const keys = new Set([...Object.keys(current), ...Object.keys(added)]);
  const out: Record<string, number> = {};
  for (const k of keys) {
    const v = round((current[k] ?? 0) * DECAY + (added[k] ?? 0));
    if (Math.abs(v) >= 0.01) out[k] = v;
  }
  return out;
};

/** Merge one link's signals into the profile. Returns a new object. */
export const applySignals = (
  prefs: Preferences,
  record: LinkRecord,
  now = new Date()
): Preferences => {
  const s = record.signals;
  const styles = { ...prefs.styles };
  for (const st of STYLES) {
    styles[st] = Math.max(
      MIN_STYLE_WEIGHT,
      round(prefs.styles[st] * DECAY + (s.styles[st] ?? 0))
    );
  }
  return {
    version: prefs.version + 1,
    updatedAt: now.toISOString(),
    styles,
    colors: decayAndAdd(prefs.colors, s.colors),
    patterns: {
      ...fill(PATTERNS, 0),
      ...(decayAndAdd(prefs.patterns, s.patterns) as Record<Pattern, number>),
    },
    cuts: decayAndAdd(prefs.cuts, s.cuts),
    items: decayAndAdd(prefs.items, s.items ?? {}),
    features: decayAndAdd(prefs.features, s.features ?? {}),
    links: [...prefs.links, record].slice(-MAX_LINKS),
  };
};

/** Tolerant parse of a stored profile: unknown/missing fields fall back to defaults. */
export const normalizePreferences = (raw: unknown): Preferences => {
  const d = defaultPreferences();
  if (!raw || typeof raw !== "object") return d;
  const r = raw as Partial<Preferences>;
  return {
    version: typeof r.version === "number" ? r.version : d.version,
    updatedAt: typeof r.updatedAt === "string" ? r.updatedAt : d.updatedAt,
    styles: { ...d.styles, ...(r.styles ?? {}) },
    colors: { ...(r.colors ?? {}) },
    patterns: { ...d.patterns, ...(r.patterns ?? {}) },
    cuts: { ...(r.cuts ?? {}) },
    items: { ...(r.items ?? {}) },
    features: { ...(r.features ?? {}) },
    links: Array.isArray(r.links) ? r.links : [],
  };
};

/** Short human summary, e.g. for the CLI and the gallery header. */
export const describePreferences = (p: Preferences) => {
  const top = (m: Record<string, number>, n: number) =>
    Object.entries(m)
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k]) => k);
  const total = STYLES.reduce((sum, s) => sum + p.styles[s], 0);
  const styleShare = STYLES.map(
    (s) => `${s} ${Math.round((p.styles[s] / total) * 100)}%`
  ).join(", ");
  return {
    styleShare,
    topColors: top(p.colors, 6),
    topPatterns: top(p.patterns, 4),
    topCuts: top(p.cuts, 4),
    topItems: top(p.items, 8),
    topFeatures: top(p.features, 10),
    links: p.links.length,
    version: p.version,
  };
};
