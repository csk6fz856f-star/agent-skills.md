// COLUP logo generator. Five archetypes borrow the design language of big
// fashion houses (luxury wordmark, heritage crest, monogram, sports mark,
// varsity patch) without copying any protected sign: no triangle plaque, no
// polo rider, no interlocking double letters, no three stripes or trefoil.
// Every logo carries the wordmark COLUP; tests enforce it.

import { STYLE_DEFS } from "../outfit/catalog";
import { contrastRatio } from "../outfit/color";
import { createRng, pick, weightedPick, type Rng } from "../outfit/rng";

export const BRAND = "COLUP";

export const ARCHETYPES = [
  "maison",
  "heritage",
  "monogram",
  "sport",
  "varsity",
] as const;
export type Archetype = (typeof ARCHETYPES)[number];

export const ARCHETYPE_INFO: Record<
  Archetype,
  { label: string; inspiration: string }
> = {
  maison: {
    label: "Maison",
    inspiration:
      "Italienische Luxus-Wortmarke: hoher Kontrast, viel Sperrung, ruhige Fläche (Richtung Prada)",
  },
  heritage: {
    label: "Heritage",
    inspiration:
      "Amerikanischer Klassiker: Emblem, Serifenschrift, Gründungsjahr (Richtung Ralph Lauren)",
  },
  monogram: {
    label: "Monogramm",
    inspiration:
      "Luxus-Monogramm mit Rahmen und Farbband (Richtung Gucci), eigenes Initial statt Doppelbuchstaben",
  },
  sport: {
    label: "Sport",
    inspiration:
      "Kräftige, geometrische Sportmarke mit Bewegungssymbol (Richtung Adidas), eigene Formen statt Streifen",
  },
  varsity: {
    label: "Varsity",
    inspiration:
      "College-Patch der Retro-Sportbekleidung: Bogenschrift, Sterne, Jahreszahl",
  },
};

type Font = { family: string; weight: number; label: string; em: number };

const FONTS: Record<string, Font> = {
  bodoni: {
    family: "'Bodoni Moda', Didot, serif",
    weight: 600,
    label: "Bodoni Moda",
    em: 0.74,
  },
  playfair: {
    family: "'Playfair Display', Georgia, serif",
    weight: 600,
    label: "Playfair Display",
    em: 0.74,
  },
  cormorant: {
    family: "'Cormorant Garamond', Garamond, serif",
    weight: 600,
    label: "Cormorant Garamond",
    em: 0.66,
  },
  cinzel: {
    family: "Cinzel, 'Trajan Pro', serif",
    weight: 600,
    label: "Cinzel",
    em: 0.8,
  },
  montserrat: {
    family: "Montserrat, 'Helvetica Neue', Arial, sans-serif",
    weight: 800,
    label: "Montserrat ExtraBold",
    em: 0.8,
  },
  archivo: {
    family: "'Archivo Black', 'Arial Black', sans-serif",
    weight: 400,
    label: "Archivo Black",
    em: 0.86,
  },
  oswald: {
    family: "Oswald, 'Arial Narrow', sans-serif",
    weight: 700,
    label: "Oswald",
    em: 0.52,
  },
  graduate: {
    family: "Graduate, 'Rockwell', serif",
    weight: 400,
    label: "Graduate",
    em: 0.78,
  },
};

const FONT_CHOICES: Record<Archetype, string[]> = {
  maison: ["bodoni", "playfair", "cormorant"],
  heritage: ["cormorant", "cinzel", "playfair"],
  monogram: ["playfair", "bodoni", "cinzel"],
  sport: ["archivo", "montserrat", "oswald"],
  varsity: ["graduate", "oswald", "archivo"],
};

export type LogoColors = {
  ink: string; // main colour of the mark on a light ground
  light: string; // light ground / ink on dark ground
  accent: string;
  names: [string, string, string];
};

export type Logo = {
  id: string;
  seed: number;
  createdAt: string;
  archetype: Archetype;
  layout: string;
  emblem?: string;
  tagline: string;
  font: Font;
  colors: LogoColors;
};

