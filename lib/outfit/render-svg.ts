// Draws an outfit as a flat-lay illustration (SVG). No external image
// service needed; every pattern is a real SVG <pattern>.

import {
  GARMENT_LABEL,
  PATTERN_LABEL,
  STYLE_DEFS,
  type Color,
  type Garment,
} from "./catalog";
import { luminance, shade } from "./color";
import type { Outfit, OutfitItem } from "./generator";
import { featureLabels, type ExtraItem } from "./extras";
import {
  accessoryParts,
  bagParts,
  jacketParts,
  type ShapePart,
} from "./extras-shapes";

const W = 640;
const H = 840;

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

type Box = { w: number; h: number };

const patternDef = (id: string, it: OutfitItem, box: Box, palette: Color[]) => {
  const m = it.color.hex;
  const p = it.patternColor.hex;
  const dark = shade(m, -14);
  const tile = (w: number, h: number, body: string) =>
    `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${m}"/>${body}</pattern>`;
  switch (it.pattern) {
    case "nadelstreifen":
      return tile(
        14,
        14,
        `<rect x="6.4" width="1.2" height="14" fill="${p}" opacity=".85"/>`
      );
    case "breton":
      return tile(18, 18, `<rect y="0" width="18" height="6" fill="${p}"/>`);
    case "hahnentritt":
      return tile(
        16,
        16,
        `<path d="M0 0h8v8H0z M8 8l8 8H8z M0 8l8 8V8z M8 0l8 8V0z" fill="${p}" opacity=".9"/>`
      );
    case "glencheck":
      return tile(
        28,
        28,
        `<g fill="${p}" opacity=".45"><rect x="0" width="2" height="28"/><rect x="5" width="1" height="28"/><rect y="0" width="28" height="2"/><rect y="5" width="28" height="1"/></g><g fill="${dark}" opacity=".35"><rect x="14" width="6" height="28"/><rect y="14" width="28" height="6"/></g>`
      );
    case "argyle":
      return tile(
        32,
        44,
        `<path d="M16 0L32 22L16 44L0 22Z" fill="${p}" opacity=".8"/><path d="M0 0L32 44M32 0L0 44" stroke="${shade(p, 25)}" stroke-width="1" stroke-dasharray="3 3"/>`
      );
    case "zopfstrick":
      return tile(
        22,
        30,
        `<path d="M5 0C17 8 17 22 5 30M17 0C5 8 5 22 17 30" fill="none" stroke="${dark}" stroke-width="3" opacity=".55"/><rect x="0" width="1.5" height="30" fill="${dark}" opacity=".4"/>`
      );
    case "colorblock":
      return tile(
        box.w,
        box.h,
        `<rect y="${box.h * 0.55}" width="${box.w}" height="${box.h * 0.45}" fill="${p}"/><rect y="${box.h * 0.5}" width="${box.w}" height="${box.h * 0.05}" fill="${shade(p, -20)}"/>`
      );
    case "camo":
      return tile(
        70,
        70,
        `<g fill="${dark}"><ellipse cx="14" cy="16" rx="14" ry="8" transform="rotate(25 14 16)"/><ellipse cx="52" cy="50" rx="16" ry="9" transform="rotate(-20 52 50)"/></g><g fill="${p}" opacity=".75"><ellipse cx="46" cy="14" rx="11" ry="6"/><ellipse cx="18" cy="52" rx="12" ry="7" transform="rotate(40 18 52)"/></g>`
      );
    case "schachbrett":
      return tile(
        16,
        16,
        `<rect width="8" height="8" fill="${p}"/><rect x="8" y="8" width="8" height="8" fill="${p}"/>`
      );
    case "seitenstreifen":
      return tile(
        box.w,
        box.h,
        `<rect x="${box.w * 0.06}" width="${box.w * 0.035}" height="${box.h}" fill="${p}"/><rect x="${box.w * 0.905}" width="${box.w * 0.035}" height="${box.h}" fill="${p}"/>`
      );
    case "grafik":
      return tile(
        box.w,
        box.h,
        `<g transform="translate(${box.w / 2} ${box.h * 0.48})"><circle r="${box.w * 0.13}" fill="none" stroke="${p}" stroke-width="6"/><path d="M${-box.w * 0.09} 0h${box.w * 0.18}M0 ${-box.w * 0.09}v${box.w * 0.18}" stroke="${p}" stroke-width="5"/><rect x="${-box.w * 0.16}" y="${box.w * 0.17}" width="${box.w * 0.32}" height="7" fill="${p}"/></g>`
      );
    case "siebziger-streifen": {
      const bands = [palette[1], palette[2], palette[3]].map((c) => c.hex);
      const y = box.h * 0.42;
      return tile(
        box.w,
        box.h,
        bands
          .map(
            (c, i) =>
              `<rect y="${y + i * 12}" width="${box.w}" height="10" fill="${c}"/>`
          )
          .join("")
      );
    }
    case "wellen":
      return tile(
        40,
        22,
        `<path d="M0 11Q10 0 20 11T40 11" fill="none" stroke="${p}" stroke-width="3.5"/>`
      );
    case "punkte":
      return tile(
        16,
        16,
        `<circle cx="4" cy="4" r="2.6" fill="${p}"/><circle cx="12" cy="12" r="2.6" fill="${p}"/>`
      );
    default:
      return "";
  }
};

