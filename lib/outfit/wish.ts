// Wishes: what the user describes exactly ("navy hoodie with cable knit,
// beige joggers, white loafers, heritage logo with a crown"). A wish pins
// some fields; the generator varies everything that is not pinned.

import {
  ARCHETYPES,
  logoOptions,
  type Archetype,
  type LogoOverrides,
} from "../logo/generator";
import {
  DENIM,
  GARMENTS,
  PATTERN_KEYWORDS,
  PATTERNS,
  STYLE_DEFS,
  STYLES,
  type Color,
  type Garment,
  type Pattern,
  type Style,
} from "./catalog";
import { contrastRatio, describeColor } from "./color";
import { describeOutfit, type Outfit } from "./generator";
import { extractSignals, normalizeText } from "./link-analyzer";
import type { OutfitRequest } from "./request";

export type GarmentWish = {
  color?: string;
  colorName?: string;
  pattern?: Pattern;
  cut?: string;
};

export type Wish = {
  style?: Style | "mix";
  bottom?: "jeans" | "jogger";
  items?: Partial<Record<Garment, GarmentWish>>;
  mood?: string;
  logo?: { archetype?: Archetype } & LogoOverrides;
};

const HEX = /^#[0-9a-f]{6}$/i;

// --- colour words -----------------------------------------------------------------

const BASIC: Record<string, string> = {
  schwarz: "#151515",
  black: "#151515",
  weiss: "#f6f5f1",
  white: "#f6f5f1",
  creme: "#f1ead8",
  cream: "#f1ead8",
  ecru: "#e9e1cf",
  offwhite: "#f4f1ea",
  grau: "#8c8c8c",
  grey: "#8c8c8c",
  gray: "#8c8c8c",
  anthrazit: "#33343a",
  charcoal: "#33343a",
  navy: "#1d2a44",
  marine: "#1d2a44",
  dunkelblau: "#1f2a44",
  blau: "#2f5fa8",
  blue: "#2f5fa8",
  hellblau: "#8fb0d0",
  beige: "#d8cbb3",
  sand: "#cdbb92",
  camel: "#b88a5a",
  braun: "#5a3a26",
  brown: "#5a3a26",
  cognac: "#9a5b2e",
  schoko: "#3d2a20",
  gruen: "#2f6b3f",
  green: "#2f6b3f",
  olive: "#4b5130",
  oliv: "#4b5130",
  khaki: "#8a8355",
  salbei: "#9cae8e",
  sage: "#9cae8e",
  dunkelgruen: "#24392b",
  rot: "#b3213a",
  red: "#b3213a",
  bordeaux: "#6d1f2c",
  burgundy: "#6d1f2c",
  weinrot: "#6d1f2c",
  rosa: "#e3a5b0",
  pink: "#e07a9a",
  lila: "#b9a6d9",
  violett: "#6b4fa0",
  purple: "#6b4fa0",
  gelb: "#e8c547",
  yellow: "#e8c547",
  senf: "#d4a020",
  mustard: "#d4a020",
  gold: "#c9a24a",
  orange: "#e06a1e",
  rost: "#a8471f",
  rust: "#a8471f",
  tuerkis: "#2aa9a0",
  teal: "#1f4e52",
  petrol: "#1f4e52",
  neon: "#d4ff3a",
  volt: "#d4ff3a",
};

const DISPLAY: Record<string, string> = {
  weiss: "Weiß",
  gruen: "Grün",
  dunkelgruen: "Dunkelgrün",
  tuerkis: "Türkis",
  schoko: "Schokobraun",
};
const display = (k: string) =>
  DISPLAY[k] ?? k.charAt(0).toUpperCase() + k.slice(1);

const catalogColors = (): Color[] => {
  const out: Color[] = [...DENIM];
  for (const s of STYLES)
    for (const p of STYLE_DEFS[s].palettes)
      out.push(p.base, p.mid, p.accent, p.light);
  return out;
};
const CATALOG = catalogColors();

/** Resolve a colour word ("navy", "Butter Yellow", "#1d2a44") to a colour. */
export const resolveColor = (word: string): Color | undefined => {
  const w = word.trim();
  if (HEX.test(w))
    return { name: describeColor(w), hex: w.toLowerCase(), tags: [] };
  const n = normalizeText(w).replace(/\s+/g, "");
  if (!n) return undefined;
  const named = CATALOG.find(
    (c) => normalizeText(c.name).replace(/\s+/g, "") === n
  );
  if (named) return named;
  // German adjective endings: "weisse", "beigen", "roter" -> weiss, beige, rot
  const stem = [
    n,
    ...["en", "er", "es", "em", "e"]
      .filter((e) => n.endsWith(e))
      .map((e) => n.slice(0, -e.length)),
  ].find((k) => BASIC[k]);
  if (stem && stem !== n)
    return {
      name: stem.charAt(0).toUpperCase() + stem.slice(1),
      hex: BASIC[stem],
      tags: [stem],
    };
  if (BASIC[n])
    return {
      name: display(n),
      hex: BASIC[n],
      tags: [n],
    };
  return undefined;
};