const MONO: LogoColors[] = [
  {
    ink: "#151515",
    light: "#f5f2ea",
    accent: "#b8955a",
    names: ["Schwarz", "Creme", "Altgold"],
  },
  {
    ink: "#1d2a44",
    light: "#f1ead8",
    accent: "#b8955a",
    names: ["Navy", "Creme", "Altgold"],
  },
];

type ColorWeights = Record<string, number>;

const paletteColors = (
  styles: (keyof typeof STYLE_DEFS)[],
  rng: Rng,
  weights: ColorWeights = {}
): LogoColors => {
  // liked colours (from training) make their palettes more likely
  const all = styles.flatMap((st) => STYLE_DEFS[st].palettes);
  const score = (pl: (typeof all)[number]) =>
    [pl.base, pl.mid, pl.accent, pl.light].reduce(
      (sum, c) => sum + c.tags.reduce((t, tag) => t + (weights[tag] ?? 0), 0),
      0
    );
  const liked = Object.values(weights).some((v) => v > 0);
  // without training keep the original draw, so saved seeds stay identical
  const p = liked
    ? weightedPick(rng, all, (pl) => Math.exp(0.5 * Math.min(6, score(pl))))
    : pick(rng, STYLE_DEFS[pick(rng, styles)].palettes);
  // ink must read clearly on the light ground
  const ink =
    contrastRatio(p.base.hex, p.light.hex) > 4
      ? p.base
      : { name: "Schwarz", hex: "#151515" };
  const accent =
    contrastRatio(p.accent.hex, p.light.hex) > 1.6 ? p.accent : p.mid;
  return {
    ink: ink.hex,
    light: p.light.hex,
    accent: accent.hex,
    names: [ink.name, p.light.name, accent.name],
  };
};

const COLOR_SOURCES: Record<
  Archetype,
  (rng: Rng, w: ColorWeights) => LogoColors
> = {
  maison: (rng, w) =>
    rng() < monoChance(0.6, w)
      ? pick(rng, MONO)
      : paletteColors(["oldMoney"], rng, w),
  heritage: (rng, w) =>
    rng() < monoChance(0.3, w) ? MONO[1] : paletteColors(["oldMoney"], rng, w),
  monogram: (rng, w) => paletteColors(["oldMoney", "retro"], rng, w),
  sport: (rng, w) =>
    rng() < monoChance(0.35, w)
      ? MONO[0]
      : paletteColors(["streetwear"], rng, w),
  varsity: (rng, w) => paletteColors(["retro"], rng, w),
};

// with liked colours, plain black/navy logos become rarer
function monoChance(base: number, w: ColorWeights) {
  return Object.values(w).some((v) => v > 0.5) ? base * 0.35 : base;
}

/** Training bias for logos: how likely each direction is, which colours are liked. */
export type LogoBias = {
  archetypes?: Partial<Record<Archetype, number>>;
  colors?: ColorWeights;
};

const LAYOUTS: Record<Archetype, string[]> = {
  maison: ["wortmarke", "plakette", "oval"],
  heritage: ["emblem-oben", "emblem-links"],
  monogram: ["rahmen", "farbband"],
  sport: ["symbol-oben", "symbol-links"],
  varsity: ["rundpatch", "bogen"],
};

const TAGLINES: Record<Archetype, string[]> = {
  maison: ["MAISON", "ATELIER", "EST. MMXXVI", "COLLECTION"],
  heritage: ["EST. 2026", "CLUB · EST. 2026", "HERITAGE GOODS", "OUTFITTERS"],
  monogram: ["EST. 2026", "MAISON", "ATELIER"],
  sport: ["SPORT", "PERFORMANCE", "ATHLETICS", "MOVEMENT"],
  varsity: ["ATHLETIC DEPT.", "EST. 2026", "VARSITY CLUB", "SPORTSWEAR"],
};

const EMBLEMS: Record<Archetype, string[]> = {
  maison: [],
  heritage: ["lorbeer", "krone", "wappen", "stern"],
  monogram: ["kreis", "raute", "achteck", "doppelkreis"],
  sport: ["geteilter-kreis", "doppel-chevron", "segment-c", "keil"],
  varsity: ["stern", "lorbeer"],
};

export type LogoOverrides = {
  layout?: string;
  emblem?: string;
  tagline?: string;
  colors?: Partial<Pick<LogoColors, "ink" | "light" | "accent">>;
};

