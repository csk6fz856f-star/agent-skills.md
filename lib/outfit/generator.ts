// The outfit generator: request + taste profile + seed -> one complete look
// (all six garments with colour, pattern and cut). Pure and reproducible.

import {
  DENIM,
  GARMENT_LABEL,
  GARMENTS,
  PATTERN_GARMENTS,
  PATTERN_LABEL,
  STYLE_DEFS,
  STYLES,
  type Color,
  type Garment,
  type Palette,
  type Pattern,
  type Style,
} from "./catalog";
import { contrastRatio, describeColor, hexToHsl, hslToHex } from "./color";
import type { Preferences } from "./preferences";
import type { OutfitRequest } from "./request";
import type { ExtraItem } from "./extras";
import { createRng, pick, weightedPick, type Rng } from "./rng";

export type OutfitItem = {
  garment: Garment;
  cut: string;
  color: Color;
  pattern: Pattern;
  patternColor: Color; // second colour used by the pattern / trims
};

export type Outfit = {
  id: string;
  seed: number;
  createdAt: string;
  style: Style;
  fusionWith?: Style;
  paletteName: string;
  harmony: string; // "kuratiert", "analog", "komplementär", ...
  bottom: "jeans" | "jogger";
  palette: Color[];
  items: Record<Garment, OutfitItem>;
  description: string;
  imagePrompt: string;
  prefsVersion: number;
  extras?: ExtraItem[]; // jacket, bag, accessories (see extras.ts)
  form?: Partial<Record<Garment, string[]>>; // form feature ids per garment
};

const ROLE_KEYS = ["base", "mid", "accent", "light"] as const;
type Role = (typeof ROLE_KEYS)[number];

const colorScore = (col: Color, weights: Record<string, number>) =>
  col.tags.reduce((s, t) => s + (weights[t] ?? 0), 0);

const paletteScore = (p: Palette, weights: Record<string, number>) =>
  ROLE_KEYS.reduce((s, r) => s + colorScore(p[r], weights), 0);

const HARMONIES = [
  "analog",
  "komplementär",
  "triadisch",
  "ton-in-ton",
] as const;

const inventedColor = (hex: string, ...tags: string[]): Color => {
  const name = describeColor(hex);
  return { name, hex, tags: [name.toLowerCase(), ...tags] };
};

/** Find a hue the user seems to like (from colour weights), if any. */
const preferredHue = (rng: Rng, weights: Record<string, number>) => {
  const liked = Object.entries(weights)
    .filter(([, w]) => w > 0.5)
    .map(([tag]) => tag);
  if (liked.length === 0) return undefined;
  const tag = pick(rng, liked);
  for (const s of STYLES)
    for (const p of STYLE_DEFS[s].palettes)
      for (const r of ROLE_KEYS)
        if (p[r].tags.includes(tag)) {
          const hsl = hexToHsl(p[r].hex);
          if (hsl.s > 12) return hsl.h;
        }
  return undefined;
};

/** A palette that is not in the catalogue: harmony rules inside style bounds. */
export const inventPalette = (
  rng: Rng,
  style: Style,
  weights: Record<string, number>
): { palette: Palette; harmony: string } => {
  const { sat, light, hues } = STYLE_DEFS[style].hsl;
  const harmony = pick(rng, HARMONIES);
  const between = (lo: number, hi: number) => lo + rng() * (hi - lo);
  const [hLo, hHi] = pick(rng, hues);
  const h0 = preferredHue(rng, weights) ?? between(hLo, hHi);
  const offsets: Record<(typeof HARMONIES)[number], [number, number]> = {
    analog: [28, -28],
    komplementär: [0, 180],
    triadisch: [120, 240],
    "ton-in-ton": [0, 10],
  };
  const [o1, o2] = offsets[harmony];
  const s = between(sat[0], sat[1]);
  // Neutrals anchor the look (dark base + off-white), the harmony lives in
  // mid and accent. Streetwear anchors on near-black, the others on a deep tone.
  const street = style === "streetwear";
  const base = street
    ? hslToHex(h0, between(0, 8), between(light[0], light[0] + 8))
    : hslToHex(h0, Math.min(s, 35), between(light[0], light[0] + 8));
  const lightC = street
    ? hslToHex(40, between(0, 8), between(light[1] - 2, light[1] + 3))
    : hslToHex(40, between(18, 35), between(light[1] - 2, light[1] + 3));
  const mid = hslToHex(h0 + o1, s * 0.55, between(50, 64));
  const accent = hslToHex(
    h0 + o2,
    between((sat[0] + sat[1]) / 2, sat[1]),
    between(42, 56)
  );
  const colors = [
    inventedColor(base, "dunkel"),
    inventedColor(mid),
    inventedColor(accent),
    inventedColor(lightC, "hell"),
  ];
  // keep names unique within a palette
  const suffix = ["", " (dunkel)", " (mittel)", " (Akzent)", " (hell)"];
  colors.forEach((col, i) => {
    if (colors.slice(0, i).some((o) => o.name === col.name))
      col.name += suffix[i + 1];
  });
  return {
    harmony,
    palette: {
      name: `Eigenkreation (${harmony})`,
      base: colors[0],
      mid: colors[1],
      accent: colors[2],
      light: colors[3],
    },
  };
};

