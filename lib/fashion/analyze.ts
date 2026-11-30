// Fashion analysis: finds garments and form features in a description and
// explains the look (style, silhouette, proportions, formality, layering,
// material mix). Rule-based: every statement traces back to detected words.

import {
  CATEGORY_LABEL,
  DIMENSION_LABEL,
  DIMENSIONS,
  FEATURE_BY_ID,
  FEATURES,
  ITEM_BY_ID,
  ITEMS,
  type Category,
  type Dimension,
  type StyleKey,
} from "./taxonomy";
import { normalizeText, scoreKeyword } from "./text";

const STYLE_KEYS: StyleKey[] = ["oldMoney", "streetwear", "retro"];
export const STYLE_LABEL: Record<StyleKey, string> = {
  oldMoney: "Old Money",
  streetwear: "Streetwear",
  retro: "Retro",
};

// garments that always bring a feature with them
export const IMPLIES: Record<string, string[]> = {
  lederjacke: ["leder"],
  steppjacke: ["gesteppt"],
  puffer: ["gesteppt"],
  kunstfelljacke: ["kunstfell"],
  denimjacke: ["denim"],
  jeans: ["denim"],
  cordhose: ["cord"],
  halfzip: ["halfzip_f"],
  rollkragen: ["rollkragen_f"],
  hoodie: ["kapuze"],
  bomber: ["rippbuendchen"],
  varsity: ["college_kragen", "druckknoepfe"],
  polo: ["polokragen"],
  hemd: ["hemdkragen", "knoepfe"],
  sakko: ["reverskragen", "tailored_f"],
  stoffhose: ["tailored_f"],
  pullover: ["strick"],
  cardigan: ["strick", "knoepfe"],
  overshirt: ["aufgesetzt"],
  jogger: ["gummizug", "rippbuendchen"],
};

const STYLE_WORDS: Record<StyleKey, string[]> = {
  oldMoney: ["old money", "oldmoney", "quiet luxury", "preppy", "ivy"],
  streetwear: ["streetwear", "street", "skate", "hype", "gorpcore"],
  retro: [
    "retro",
    "vintage",
    "70er",
    "80er",
    "90er",
    "70s",
    "80s",
    "90s",
    "y2k",
  ],
};

export type Detection = {
  items: Record<string, number>;
  features: Record<string, number>;
  styleWords: Partial<Record<StyleKey, number>>;
};

const sumSyn = (text: string, syn: string[]) => {
  let pos = 0;
  let neg = 0;
  for (const k of syn) {
    const v = scoreKeyword(text, k);
    if (v > 0) pos = Math.max(pos, v);
    if (v < 0) neg = Math.min(neg, v);
  }
  // a synonym list counts once per mention, not once per matching synonym
  return pos + neg;
};

/** Which garments and features a text names (negative = disliked). */
export const detect = (input: string): Detection => {
  const text = normalizeText(input);
  const items: Record<string, number> = {};
  const features: Record<string, number> = {};
  for (const it of ITEMS) {
    const v = sumSyn(text, it.synonyms);
    if (v) items[it.id] = v;
  }
  for (const fd of FEATURES) {
    const v = sumSyn(text, fd.synonyms);
    if (v) features[fd.id] = v;
  }
  for (const [id, v] of Object.entries(items))
    if (v > 0)
      for (const fid of IMPLIES[id] ?? [])
        features[fid] = Math.max(features[fid] ?? 0, 0.5);
  const styleWords: Partial<Record<StyleKey, number>> = {};
  for (const s of STYLE_KEYS) {
    const v = STYLE_WORDS[s].reduce((sum, k) => sum + scoreKeyword(text, k), 0);
    if (v) styleWords[s] = v;
  }
  return { items, features, styleWords };
};

export type LookAnalysis = {
  items: {
    id: string;
    label: string;
    category: Category;
    categoryLabel: string;
    score: number;
  }[];
  features: {
    dim: Dimension;
    label: string;
    list: { id: string; label: string; score: number; explain: string }[];
  }[];
  dislikes: string[];
  style: {
    shares: Record<StyleKey, number>;
    lead?: StyleKey;
    reasons: string[];
  };
  formality?: { avg: number; label: string; highLow?: string };
  silhouette?: { top: number; bottom: number; label: string; explain: string };
  layers: number;
  warmth?: string;
  summary: string[];
};