/** Layouts and emblems that exist for an archetype (for forms and validation). */
export const logoOptions = (a: Archetype) => ({
  layouts: LAYOUTS[a],
  emblems: EMBLEMS[a],
  taglines: TAGLINES[a],
});

const HEX = /^#[0-9a-f]{6}$/i;

export const generateLogo = (
  opts: {
    archetype?: Archetype;
    seed?: number;
    now?: Date;
    overrides?: LogoOverrides;
    bias?: LogoBias;
  } = {}
): Logo => {
  const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 31);
  const rng = createRng(seed);
  const aw = opts.bias?.archetypes;
  const archetype =
    opts.archetype ??
    (aw
      ? weightedPick(rng, ARCHETYPES, (a) => 0.4 + 2 * (aw[a] ?? 0))
      : pick(rng, ARCHETYPES));
  const emblems = EMBLEMS[archetype];
  const now = opts.now ?? new Date();
  const logo: Logo = {
    id: `logo-${seed.toString(36)}`,
    seed,
    createdAt: now.toISOString(),
    archetype,
    layout: pick(rng, LAYOUTS[archetype]),
    emblem: emblems.length ? pick(rng, emblems) : undefined,
    tagline: pick(rng, TAGLINES[archetype]),
    font: FONTS[pick(rng, FONT_CHOICES[archetype])],
    colors: COLOR_SOURCES[archetype](rng, opts.bias?.colors ?? {}),
  };
  const o = opts.overrides;
  if (!o) return logo;
  if (o.layout && LAYOUTS[archetype].includes(o.layout)) logo.layout = o.layout;
  if (o.emblem && emblems.includes(o.emblem)) logo.emblem = o.emblem;
  // taglines are printed in the logo: keep them short and plain
  const tagline = o.tagline
    ?.toUpperCase()
    .replace(/[^A-Z0-9ÄÖÜ .·&-]/g, "")
    .trim()
    .slice(0, 24);
  if (tagline) logo.tagline = tagline;
  const c = {
    ...logo.colors,
    names: [...logo.colors.names] as LogoColors["names"],
  };
  if (o.colors?.ink && HEX.test(o.colors.ink))
    [c.ink, c.names[0]] = [o.colors.ink, "Wunschfarbe"];
  if (o.colors?.light && HEX.test(o.colors.light))
    [c.light, c.names[1]] = [o.colors.light, "Wunschfarbe"];
  if (o.colors?.accent && HEX.test(o.colors.accent))
    [c.accent, c.names[2]] = [o.colors.accent, "Wunschfarbe"];
  logo.colors = c;
  return logo;
};

// --- drawing -------------------------------------------------------------------

const W = 600;
const H = 360;

/** Wordmark that always fits `width`: font size from the font's average glyph width. */
const word = (
  text: string,
  x: number,
  y: number,
  width: number,
  font: Font,
  fill: string,
  opts: {
    tracking?: number;
    size?: number;
    extra?: string;
    anchor?: string;
  } = {}
) => {
  const tracking = opts.tracking ?? 0.2; // letter spacing in em
  const n = text.length;
  const size = Math.min(
    opts.size ?? 999,
    width / (n * font.em + (n - 1) * tracking)
  );
  return `<text x="${x}" y="${y}" text-anchor="${opts.anchor ?? "middle"}" font-family="${font.family}" font-weight="${font.weight}" font-size="${size.toFixed(1)}" letter-spacing="${(size * tracking).toFixed(1)}" fill="${fill}" ${opts.extra ?? ""}>${text}</text>`;
};