const fillOf = (id: string, it: OutfitItem) =>
  it.pattern === "uni" || it.pattern === "ringer"
    ? it.color.hex
    : `url(#${id})`;

const stroke = (it: OutfitItem) =>
  shade(it.color.hex, luminance(it.color.hex) < 0.05 ? 18 : -18);

// --- garment shapes (local coordinates) -----------------------------------

const hoodie = (it: OutfitItem, id: string) => {
  const s = stroke(it);
  const f = fillOf(id, it);
  const body =
    "M95 52L205 52L268 88L298 232L258 244L236 134L236 268L64 268L64 134L42 244L2 232L32 88Z";
  const zip = it.cut.toLowerCase().includes("zip");
  return `
  <path d="${body}" fill="${f}" stroke="${s}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="${body}" fill="url(#gloss)"/>
  <rect x="64" y="252" width="172" height="16" fill="${shade(it.color.hex, -8)}" stroke="${s}" stroke-width="1.5"/>
  <path d="M2 232L42 244L45 230L6 218Z M298 232L258 244L255 230L294 218Z" fill="${shade(it.color.hex, -8)}" stroke="${s}" stroke-width="1.5"/>
  ${zip ? `<path d="M150 70V252" stroke="${s}" stroke-width="3" stroke-dasharray="2 2"/>` : `<path d="M100 188H200L214 246H86Z" fill="none" stroke="${s}" stroke-width="2"/>`}
  <path d="M100 54Q100 6 150 6Q200 6 200 54Q176 80 150 80Q124 80 100 54Z" fill="${f}" stroke="${s}" stroke-width="2.5"/>
  <path d="M118 52Q150 30 182 52Q168 70 150 70Q132 70 118 52Z" fill="${shade(it.color.hex, -28)}"/>
  <path d="M138 70L134 118M162 70L166 118" stroke="${it.patternColor.hex === it.color.hex ? shade(it.color.hex, 30) : it.patternColor.hex}" stroke-width="3" stroke-linecap="round"/>`;
};

const tshirt = (it: OutfitItem, id: string) => {
  const s = stroke(it);
  const body =
    "M72 10Q125 36 178 10L245 46L218 98L190 82L190 206L60 206L60 82L32 98L5 46Z";
  const trim =
    it.pattern === "ringer" ? it.patternColor.hex : shade(it.color.hex, -10);
  return `
  <path d="${body}" fill="${fillOf(id, it)}" stroke="${s}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="${body}" fill="url(#gloss)"/>
  <path d="M72 10Q125 46 178 10" fill="none" stroke="${trim}" stroke-width="${it.pattern === "ringer" ? 7 : 4}"/>
  ${it.pattern === "ringer" ? `<path d="M32 98L5 46M218 98L245 46" stroke="${trim}" stroke-width="7"/>` : ""}
  ${it.cut.toLowerCase().includes("pocket") ? `<rect x="140" y="70" width="30" height="34" fill="none" stroke="${s}" stroke-width="1.5"/>` : ""}`;
};