const FORMALITY_LABEL = [
  "",
  "sportlich-lässig",
  "lässig",
  "smart casual",
  "elegant",
  "formell",
];

const silhouetteOf = (d: Detection) => {
  const pos = (id: string) => (d.features[id] ?? 0) > 0;
  // top: features that only make sense above the waist decide; trousers likewise
  let top = 0;
  let topSet = false;
  for (const id of ["oversized", "boxy", "relaxed", "regular", "slim"]) {
    const fd = FEATURE_BY_ID.get(id)!;
    if (
      pos(id) &&
      (id === "boxy" || hasCat(d, "oberteil") || hasCat(d, "jacke"))
    ) {
      top = Math.max(topSet ? top : -9, fd.volume ?? 0);
      topSet = true;
    }
  }
  let bottom = 0;
  let bottomSet = false;
  for (const id of [
    "wide",
    "flared",
    "relaxed",
    "straight",
    "tapered",
    "slim",
    "skinny",
  ]) {
    const fd = FEATURE_BY_ID.get(id)!;
    if (
      pos(id) &&
      fd.applies.includes("hose") &&
      (fd.applies.length === 1 || !topSet || id === "slim" || id === "relaxed")
    ) {
      bottom = bottomSet ? bottom : (fd.volume ?? 0);
      bottomSet = true;
    }
  }
  if (!bottomSet)
    for (const [id, v] of Object.entries(d.items)) {
      const it = ITEM_BY_ID.get(id)!;
      if (v > 0 && it.category === "hose" && it.volume !== undefined) {
        bottom = it.volume;
        bottomSet = true;
      }
    }
  if (!topSet && !bottomSet) return undefined;
  let label = "Ausgewogene Proportionen";
  let explain = "Oben und unten ähnlich weit: ruhig und vielseitig.";
  if (top >= 1.5 && bottom <= 0) {
    label = "V-Form: oben weit, unten schmal";
    explain =
      "Volumen am Oberkörper, gerades oder schmales Bein: die typische ausbalancierte Streetwear-Silhouette.";
  } else if (top <= 0 && bottom >= 1.5) {
    label = "A-Form: oben schmal, unten weit";
    explain =
      "Eng anliegendes Oberteil über weiter Hose: 70er- und 90er-Anmutung, betont die Beine.";
  } else if (top >= 1.5 && bottom >= 1.5) {
    label = "Volumen oben und unten";
    explain =
      "Bewusst weit: wirkt lässig und modisch, braucht kräftige Schuhe als Abschluss.";
  } else if (top <= -1 && bottom <= -1) {
    label = "Schmale Linie";
    explain = "Durchgehend schmal: gestreckt und klar, sehr aufgeräumt.";
  }
  if (pos("cropped") && bottom <= 0.5)
    explain += " Das kurze Oberteil zeigt den Bund und streckt die Beine.";
  return { top, bottom, label, explain };
};

function hasCat(d: Detection, c: Category) {
  return Object.entries(d.items).some(
    ([id, v]) => v > 0 && ITEM_BY_ID.get(id)!.category === c
  );
}