const DENIM_BY_STYLE: Record<Style, number[]> = {
  // index into DENIM: Raw, Mid, Light, Black, Ecru
  oldMoney: [3, 1, 0, 0, 2],
  streetwear: [1, 2, 2, 3, 0],
  retro: [1, 3, 3, 1, 1],
};

const patternPool = (
  style: Style,
  garment: Garment,
  prefs: Preferences
): Pattern[] => {
  const own = STYLE_DEFS[style].patterns[garment] ?? ["uni"];
  // Strongly liked patterns cross over into other styles for tops/beanies/joggers.
  const crossover =
    garment === "jeans" || garment === "schuhe"
      ? []
      : (Object.entries(prefs.patterns) as [Pattern, number][])
          .filter(
            ([p, w]) =>
              w >= 1.5 &&
              !own.includes(p) &&
              (
                PATTERN_GARMENTS[p] ?? ["hoodie", "tshirt", "jogger", "muetze"]
              ).includes(garment)
          )
          .map(([p]) => p);
  return [...new Set<Pattern>(["uni", ...own, ...crossover])];
};

const choosePattern = (
  rng: Rng,
  style: Style,
  garment: Garment,
  prefs: Preferences,
  allowPattern: boolean
): Pattern => {
  if (!allowPattern) return "uni";
  const pool = patternPool(style, garment, prefs);
  return weightedPick(rng, pool, (p) =>
    p === "uni" ? 1.2 : 1 + Math.max(-0.9, prefs.patterns[p] ?? 0)
  );
};

const chooseCut = (
  rng: Rng,
  style: Style,
  garment: Garment,
  prefs: Preferences
) =>
  weightedPick(rng, STYLE_DEFS[style].cuts[garment], (cut) => {
    const lc = cut.toLowerCase();
    return (
      1 +
      Object.entries(prefs.cuts).reduce(
        (s, [k, w]) => (lc.includes(k) ? s + w : s),
        0
      )
    );
  });