const jeans = (it: OutfitItem, id: string) => {
  const s = stroke(it);
  const wide = /baggy|wide|flare|boot|relaxed|carpenter/i.test(it.cut);
  const legs = wide
    ? "M20 24L200 24L218 312L124 312L110 124L96 312L2 312Z"
    : "M22 24L198 24L204 312L126 312L110 124L94 312L16 312Z";
  return `
  <path d="${legs}" fill="${fillOf(id, it)}" stroke="${s}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="${legs}" fill="url(#gloss)"/>
  <rect x="20" y="2" width="180" height="24" rx="2" fill="${shade(it.color.hex, -6)}" stroke="${s}" stroke-width="2"/>
  <circle cx="110" cy="14" r="4" fill="#c9a24a"/>
  <path d="M110 26V110M36 30Q40 64 74 66M184 30Q180 64 146 66" fill="none" stroke="#c9a24a" stroke-width="1.6" stroke-dasharray="4 3"/>
  ${it.cut.toLowerCase().includes("carpenter") ? `<rect x="160" y="140" width="14" height="70" fill="none" stroke="#c9a24a" stroke-width="1.5" stroke-dasharray="3 2"/>` : ""}`;
};

const jogger = (it: OutfitItem, id: string) => {
  const s = stroke(it);
  const legs = "M26 24L194 24L200 284L130 288L110 124L90 288L20 284Z";
  const cuff = shade(it.color.hex, -10);
  return `
  <path d="${legs}" fill="${fillOf(id, it)}" stroke="${s}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="${legs}" fill="url(#gloss)"/>
  <rect x="22" y="2" width="176" height="26" rx="6" fill="${cuff}" stroke="${s}" stroke-width="2"/>
  <path d="M100 28Q96 58 90 66M120 28Q124 58 130 66" stroke="${shade(it.color.hex, 30)}" stroke-width="2.5" fill="none"/>
  <rect x="20" y="282" width="72" height="26" rx="5" fill="${cuff}" stroke="${s}" stroke-width="2"/>
  <rect x="128" y="282" width="72" height="26" rx="5" fill="${cuff}" stroke="${s}" stroke-width="2"/>
  ${it.cut.toLowerCase().includes("cargo") ? `<rect x="150" y="150" width="40" height="46" rx="3" fill="none" stroke="${s}" stroke-width="2"/>` : ""}`;
};

const shoe = (it: OutfitItem, id: string) => {
  const s = stroke(it);
  const high = /high/i.test(it.cut);
  const loafer = /loafer|boat|derby/i.test(it.cut);
  const upper = high
    ? "M14 70Q10 10 52 6L84 6Q96 30 120 34Q168 40 190 58Q198 64 198 72L14 72Z"
    : "M12 70Q14 28 58 22L104 18Q150 24 178 48Q198 56 198 72L12 72Z";
  const soleColor = loafer ? shade(it.color.hex, -25) : "#f4f1ea";
  return `
  <path d="${upper}" fill="${fillOf(id, it)}" stroke="${s}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="${upper}" fill="url(#gloss)"/>
  <rect x="8" y="70" width="194" height="${loafer ? 9 : 16}" rx="6" fill="${soleColor}" stroke="${shade(soleColor, -20)}" stroke-width="1.5"/>
  ${loafer ? `<path d="M96 30Q120 40 150 40" stroke="${it.patternColor.hex === it.color.hex ? shade(it.color.hex, -22) : it.patternColor.hex}" stroke-width="4" fill="none"/>` : `<path d="M76 28L92 50M90 24L106 46M104 24L118 44" stroke="${shade(it.color.hex, luminance(it.color.hex) > 0.5 ? -40 : 40)}" stroke-width="3" stroke-linecap="round"/>`}`;
};

const beanie = (it: OutfitItem, id: string) => {
  const s = stroke(it);
  const pom = /pom/i.test(it.cut);
  const short = /short|watch/i.test(it.cut);
  const top = short ? 34 : 14;
  return `
  ${pom ? `<circle cx="75" cy="${top - 2}" r="16" fill="${it.patternColor.hex === it.color.hex ? shade(it.color.hex, 20) : it.patternColor.hex}" stroke="${s}" stroke-width="1.5"/>` : ""}
  <path d="M10 104Q10 ${top} 75 ${top}Q140 ${top} 140 104Z" fill="${fillOf(id, it)}" stroke="${s}" stroke-width="2.5"/>
  <path d="M10 104Q10 ${top} 75 ${top}Q140 ${top} 140 104Z" fill="url(#gloss)"/>
  <rect x="4" y="74" width="142" height="34" rx="8" fill="${shade(it.color.hex, -8)}" stroke="${s}" stroke-width="2"/>
  <path d="${Array.from({ length: 13 }, (_, i) => `M${14 + i * 10.2} 78V104`).join("")}" stroke="${shade(it.color.hex, -20)}" stroke-width="1.5"/>`;
};