const small = (
  text: string,
  x: number,
  y: number,
  fill: string,
  family: string,
  size = 13,
  tracking = 0.32
) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="${family}" font-weight="600" font-size="${size}" letter-spacing="${size * tracking}" fill="${fill}">${text}</text>`;

const SANS_SMALL = "Montserrat, 'Helvetica Neue', Arial, sans-serif";

const laurel = (cx: number, cy: number, s: number, fill: string) => {
  let out = "";
  for (const side of [-1, 1]) {
    out += `<path d="M${cx} ${cy + s * 0.55} Q${cx + side * s * 0.75} ${cy + s * 0.3} ${cx + side * s * 0.62} ${cy - s * 0.55}" fill="none" stroke="${fill}" stroke-width="${s * 0.04}"/>`;
    for (let i = 0; i < 6; i++) {
      const t = 0.12 + i * 0.15;
      const x = cx + side * (s * 0.75 * 2 * t * (1 - t) + s * 0.62 * t * t);
      const y =
        cy +
        s * 0.55 * (1 - t) * (1 - t) +
        s * 0.3 * 2 * t * (1 - t) -
        s * 0.55 * t * t;
      const rot = side * (25 + i * 8);
      out += `<ellipse cx="${x + side * s * 0.07}" cy="${y}" rx="${s * 0.11}" ry="${s * 0.045}" transform="rotate(${-rot} ${x + side * s * 0.07} ${y})" fill="${fill}"/>`;
    }
  }
  return out;
};

const star = (cx: number, cy: number, r: number, fill: string) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.42 : r;
    return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }).join(" ");
  return `<polygon points="${pts}" fill="${fill}"/>`;
};

const emblemSvg = (
  logo: Logo,
  name: string,
  cx: number,
  cy: number,
  s: number,
  ink: string,
  ground: string
) => {
  const f = logo.font.family;
  switch (name) {
    case "lorbeer":
      return (
        laurel(cx, cy, s, ink) +
        `<text x="${cx}" y="${cy + s * 0.18}" text-anchor="middle" font-family="${f}" font-weight="600" font-size="${s * 0.55}" fill="${ink}">C</text>`
      );
    case "krone":
      return `<path d="M${cx - s * 0.5} ${cy + s * 0.3}L${cx - s * 0.55} ${cy - s * 0.25}L${cx - s * 0.22} ${cy}L${cx} ${cy - s * 0.42}L${cx + s * 0.22} ${cy}L${cx + s * 0.55} ${cy - s * 0.25}L${cx + s * 0.5} ${cy + s * 0.3}Z" fill="${ink}"/><rect x="${cx - s * 0.5}" y="${cy + s * 0.36}" width="${s}" height="${s * 0.1}" fill="${ink}"/>${[-0.55, 0, 0.55].map((d) => `<circle cx="${cx + d * s}" cy="${cy - (d === 0 ? 0.48 : 0.31) * s}" r="${s * 0.07}" fill="${logo.colors.accent}"/>`).join("")}`;
    case "wappen":
      return `<path d="M${cx - s * 0.45} ${cy - s * 0.5}H${cx + s * 0.45}V${cy + s * 0.05}Q${cx + s * 0.45} ${cy + s * 0.45} ${cx} ${cy + s * 0.62}Q${cx - s * 0.45} ${cy + s * 0.45} ${cx - s * 0.45} ${cy + s * 0.05}Z" fill="${ink}"/><path d="M${cx - s * 0.37} ${cy - s * 0.42}H${cx + s * 0.37}V${cy + s * 0.04}Q${cx + s * 0.37} ${cy + s * 0.38} ${cx} ${cy + s * 0.52}Q${cx - s * 0.37} ${cy + s * 0.38} ${cx - s * 0.37} ${cy + s * 0.04}Z" fill="none" stroke="${ground}" stroke-width="${s * 0.025}"/><text x="${cx}" y="${cy + s * 0.2}" text-anchor="middle" font-family="${f}" font-weight="600" font-size="${s * 0.55}" fill="${ground}">C</text>`;
    case "stern":
      return star(cx, cy, s * 0.42, ink);
    default:
      return "";
  }
};

const sportIcon = (
  name: string,
  cx: number,
  cy: number,
  s: number,
  ink: string,
  ground: string,
  accent: string,
  uid: string
) => {
  switch (name) {
    case "geteilter-kreis":
      return `<clipPath id="${uid}-c"><circle cx="${cx}" cy="${cy}" r="${s / 2}"/></clipPath><circle cx="${cx}" cy="${cy}" r="${s / 2}" fill="${ink}"/><g clip-path="url(#${uid}-c)"><path d="M${cx - s} ${cy + s * 0.25}L${cx + s} ${cy - s * 0.35}L${cx + s} ${cy - s * 0.2}L${cx - s} ${cy + s * 0.4}Z" fill="${ground}"/><path d="M${cx - s} ${cy + s * 0.5}L${cx + s} ${cy - s * 0.1}L${cx + s} ${cy + s * 0.05}L${cx - s} ${cy + s * 0.65}Z" fill="${accent}"/></g>`;
    case "doppel-chevron":
      return [0, 1]
        .map(
          (i) =>
            `<path d="M${cx - s * 0.5} ${cy + s * (0.3 - i * 0.38)}L${cx} ${cy - s * (0.12 + i * 0.38)}L${cx + s * 0.5} ${cy + s * (0.3 - i * 0.38)}" fill="none" stroke="${i ? accent : ink}" stroke-width="${s * 0.16}" stroke-linejoin="miter"/>`
        )
        .join("");
    case "segment-c": {
      const r = s * 0.42;
      const arc = (a0: number, a1: number, col: string) => {
        const p = (a: number) =>
          `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
        return `<path d="M${p(a0)}A${r} ${r} 0 0 1 ${p(a1)}" fill="none" stroke="${col}" stroke-width="${s * 0.17}"/>`;
      };
      const d = Math.PI / 180;
      return (
        arc(40 * d, 130 * d, ink) +
        arc(140 * d, 220 * d, accent) +
        arc(230 * d, 320 * d, ink)
      );
    }
    case "keil":
      return `<path d="M${cx - s * 0.55} ${cy + s * 0.35}L${cx + s * 0.1} ${cy - s * 0.45}L${cx + s * 0.55} ${cy - s * 0.45}L${cx - s * 0.1} ${cy + s * 0.35}Z" fill="${ink}"/><path d="M${cx + s * 0.05} ${cy + s * 0.35}L${cx + s * 0.4} ${cy - s * 0.08}L${cx + s * 0.62} ${cy - s * 0.08}L${cx + s * 0.27} ${cy + s * 0.35}Z" fill="${accent}"/>`;
    default:
      return "";
  }
};