export const generateOutfit = (
  request: Partial<OutfitRequest>,
  prefs: Preferences,
  opts: { seed?: number; now?: Date } = {}
): Outfit => {
  const seed = request.seed ?? opts.seed ?? Math.floor(Math.random() * 2 ** 31);
  const rng = createRng(seed);
  const now = opts.now ?? new Date();

  // colour weights: learned profile + one-off hint from the request
  const weights: Record<string, number> = { ...prefs.colors };
  if (request.colorHint) {
    const hint = request.colorHint.toLowerCase();
    weights[hint] = (weights[hint] ?? 0) + 3;
  }

  // 1. style (or a fusion of two)
  const byPrefs = () => weightedPick(rng, STYLES, (s) => prefs.styles[s]);
  let style: Style;
  let fusionWith: Style | undefined;
  if (request.style === "mix") {
    style = byPrefs();
    fusionWith = weightedPick(
      rng,
      STYLES.filter((s) => s !== style),
      (s) => prefs.styles[s]
    );
  } else {
    style = request.style ?? byPrefs();
  }
  const def = STYLE_DEFS[style];
  const cutStyle = fusionWith ?? style; // fusion: palette of one, cuts of other

  // 2. palette: curated (weighted by liked colours) or self-invented
  let palette: Palette;
  let harmony = "kuratiert";
  if (rng() < 0.6) {
    palette = weightedPick(rng, def.palettes, (p) =>
      Math.exp(0.5 * Math.min(6, paletteScore(p, weights)))
    );
  } else {
    ({ palette, harmony } = inventPalette(rng, style, weights));
  }

  // 3. bottom
  const bottom = request.bottom ?? (rng() < 0.5 ? "jeans" : "jogger");

  // 4. colours per garment by role
  const roleOf = (roles: Role[], w: number[]) =>
    palette[
      weightedPick(
        rng,
        roles,
        (r) => w[roles.indexOf(r)] + colorScore(palette[r], weights)
      )
    ];
  const focus = request.focus;
  const hoodie = roleOf(
    ["mid", "accent", "base"],
    [2, focus === "hoodie" ? 4 : 1, 1.5]
  );
  let tshirt = roleOf(
    ["light", "accent", "mid"],
    [3, focus === "tshirt" ? 4 : 0.8, 0.6]
  );
  if (tshirt.hex === hoodie.hex || contrastRatio(tshirt.hex, hoodie.hex) < 1.5)
    tshirt = hoodie.hex === palette.light.hex ? palette.base : palette.light;
  const jogger = roleOf(["base", "mid"], [3, 1.5]);
  const denim = weightedPick(rng, DENIM, (d) => {
    const i = DENIM.indexOf(d);
    const styleWeight = DENIM_BY_STYLE[style].filter((x) => x === i).length;
    return styleWeight + colorScore(d, weights) * 0.5;
  });
  const shoes = roleOf(
    ["light", "base", "mid"],
    [2, 2, focus === "schuhe" ? 3 : 0.7]
  );
  let beanie = roleOf(
    ["accent", "base", "mid"],
    [focus === "muetze" ? 5 : 2, 1.5, 1]
  );
  if (beanie.hex === hoodie.hex)
    beanie = palette.base.hex === hoodie.hex ? palette.accent : palette.base;

  const colors: Record<Garment, Color> = {
    jeans: denim,
    jogger,
    hoodie,
    tshirt,
    schuhe: shoes,
    muetze: beanie,
  };

  // 5. patterns: at most two patterned pieces keep a look wearable
  const order = [...GARMENTS].sort((a, b) =>
    a === focus ? -1 : b === focus ? 1 : rng() - 0.5
  );
  let patterned = 0;
  const items = {} as Record<Garment, OutfitItem>;
  for (const g of order) {
    const pattern = choosePattern(rng, style, g, prefs, patterned < 2);
    if (pattern !== "uni") patterned++;
    const main = colors[g];
    const second = [palette.light, palette.accent, palette.base, palette.mid]
      .filter((c) => c.hex !== main.hex)
      .sort(
        (a, b) =>
          contrastRatio(b.hex, main.hex) - contrastRatio(a.hex, main.hex)
      );
    items[g] = {
      garment: g,
      cut: chooseCut(
        rng,
        g === "jeans" || g === "schuhe"
          ? cutStyle
          : rng() < 0.5
            ? style
            : cutStyle,
        g,
        prefs
      ),
      color: main,
      pattern,
      // cable knit is tonal: the texture, not a second colour
      patternColor:
        pattern === "uni" || pattern === "zopfstrick"
          ? main
          : (second[rng() < 0.7 ? 0 : 1] ?? second[0]),
    };
  }

  const { description, imagePrompt } = describeOutfit(
    { style, fusionWith, paletteName: palette.name, harmony, bottom, items },
    request.mood
  );

  return {
    id:
      request.id ??
      `${now.toISOString().replace(/[:.]/g, "-")}-${seed.toString(36)}`,
    seed,
    createdAt: now.toISOString(),
    style,
    fusionWith,
    paletteName: palette.name,
    harmony,
    bottom,
    palette: ROLE_KEYS.map((r) => palette[r]),
    items,
    description,
    imagePrompt,
    prefsVersion: prefs.version,
  };
};

/** German description and English image prompt for an outfit. */
export const describeOutfit = (
  o: Pick<
    Outfit,
    "style" | "fusionWith" | "paletteName" | "harmony" | "bottom" | "items"
  >,
  mood?: string
) => {
  const def = STYLE_DEFS[o.style];
  const styleLabel = o.fusionWith
    ? `${def.label} × ${STYLE_DEFS[o.fusionWith].label}`
    : def.label;
  const describe = (g: Garment) => {
    const it = o.items[g];
    const pat =
      it.pattern === "uni"
        ? ""
        : it.pattern === "zopfstrick"
          ? " mit Zopfstrick (Ton in Ton)"
          : ` mit ${PATTERN_LABEL[it.pattern]} in ${it.patternColor.name}`;
    return `${GARMENT_LABEL[g]}: ${it.cut} in ${it.color.name}${pat}`;
  };
  const shown: Garment[] = ["muetze", "hoodie", "tshirt", o.bottom, "schuhe"];
  const other = o.bottom === "jeans" ? "jogger" : "jeans";
  const description =
    `${styleLabel} – Palette „${o.paletteName}“ (${o.harmony}). ` +
    shown.map(describe).join(" · ") +
    ` · Alternative: ${describe(other)}.`;
  const en = (g: Garment) => {
    const it = o.items[g];
    const pat =
      it.pattern === "uni"
        ? ""
        : ` with ${it.pattern} pattern in ${it.patternColor.hex}`;
    return `${it.color.name} (${it.color.hex}) ${it.cut} ${g === "muetze" ? "beanie" : g === "schuhe" ? "shoes" : g}${pat}`;
  };
  const imagePrompt =
    `Fashion flat lay photo, ${styleLabel} outfit: ` +
    shown.map(en).join(", ") +
    `. ${def.promptHint}${mood ? `, ${mood}` : ""}. High detail, no people, no text, no logos.`;
  return { description, imagePrompt };
};