const SHAPES: Record<
  Garment,
  { box: Box; draw: (it: OutfitItem, id: string) => string }
> = {
  hoodie: { box: { w: 300, h: 270 }, draw: hoodie },
  tshirt: { box: { w: 250, h: 210 }, draw: tshirt },
  jeans: { box: { w: 220, h: 314 }, draw: jeans },
  jogger: { box: { w: 220, h: 310 }, draw: jogger },
  schuhe: { box: { w: 210, h: 90 }, draw: shoe },
  muetze: { box: { w: 150, h: 110 }, draw: beanie },
};

const textColor = (bg: string) => (luminance(bg) > 0.4 ? "#1d1d1f" : "#fafafa");

const metalFor = (e: ExtraItem) =>
  ["Gold", "Silber"].includes(e.color.name) ? e.color.hex : "#c9c6bd";

/** One extra (jacket, bag, accessory) as SVG, from the shared shape parts. */
const extraSvg = (e: ExtraItem, parts: ShapePart[], lining: string) =>
  parts
    .map((p) => {
      const c = e.color.hex;
      const edge = shade(c, luminance(c) < 0.06 ? 30 : -30);
      switch (p.role) {
        case "body":
          return `<path d="${p.d}" fill="${c}" stroke="${edge}" stroke-width="2" stroke-linejoin="round"/><path d="${p.d}" fill="url(#gloss)"/>`;
        case "fur":
          return `<path d="${p.d}" fill="${shade(c, 12)}" stroke="${shade(c, -10)}" stroke-width="5" stroke-dasharray="2 3" stroke-linejoin="round"/>`;
        case "lining":
          return `<path d="${p.d}" fill="${lining}" stroke="${shade(lining, -25)}" stroke-width="1"/>`;
        case "detail":
          return `<path d="${p.d}" fill="${shade(c, -12)}" stroke="${edge}" stroke-width="1.5"/>`;
        case "metal":
          return `<path d="${p.d}" fill="${metalFor(e)}" stroke="${shade(metalFor(e), -30)}" stroke-width="1"/>`;
        default:
          return `<path d="${p.d}" fill="none" stroke="${edge}" stroke-width="${p.width ?? 1.5}" stroke-linecap="round"/>`;
      }
    })
    .join("");

const STRIP_H = 170;