export const analyzeLook = (input: string | Detection): LookAnalysis => {
  const d = typeof input === "string" ? detect(input) : input;
  const posItems = Object.entries(d.items).filter(([, v]) => v > 0);
  const posFeat = Object.entries(d.features).filter(([, v]) => v > 0);

  const items = posItems
    .map(([id, score]) => {
      const it = ITEM_BY_ID.get(id)!;
      return {
        id,
        label: it.label,
        category: it.category,
        categoryLabel: CATEGORY_LABEL[it.category],
        score,
      };
    })
    .sort((a, b) => b.score - a.score);
  const features = DIMENSIONS.map((dim) => ({
    dim,
    label: DIMENSION_LABEL[dim],
    list: posFeat
      .map(([id, score]) => ({ fd: FEATURE_BY_ID.get(id)!, score }))
      .filter((x) => x.fd.dim === dim)
      .sort((a, b) => b.score - a.score)
      .map(({ fd, score }) => ({
        id: fd.id,
        label: fd.label,
        score,
        explain: fd.explain,
      })),
  })).filter((g) => g.list.length);
  const dislikes = [
    ...Object.entries(d.items)
      .filter(([, v]) => v < 0)
      .map(([id]) => ITEM_BY_ID.get(id)!.label),
    ...Object.entries(d.features)
      .filter(([, v]) => v < 0)
      .map(([id]) => FEATURE_BY_ID.get(id)!.label),
  ];

  // style: what the named pieces stand for, plus explicit style words
  const score: Record<StyleKey, number> = {
    oldMoney: 0,
    streetwear: 0,
    retro: 0,
  };
  const contrib: Record<StyleKey, { label: string; v: number }[]> = {
    oldMoney: [],
    streetwear: [],
    retro: [],
  };
  const addAff = (
    label: string,
    aff: Partial<Record<StyleKey, number>>,
    w: number
  ) => {
    for (const s of STYLE_KEYS) {
      const v = (aff[s] ?? 0) * w;
      if (v > 0) {
        score[s] += v;
        contrib[s].push({ label, v });
      }
    }
  };
  for (const [id, v] of posItems)
    addAff(
      ITEM_BY_ID.get(id)!.label,
      ITEM_BY_ID.get(id)!.styles,
      Math.min(v, 2)
    );
  for (const [id, v] of posFeat)
    addAff(
      FEATURE_BY_ID.get(id)!.label,
      FEATURE_BY_ID.get(id)!.styles,
      Math.min(v, 2) * 0.7
    );
  for (const s of STYLE_KEYS)
    score[s] += Math.max(0, d.styleWords[s] ?? 0) * 1.5;
  const total = STYLE_KEYS.reduce((t, s) => t + score[s], 0);
  const shares = Object.fromEntries(
    STYLE_KEYS.map((s) => [s, total ? Math.round((score[s] / total) * 100) : 0])
  ) as Record<StyleKey, number>;
  const lead = total
    ? STYLE_KEYS.reduce((a, b) => (score[a] >= score[b] ? a : b))
    : undefined;
  const reasons = lead
    ? [
        ...new Map(
          contrib[lead].sort((a, b) => b.v - a.v).map((c) => [c.label, c])
        ).values(),
      ]
        .slice(0, 4)
        .map((c) => c.label)
    : [];

  // formality and high-low mix
  const forms = posItems
    .map(([id]) => ITEM_BY_ID.get(id)!)
    .filter((it) => it.category !== "accessoire");
  let formality: LookAnalysis["formality"];
  if (forms.length) {
    const avg = forms.reduce((s, it) => s + it.formality, 0) / forms.length;
    const hi = forms.reduce((a, b) => (b.formality > a.formality ? b : a));
    const lo = forms.reduce((a, b) => (b.formality < a.formality ? b : a));
    formality = {
      avg: Math.round(avg * 10) / 10,
      label: FORMALITY_LABEL[Math.round(avg)],
      highLow:
        hi.formality - lo.formality >= 3
          ? `${hi.label} trifft ${lo.label}`
          : undefined,
    };
  }

  const silhouette = silhouetteOf(d);
  const layers = posItems.filter(([id]) =>
    ["oberteil", "jacke"].includes(ITEM_BY_ID.get(id)!.category)
  ).length;
  const textures = new Set(
    posFeat.map(([id]) => FEATURE_BY_ID.get(id)!.texture).filter(Boolean)
  );
  // season only from pieces that clearly say something about warmth
  const warmItems: number[] = posItems
    .map(([id]) => ITEM_BY_ID.get(id)!.warmth)
    .filter((w): w is 0 | 1 | 2 => w !== undefined);
  const warm = warmItems.length
    ? warmItems.reduce((acc: number, b) => acc + b, 0) / warmItems.length
    : 1;

  const summary: string[] = [];
  if (lead)
    summary.push(
      `Stil: vor allem ${STYLE_LABEL[lead]} (${shares[lead]} %)${reasons.length ? `, getragen von ${reasons.join(", ")}` : ""}.`
    );
  if (silhouette) summary.push(`${silhouette.label}. ${silhouette.explain}`);
  if (formality)
    summary.push(
      `Formalität: ${formality.label}.${formality.highLow ? ` High-Low-Mix: ${formality.highLow}, das bricht die Strenge und wirkt modern.` : ""}`
    );
  if (layers >= 3)
    summary.push(
      "Lagenlook: mehrere Oberteile übereinander geben Tiefe; die Längen sollten gestaffelt sein."
    );
  else if (layers === 2 && hasCat(d, "jacke"))
    summary.push("Zwei Lagen: Jacke über Oberteil, der klassische Aufbau.");
  if (
    (textures.has("glaenzend") || textures.has("glatt")) &&
    (textures.has("struktur") || textures.has("flauschig"))
  )
    summary.push(
      "Materialkontrast: glatte oder glänzende Flächen treffen auf Struktur, das macht den Look lebendig, auch ohne Farbe."
    );
  const acc = posItems
    .filter(([id]) =>
      ["accessoire", "tasche"].includes(ITEM_BY_ID.get(id)!.category)
    )
    .map(([id]) => ITEM_BY_ID.get(id)!.label);
  if (acc.length)
    summary.push(
      `Akzente durch ${acc.join(", ")}: kleine Teile, die den Look fertig machen.`
    );
  if (warm >= 1.4) summary.push("Saison: eher Herbst und Winter.");
  else if (warmItems.length >= 2 && warm < 0.5)
    summary.push("Saison: eher Frühling und Sommer.");
  if (dislikes.length) summary.push(`Ausgeschlossen: ${dislikes.join(", ")}.`);

  return {
    items,
    features,
    dislikes,
    style: { shares, lead, reasons },
    formality,
    silhouette,
    layers,
    warmth:
      warm >= 1.4
        ? "kalt"
        : warmItems.length >= 2 && warm < 0.5
          ? "warm"
          : undefined,
    summary,
  };
};