// --- free text -> wish ----------------------------------------------------------------

const GARMENT_WORDS: Record<Garment, string[]> = {
  jeans: ["jeans", "denim", "jeanshose"],
  hoodie: [
    "hoodie",
    "hoody",
    "kapuzenpulli",
    "kapuzenpullover",
    "sweater",
    "pulli",
  ],
  schuhe: [
    "schuhe",
    "schuh",
    "sneaker",
    "sneakers",
    "loafer",
    "loafers",
    "boots",
    "turnschuhe",
  ],
  muetze: ["muetze", "beanie", "strickmuetze", "cap"],
  jogger: ["jogger", "jogginghose", "trackpants", "sweatpants", "hose"],
  tshirt: ["tshirt", "t shirt", "shirt", "tee"],
};

const ARCHETYPE_WORDS: Record<Archetype, string[]> = {
  maison: ["maison", "luxus", "prada", "wortmarke", "minimalistisch"],
  heritage: [
    "heritage",
    "ralph lauren",
    "wappen",
    "krone",
    "lorbeer",
    "klassisch",
  ],
  monogram: ["monogramm", "monogram", "gucci", "initial"],
  sport: ["sport", "sportlich", "adidas", "athletic"],
  varsity: ["varsity", "college", "patch", "retro logo"],
};

const EMBLEM_WORDS: Record<string, string[]> = {
  krone: ["krone", "crown"],
  lorbeer: ["lorbeer", "laurel", "kranz"],
  wappen: ["wappen", "shield", "schild"],
  stern: ["stern", "star"],
};

/**
 * Offline parser: finds style, bottom, logo direction and, per garment, a
 * colour word and pattern within a few words of the garment's name.
 * "navy hoodie mit zopfstrick, beige jogger" -> hoodie navy + zopfstrick, jogger beige.
 */
export const parseWishText = (text: string): Wish => {
  const t = normalizeText(text);
  const wish: Wish = { items: {} };
  const signals = extractSignals({ url: "", note: text });
  const styles = (Object.entries(signals.styles) as [Style, number][])
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);
  if (styles.length > 1 && styles[1][1] >= styles[0][1] * 0.8)
    wish.style = "mix";
  else if (styles.length) wish.style = styles[0][0];

  const has = (list: string[]) =>
    list.some((k) => (" " + t + " ").includes(" " + normalizeText(k) + " "));
  // Work clause by clause so a colour or pattern never jumps to the next
  // garment: "navy hoodie mit zopfstrick, beige jogger" -> two clauses.
  const clauses = text
    .split(/[,.;:!?\n]+|\s(?:und|and|sowie|dazu|plus)\s/i)
    .map((c) => normalizeText(c).split(" ").filter(Boolean))
    .filter((c) => c.length);
  const findGarment = (g: Garment) => {
    for (const cw of clauses) {
      const idx = cw.findIndex((_, i) =>
        GARMENT_WORDS[g].some((k) => {
          const kw = normalizeText(k).split(" ");
          return kw.every((w, j) => cw[i + j] === w);
        })
      );
      if (idx >= 0) return { cw, idx };
    }
    return undefined;
  };
  for (const g of GARMENTS) {
    const found = findGarment(g);
    if (!found) continue;
    const { cw, idx } = found;
    if (g === "jeans" || g === "jogger") wish.bottom ??= g;
    // colour: the nearest colour word before the garment, else after it
    const near = cw;
    const gw: GarmentWish = {};
    const order = [...cw.slice(0, idx).reverse(), ...cw.slice(idx + 1)];
    for (const w of order) {
      const c = resolveColor(w);
      if (c) {
        gw.color = c.hex;
        gw.colorName = c.name;
        break;
      }
    }
    const nearText = " " + near.join(" ") + " ";
    for (const p of PATTERNS) {
      if (p === "uni" || (p === "grafik" && / logo /.test(nearText))) continue;
      if (
        PATTERN_KEYWORDS[p].some((k) =>
          nearText.includes(" " + normalizeText(k) + " ")
        )
      ) {
        gw.pattern = p;
        break;
      }
    }
    if (/ (uni|einfarbig|plain|clean) /.test(nearText)) gw.pattern = "uni";
    if (g === "schuhe") {
      const shoe = [
        "loafer",
        "derby",
        "boat",
        "high top",
        "runner",
        "skate",
        "canvas",
        "suede",
      ].find((k) => nearText.includes(" " + k));
      if (shoe) gw.cut = shoe;
    }
    if (Object.keys(gw).length) wish.items![g] = gw;
  }

  const arche = ARCHETYPES.find((a) => has(ARCHETYPE_WORDS[a]));
  const emblem = Object.keys(EMBLEM_WORDS).find((e) => has(EMBLEM_WORDS[e]));
  if (arche || emblem) {
    const a = arche ?? (emblem ? "heritage" : undefined);
    wish.logo = { archetype: a };
    if (emblem && a && logoOptions(a).emblems.includes(emblem))
      wish.logo.emblem = emblem;
  }
  if (!Object.keys(wish.items!).length) delete wish.items;
  return wish;
};