const frame = (
  name: string,
  cx: number,
  cy: number,
  s: number,
  ink: string
) => {
  const sw = s * 0.03;
  switch (name) {
    case "raute":
      return `<path d="M${cx} ${cy - s * 0.6}L${cx + s * 0.6} ${cy}L${cx} ${cy + s * 0.6}L${cx - s * 0.6} ${cy}Z" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
    case "achteck": {
      const pts = Array.from({ length: 8 }, (_, i) => {
        const a = Math.PI / 8 + (i * Math.PI) / 4;
        return `${(cx + Math.cos(a) * s * 0.55).toFixed(1)},${(cy + Math.sin(a) * s * 0.55).toFixed(1)}`;
      }).join(" ");
      return `<polygon points="${pts}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
    }
    case "doppelkreis":
      return `<circle cx="${cx}" cy="${cy}" r="${s * 0.55}" fill="none" stroke="${ink}" stroke-width="${sw}"/><circle cx="${cx}" cy="${cy}" r="${s * 0.48}" fill="none" stroke="${ink}" stroke-width="${sw * 0.5}"/>`;
    default:
      return `<circle cx="${cx}" cy="${cy}" r="${s * 0.55}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
  }
};

export type LogoGround = "hell" | "dunkel" | "farbe";

/** The logo as a standalone SVG on the chosen ground. */
/**
 * `onColor`: print the logo onto a surface of that colour (a garment): no
 * background, ink picked for contrast with the surface.
 */
export const renderLogoSvg = (
  logo: Logo,
  ground: LogoGround = "hell",
  opts: { onColor?: string } = {}
) => {
  const { colors } = logo;
  if (opts.onColor) return renderOn(logo, opts.onColor);
  const bg =
    ground === "hell"
      ? colors.light
      : ground === "dunkel"
        ? colors.ink
        : colors.accent;
  const ink =
    ground === "hell"
      ? colors.ink
      : ground === "dunkel"
        ? colors.light
        : contrastRatio(colors.light, colors.accent) >
            contrastRatio(colors.ink, colors.accent)
          ? colors.light
          : colors.ink;
  const accent =
    ground === "farbe"
      ? ink === colors.light
        ? colors.ink
        : colors.light
      : colors.accent;
  return draw(logo, `${logo.id}-${ground}`, bg, ink, accent, true);
};

const renderOn = (logo: Logo, surface: string) => {
  const { colors } = logo;
  // the brand's own colours first; plain black or white only if neither reads
  const own = [colors.ink, colors.light].sort(
    (a, b) => contrastRatio(b, surface) - contrastRatio(a, surface)
  )[0];
  const plain =
    contrastRatio("#111111", surface) > contrastRatio("#f7f7f5", surface)
      ? "#111111"
      : "#f7f7f5";
  const ink = contrastRatio(own, surface) >= 3 ? own : plain;
  const accent =
    contrastRatio(colors.accent, surface) > 1.8 ? colors.accent : ink;
  return draw(
    logo,
    `${logo.id}-on${surface.slice(1)}`,
    surface,
    ink,
    accent,
    false
  );
};

const draw = (
  logo: Logo,
  uid: string,
  bg: string,
  ink: string,
  accent: string,
  withGround: boolean
) => {
  const { font } = logo;
  const cx = W / 2;
  let body = "";

  switch (logo.archetype) {
    case "maison":
      if (logo.layout === "plakette" || logo.layout === "oval") {
        body +=
          logo.layout === "oval"
            ? `<ellipse cx="${cx}" cy="175" rx="230" ry="98" fill="${ink}"/><ellipse cx="${cx}" cy="175" rx="216" ry="85" fill="none" stroke="${bg}" stroke-width="1.5"/>`
            : `<rect x="90" y="92" width="420" height="168" rx="6" fill="${ink}"/><rect x="102" y="104" width="396" height="144" rx="3" fill="none" stroke="${bg}" stroke-width="1.5"/>`;
        body += word(BRAND, cx, 192, 300, font, bg, { tracking: 0.28 });
        body += small(logo.tagline, cx, 226, bg, SANS_SMALL, 12);
      } else {
        body += `<line x1="150" y1="122" x2="450" y2="122" stroke="${ink}" stroke-width="1"/><line x1="150" y1="248" x2="450" y2="248" stroke="${ink}" stroke-width="1"/>`;
        body += word(BRAND, cx, 205, 380, font, ink, { tracking: 0.34 });
        body += small(logo.tagline, cx, 280, ink, SANS_SMALL, 13);
      }
      break;
    case "heritage": {
      const e = logo.emblem ?? "stern";
      if (logo.layout === "emblem-links") {
        body += emblemSvg(logo, e, 150, 178, 120, ink, bg);
        body += `<line x1="230" y1="110" x2="230" y2="250" stroke="${accent}" stroke-width="2"/>`;
        body += word(BRAND, 255, 190, 270, font, ink, {
          tracking: 0.14,
          anchor: "start",
        });
        body += `<text x="257" y="226" font-family="${SANS_SMALL}" font-weight="600" font-size="12" letter-spacing="3.6" fill="${ink}">${logo.tagline}</text>`;
      } else {
        body += emblemSvg(logo, e, cx, 118, 110, ink, bg);
        body += word(BRAND, cx, 252, 330, font, ink, { tracking: 0.18 });
        body += `<line x1="200" y1="284" x2="260" y2="284" stroke="${accent}" stroke-width="1.5"/><line x1="340" y1="284" x2="400" y2="284" stroke="${accent}" stroke-width="1.5"/>`;
        body += small(logo.tagline, cx, 289, ink, SANS_SMALL, 12, 0.28);
      }
      break;
    }
    case "monogram":
      if (logo.layout === "farbband") {
        body += word(BRAND, cx, 160, 360, font, ink, { tracking: 0.26 });
        body += `<rect x="130" y="196" width="340" height="10" fill="${accent}"/><rect x="130" y="206" width="340" height="10" fill="${ink}"/><rect x="130" y="216" width="340" height="10" fill="${accent}"/>`;
        body += small(logo.tagline, cx, 262, ink, SANS_SMALL, 12);
      } else {
        body += frame(logo.emblem ?? "kreis", cx, 132, 170, ink);
        body += `<text x="${cx}" y="168" text-anchor="middle" font-family="${font.family}" font-weight="${font.weight}" font-size="104" fill="${ink}">C</text>`;
        body += word(BRAND, cx, 282, 250, font, ink, { tracking: 0.32 });
        body += small(logo.tagline, cx, 312, accent, SANS_SMALL, 11);
      }
      break;
    case "sport": {
      const icon = logo.emblem ?? "keil";
      if (logo.layout === "symbol-links") {
        body += sportIcon(icon, 150, 180, 120, ink, bg, accent, uid);
        body += word(BRAND, 232, 205, 300, font, ink, {
          tracking: 0.02,
          anchor: "start",
          extra: `transform="translate(232 205) skewX(-8) translate(-232 -205)"`,
        });
        body += `<text x="236" y="236" font-family="${SANS_SMALL}" font-weight="700" font-size="13" letter-spacing="4.5" fill="${accent}">${logo.tagline}</text>`;
      } else {
        body += sportIcon(icon, cx, 92, 96, ink, bg, accent, uid);
        body += word(BRAND, cx, 262, 340, font, ink, {
          tracking: 0.04,
          size: 96,
        });
        body += small(logo.tagline, cx, 300, accent, SANS_SMALL, 12, 0.4);
      }
      break;
    }
    case "varsity": {
      const font2 = font;
      if (logo.layout === "rundpatch") {
        body += `<circle cx="${cx}" cy="180" r="150" fill="${ink}"/><circle cx="${cx}" cy="180" r="138" fill="none" stroke="${bg}" stroke-width="2" stroke-dasharray="6 5"/><circle cx="${cx}" cy="180" r="84" fill="${bg}"/>`;
        body += `<path id="${uid}-top" d="M${cx - 110} 180A110 110 0 0 1 ${cx + 110} 180" fill="none"/><path id="${uid}-bot" d="M${cx - 112} 180A112 112 0 0 0 ${cx + 112} 180" fill="none"/>`;
        body += `<text font-family="${font2.family}" font-weight="${font2.weight}" font-size="40" letter-spacing="6" fill="${bg}" text-anchor="middle"><textPath href="#${uid}-top" startOffset="50%">${BRAND}</textPath></text>`;
        body += `<text font-family="${SANS_SMALL}" font-weight="700" font-size="14" letter-spacing="4" fill="${bg}" text-anchor="middle" dominant-baseline="hanging"><textPath href="#${uid}-bot" startOffset="50%">${logo.tagline}</textPath></text>`;
        body +=
          (logo.emblem === "lorbeer"
            ? laurel(cx, 182, 92, ink)
            : star(cx, 172, 34, accent)) +
          `<text x="${cx}" y="${logo.emblem === "lorbeer" ? 200 : 236}" text-anchor="middle" font-family="${font2.family}" font-weight="${font2.weight}" font-size="${logo.emblem === "lorbeer" ? 52 : 22}" fill="${ink}">${logo.emblem === "lorbeer" ? "C" : "26"}</text>`;
        body += star(cx - 128, 180, 8, bg) + star(cx + 128, 180, 8, bg);
      } else {
        body += `<path id="${uid}-arc" d="M90 220Q300 70 510 220" fill="none"/>`;
        body += `<text font-family="${font2.family}" font-weight="${font2.weight}" font-size="78" letter-spacing="6" fill="${ink}" stroke="${accent}" stroke-width="3" paint-order="stroke" text-anchor="middle"><textPath href="#${uid}-arc" startOffset="50%">${BRAND}</textPath></text>`;
        body +=
          star(cx - 70, 262, 12, accent) +
          star(cx, 262, 16, accent) +
          star(cx + 70, 262, 12, accent);
        body += small(logo.tagline, cx, 312, ink, SANS_SMALL, 14, 0.3);
      }
      break;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${BRAND} Logo">${withGround ? `<rect width="${W}" height="${H}" fill="${bg}"/>` : ""}${body}</svg>`;
};

/** Short German description for the page. */
export const describeLogo = (logo: Logo) => ({
  title: `${ARCHETYPE_INFO[logo.archetype].label} · ${logo.layout}`,
  inspiration: ARCHETYPE_INFO[logo.archetype].inspiration,
  font: logo.font.label,
  colors: [
    { name: logo.colors.names[0], hex: logo.colors.ink },
    { name: logo.colors.names[1], hex: logo.colors.light },
    { name: logo.colors.names[2], hex: logo.colors.accent },
  ],
});