export const renderOutfitSvg = (outfit: Outfit) => {
  const style = STYLE_DEFS[outfit.style];
  const bg =
    outfit.style === "streetwear"
      ? "#dcdcd8"
      : outfit.style === "retro"
        ? "#efe3cc"
        : "#ece8df";
  const title = outfit.fusionWith
    ? `${style.label} × ${STYLE_DEFS[outfit.fusionWith].label}`
    : style.label;
  const it = outfit.items;
  const defs = (Object.keys(SHAPES) as Garment[])
    .map((g) => patternDef(`p-${g}`, it[g], SHAPES[g].box, outfit.palette))
    .join("");

  const place = (g: Garment, x: number, y: number, scale = 1) =>
    `<g transform="translate(${x} ${y}) scale(${scale})" filter="url(#drop)">${SHAPES[g].draw(it[g], `p-${g}`)}</g>`;

  const label = (g: Garment, x: number, y: number) => {
    const i = it[g];
    const pat = i.pattern === "uni" ? "" : ` · ${PATTERN_LABEL[i.pattern]}`;
    return `<text x="${x}" y="${y}" font-size="12" fill="#3a3a3c"><tspan font-weight="700">${esc(GARMENT_LABEL[g])}</tspan> ${esc(i.cut)}</text><text x="${x}" y="${y + 15}" font-size="11" fill="#6b6b70">${esc(i.color.name)} ${i.color.hex}${esc(pat)}</text>`;
  };

  const swatches = outfit.palette
    .map(
      (c, i) =>
        `<g transform="translate(${400 + (i % 2) * 112} ${470 + Math.floor(i / 2) * 64})"><rect width="104" height="56" rx="10" fill="${c.hex}" stroke="#0002"/><text x="8" y="24" font-size="11" font-weight="700" fill="${textColor(c.hex)}">${esc(c.name)}</text><text x="8" y="42" font-size="10" fill="${textColor(c.hex)}" opacity=".8">${c.hex}</text></g>`
    )
    .join("");

  const otherBottom = outfit.bottom === "jeans" ? "jogger" : "jeans";

  // jacket open over the hoodie, bag and accessories in a strip below
  const extras = outfit.extras ?? [];
  const lining = outfit.palette[2]?.hex ?? "#888888";
  const jacket = extras.find((e) => e.category === "jacke");
  const jacketSvg = jacket
    ? `<g transform="translate(26 110)" filter="url(#drop)">${extraSvg(jacket, jacketParts(jacket), lining)}</g>`
    : "";
  const small = extras.filter((e) => e.category !== "jacke");
  const fullH = extras.length || outfit.form ? H + STRIP_H : H;
  const formLine = (["hoodie", "tshirt", outfit.bottom] as Garment[])
    .map((g) =>
      outfit.form?.[g]?.length
        ? `${GARMENT_LABEL[g]}: ${featureLabels(outfit.form[g]!).join(", ")}`
        : ""
    )
    .filter(Boolean)
    .join(" · ");
  const strip =
    fullH > H
      ? `<line x1="32" y1="${H + 4}" x2="${W - 32}" y2="${H + 4}" stroke="#0002"/>` +
        (jacket
          ? `<text x="32" y="${H + 26}" font-size="12" fill="#3a3a3c"><tspan font-weight="700">Jacke</tspan> ${esc(jacket.label)} in ${esc(jacket.color.name)}</text><text x="32" y="${H + 41}" font-size="11" fill="#6b6b70">${esc(featureLabels(jacket.features).join(", "))}</text>`
          : "") +
        small
          .map((e, k) => {
            const x = 32 + k * 150;
            const isBag = e.category === "tasche";
            const parts = isBag ? bagParts(e) : accessoryParts(e);
            const sc = isBag ? 0.62 : 0.66;
            return `<g transform="translate(${x} ${H + 56}) scale(${sc})" filter="url(#drop)">${extraSvg(e, parts, lining)}</g><text x="${x}" y="${H + 134}" font-size="11" fill="#3a3a3c"><tspan font-weight="700">${esc(isBag ? "Tasche" : "Accessoire")}</tspan> ${esc(e.label)}</text>`;
          })
          .join("") +
        (formLine
          ? `<text x="32" y="${H + 158}" font-size="11" fill="#6b6b70">Formen: ${esc(formLine)}</text>`
          : "")
      : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${fullH}" width="${W}" height="${fullH}" font-family="Helvetica, Arial, sans-serif">
<defs>
  <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
  <filter id="drop" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#000" flood-opacity=".18"/></filter>
  ${defs}
</defs>
<rect width="${W}" height="${fullH}" fill="${bg}"/>
<text x="32" y="44" font-size="24" font-weight="700" fill="#1d1d1f">${esc(title)}</text>
<text x="32" y="66" font-size="13" fill="#55555a">Palette „${esc(outfit.paletteName)}“ · ${esc(outfit.harmony)} · Seed ${outfit.seed}</text>
${place("muetze", 440, 84, 0.95)}
${place("hoodie", 26, 110)}
${jacketSvg}
${place("tshirt", 360, 220, 0.98)}
${place(outfit.bottom, 120, 410, 0.98)}
${place("schuhe", 392, 600, 1)}
${place("schuhe", 410, 656, 1)}
${swatches}
${label("muetze", 32, 760)}
${label("hoodie", 32, 796)}
${label("tshirt", 232, 760)}
${label(outfit.bottom, 232, 796)}
${label("schuhe", 432, 796)}
<text x="432" y="760" font-size="11" fill="#6b6b70">Alt.: ${esc(GARMENT_LABEL[otherBottom])} in ${esc(it[otherBottom].color.name)}</text>
${strip}
</svg>`;
};