// --- untrusted structured input (e.g. Claude's answer) -> wish ----------------------------

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : undefined;

/** Keep only fields the generator understands; drop everything else. */
export const sanitizeWish = (raw: unknown): Wish => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const wish: Wish = {};
  const style = str(r.style, 20);
  if (style && ([...STYLES, "mix"] as string[]).includes(style))
    wish.style = style as Wish["style"];
  if (r.bottom === "jeans" || r.bottom === "jogger") wish.bottom = r.bottom;
  const mood = str(r.mood, 120);
  if (mood) wish.mood = mood;
  const items = (
    r.items && typeof r.items === "object" ? r.items : {}
  ) as Record<string, unknown>;
  for (const g of GARMENTS) {
    const it = (
      items[g] && typeof items[g] === "object" ? items[g] : undefined
    ) as Record<string, unknown> | undefined;
    if (!it) continue;
    const gw: GarmentWish = {};
    const color = str(it.color, 40);
    const resolved = color ? resolveColor(color) : undefined;
    if (resolved) {
      gw.color = resolved.hex;
      gw.colorName = str(it.colorName, 30) || resolved.name;
    }
    const pattern = str(it.pattern, 30);
    if (pattern && (PATTERNS as readonly string[]).includes(pattern))
      gw.pattern = pattern as Pattern;
    const cut = str(it.cut, 40);
    if (cut) gw.cut = cut;
    if (Object.keys(gw).length) (wish.items ??= {})[g] = gw;
  }
  const logo = (r.logo && typeof r.logo === "object" ? r.logo : undefined) as
    | Record<string, unknown>
    | undefined;
  if (logo) {
    const l: NonNullable<Wish["logo"]> = {};
    const a = str(logo.archetype, 20);
    if (a && (ARCHETYPES as readonly string[]).includes(a))
      l.archetype = a as Archetype;
    for (const k of ["layout", "emblem", "tagline"] as const) {
      const v = str(logo[k], 30);
      if (v) l[k] = v;
    }
    const colors = (
      logo.colors && typeof logo.colors === "object" ? logo.colors : {}
    ) as Record<string, unknown>;
    for (const k of ["ink", "light", "accent"] as const) {
      const c = str(colors[k], 40);
      const res = c ? resolveColor(c) : undefined;
      if (res) (l.colors ??= {})[k] = res.hex;
    }
    if (Object.keys(l).length) wish.logo = l;
  }
  return wish;
};

// --- wish -> generator ----------------------------------------------------------------------

/** Request fields a wish fixes (merged over the feeder's rotation). */
export const wishRequest = (wish: Wish): Partial<OutfitRequest> => ({
  ...(wish.style ? { style: wish.style } : {}),
  ...(wish.bottom ? { bottom: wish.bottom } : {}),
  ...(wish.mood ? { mood: wish.mood } : {}),
});

/** Pin the wished colours, patterns and cuts on a generated outfit. */
export const applyWish = (outfit: Outfit, wish: Wish): Outfit => {
  if (!wish.items) return outfit;
  const items = { ...outfit.items };
  for (const g of GARMENTS) {
    const w = wish.items[g];
    if (!w) continue;
    const it = { ...items[g] };
    if (w.color && HEX.test(w.color))
      it.color = {
        name: w.colorName || describeColor(w.color),
        hex: w.color.toLowerCase(),
        tags: [],
      };
    if (w.cut)
      it.cut = /[A-Z]/.test(w.cut)
        ? w.cut
        : w.cut.charAt(0).toUpperCase() + w.cut.slice(1);
    if (w.pattern) it.pattern = w.pattern;
    if (it.pattern === "uni" || it.pattern === "zopfstrick")
      it.patternColor = it.color;
    else if (w.pattern || w.color) {
      // pattern colour: the palette colour that stands out most from the garment
      it.patternColor =
        [...outfit.palette]
          .filter((c) => c.hex !== it.color.hex)
          .sort(
            (a, b) =>
              contrastRatio(b.hex, it.color.hex) -
              contrastRatio(a.hex, it.color.hex)
          )[0] ?? it.color;
    }
    items[g] = it;
  }
  const next = { ...outfit, items };
  return { ...next, ...describeOutfit(next, wish.mood) };
};

/** Short German summary of a wish, e.g. for a chip under the form. */
export const describeWish = (wish: Wish) => {
  const parts: string[] = [];
  if (wish.style)
    parts.push(wish.style === "mix" ? "Mix" : STYLE_DEFS[wish.style].label);
  if (wish.bottom) parts.push(wish.bottom === "jeans" ? "Jeans" : "Jogger");
  for (const g of GARMENTS) {
    const w = wish.items?.[g];
    if (!w) continue;
    parts.push([g, w.colorName, w.pattern, w.cut].filter(Boolean).join(" "));
  }
  if (wish.logo?.archetype)
    parts.push(
      `Logo ${wish.logo.archetype}${wish.logo.emblem ? " mit " + wish.logo.emblem : ""}`
    );
  return parts.join(" · ");
};