export type TrendRow = {
  id: string;
  label: string;
  group: string;
  score: number;
  looks: number;
};

/** Aggregate many looks (e.g. all trained links): what keeps coming back. */
export const trendReport = (looks: { text: string; weight?: number }[]) => {
  const items = new Map<string, TrendRow>();
  const feats = new Map<string, TrendRow>();
  const dislikes = new Map<string, number>();
  const styles: Record<StyleKey, number> = {
    oldMoney: 0,
    streetwear: 0,
    retro: 0,
  };
  for (const { text, weight = 1 } of looks) {
    const d = detect(text);
    const a = analyzeLook(d);
    for (const s of STYLE_KEYS) styles[s] += (a.style.shares[s] / 100) * weight;
    for (const [id, v] of Object.entries(d.items)) {
      const it = ITEM_BY_ID.get(id)!;
      if (v < 0) {
        dislikes.set(it.label, (dislikes.get(it.label) ?? 0) + weight);
        continue;
      }
      const row = items.get(id) ?? {
        id,
        label: it.label,
        group: CATEGORY_LABEL[it.category],
        score: 0,
        looks: 0,
      };
      row.score += Math.min(v, 2) * weight;
      row.looks += 1;
      items.set(id, row);
    }
    for (const [id, v] of Object.entries(d.features)) {
      const fd = FEATURE_BY_ID.get(id)!;
      if (v < 0) {
        dislikes.set(fd.label, (dislikes.get(fd.label) ?? 0) + weight);
        continue;
      }
      const row = feats.get(id) ?? {
        id,
        label: fd.label,
        group: DIMENSION_LABEL[fd.dim],
        score: 0,
        looks: 0,
      };
      row.score += Math.min(v, 2) * weight;
      row.looks += 1;
      feats.set(id, row);
    }
  }
  const sortRows = (m: Map<string, TrendRow>) =>
    [...m.values()].sort((a, b) => b.score - a.score);
  const total = STYLE_KEYS.reduce((t, s) => t + styles[s], 0) || 1;
  return {
    looks: looks.length,
    styles: Object.fromEntries(
      STYLE_KEYS.map((s) => [s, Math.round((styles[s] / total) * 100)])
    ) as Record<StyleKey, number>,
    items: sortRows(items),
    features: sortRows(feats),
    dislikes: [...dislikes.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, w]) => ({ label, weight: Math.round(w * 10) / 10 })),
  };
};
