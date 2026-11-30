// Shapes for jackets, bags and accessories as SVG path strings, shared by
// the drawn (SVG) and the realistic (Canvas Path2D) renderer.
// Jackets use the hoodie's coordinate box (300 × 270) and lie open over it;
// bags use a 120 × 105 box, accessories a 100 × 75 box.

import type { ExtraItem } from "./extras";

export type ShapePart = {
  d: string;
  role: "body" | "lining" | "detail" | "metal" | "stroke" | "fur";
  width?: number; // stroke width for "stroke"
};

const has = (e: ExtraItem, ...ids: string[]) =>
  ids.some((id) => e.features.includes(id));
const mirror = (pts: [number, number][]) =>
  pts.map(([x, y]) => [300 - x, y] as [number, number]);
const poly = (pts: [number, number][]) =>
  "M" + pts.map(([x, y]) => `${x} ${y}`).join("L") + "Z";

/** Hem line of the jacket in hoodie coordinates. */
export const jacketHem = (e: ExtraItem) =>
  has(e, "cropped")
    ? 236
    : has(e, "longline") || ["trench", "mantel"].includes(e.id)
      ? 300
      : 278;

export const jacketParts = (e: ExtraItem): ShapePart[] => {
  const L = jacketHem(e);
  const left: [number, number][] = [
    [92, 46],
    [140, 46],
    [128, 92],
    [132, L],
    [56, L],
    [56, 136],
    [36, 252],
    [-6, 240],
    [26, 82],
  ];
  const parts: ShapePart[] = [];
  const fur =
    has(e, "fellkragen", "kunstfell", "fell_detail") ||
    e.id === "kunstfelljacke";

  if (has(e, "kapuze"))
    parts.push({
      d: "M98 52Q98 4 150 4Q202 4 202 52Q150 40 98 52Z",
      role: "body",
    });
  // reversible: a strip of the other side shows along the front edges
  if (has(e, "wendbar")) {
    parts.push({
      d: poly([
        [140, 46],
        [148, 46],
        [136, 92],
        [140, L],
        [132, L],
        [128, 92],
      ]),
      role: "lining",
    });
    parts.push({
      d: poly(
        mirror([
          [140, 46],
          [148, 46],
          [136, 92],
          [140, L],
          [132, L],
          [128, 92],
        ])
      ),
      role: "lining",
    });
  }
  parts.push({
    d: poly(left),
    role: e.id === "kunstfelljacke" ? "fur" : "body",
  });
  parts.push({
    d: poly(mirror(left)),
    role: e.id === "kunstfelljacke" ? "fur" : "body",
  });

  // collar
  if (has(e, "reverskragen")) {
    parts.push({
      d: poly([
        [140, 46],
        [128, 92],
        [104, 62],
        [96, 48],
      ]),
      role: "detail",
    });
    parts.push({
      d: poly(
        mirror([
          [140, 46],
          [128, 92],
          [104, 62],
          [96, 48],
        ])
      ),
      role: "detail",
    });
  } else if (has(e, "hemdkragen", "polokragen")) {
    parts.push({
      d: poly([
        [142, 46],
        [104, 42],
        [116, 76],
      ]),
      role: "detail",
    });
    parts.push({
      d: poly(
        mirror([
          [142, 46],
          [104, 42],
          [116, 76],
        ])
      ),
      role: "detail",
    });
  } else if (has(e, "stehkragen", "rollkragen_f", "college_kragen")) {
    parts.push({
      d: "M98 36Q150 26 202 36L202 58Q150 48 98 58Z",
      role: has(e, "college_kragen") ? "lining" : "detail",
    });
    if (has(e, "college_kragen"))
      parts.push({ d: "M98 47Q150 37 202 47", role: "stroke", width: 2.5 });
  }
  if (fur && !has(e, "reverskragen"))
    parts.push({ d: "M86 52Q150 18 214 52L208 80Q150 54 92 80Z", role: "fur" });

  // closure along the open front edges
  if (has(e, "zip")) {
    parts.push({
      d: `M128 92L132 ${L}M172 92L168 ${L}`,
      role: "stroke",
      width: 2.2,
    });
    parts.push({ d: `M128 92L132 ${L}`, role: "metal" });
  }
  const along = (n: number) =>
    Array.from(
      { length: n },
      (_, k) => 108 + ((L - 128) * k) / Math.max(1, n - 1)
    );
  if (has(e, "knoepfe"))
    for (const y of along(4))
      parts.push({ d: circle(124, y, 4), role: "metal" });
  if (has(e, "druckknoepfe"))
    for (const y of along(5))
      parts.push({ d: circle(125, y, 3), role: "metal" });
  if (has(e, "knebel"))
    for (const y of along(3))
      parts.push({
        d: `M110 ${y - 3}h22a3 3 0 0 1 0 6h-22a3 3 0 0 1 0-6z`,
        role: "detail",
      });
  if (has(e, "kordelzug"))
    parts.push({
      d: `M110 ${L - 2}l-4 18M190 ${L - 2}l4 18`,
      role: "stroke",
      width: 2,
    });

  // pockets
  if (has(e, "brusttasche"))
    parts.push({ d: rect(70, 112, 30, 32), role: "stroke", width: 1.5 });
  if (has(e, "pattentaschen"))
    for (const x of [62, 194])
      parts.push({ d: rect(x, L - 70, 44, 11), role: "detail" });
  if (has(e, "cargotaschen", "aufgesetzt"))
    for (const x of [62, 194])
      parts.push({ d: rect(x, L - 76, 44, 48), role: "stroke", width: 1.5 });

  // construction and details
  if (has(e, "gesteppt") || ["steppjacke", "puffer"].includes(e.id)) {
    const step = e.id === "puffer" ? 22 : 14;
    let d = "";
    for (let y = 100; y < L; y += step)
      d += `M58 ${y}L126 ${y + (e.id === "puffer" ? 0 : 10)}M174 ${y + (e.id === "puffer" ? 0 : 10)}L242 ${y}`;
    parts.push({ d, role: "stroke", width: 1 });
  }
  if (has(e, "seitenstreifen_f") || e.id === "trackjacke")
    parts.push({
      d: "M22 84L-10 238L0 241L32 87ZM278 84L310 238L300 241L268 87Z",
      role: "lining",
    });
  if (has(e, "raglan"))
    parts.push({
      d: "M104 48L56 136M196 48L244 136",
      role: "stroke",
      width: 1.5,
    });
  if (has(e, "passe"))
    parts.push({
      d: "M30 92L128 92M172 92L270 92",
      role: "stroke",
      width: 1.5,
    });
  if (has(e, "patch", "stickerei"))
    parts.push({ d: circle(86, 140, 11), role: "lining" });
  if (has(e, "kontrast"))
    parts.push({
      d: `M140 46L128 92L132 ${L}M160 46L172 92L168 ${L}`,
      role: "stroke",
      width: 4,
    });
  if (has(e, "rippbuendchen") || ["bomber", "varsity"].includes(e.id))
    parts.push({
      d: `M56 ${L - 12}L132 ${L - 12}L132 ${L}L56 ${L}ZM168 ${L - 12}L244 ${L - 12}L244 ${L}L168 ${L}Z`,
      role: "detail",
    });
  if (has(e, "distressed"))
    parts.push({
      d: "M70 160l14 6M92 210l10-4M210 180l12 5",
      role: "stroke",
      width: 1.2,
    });
  return parts;
};

function circle(cx: number, cy: number, r: number) {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}
function rect(x: number, y: number, w: number, h: number) {
  return `M${x} ${y}h${w}v${h}h${-w}Z`;
}

export const bagParts = (e: ExtraItem): ShapePart[] => {
  switch (e.id) {
    case "tote":
      return [
        { d: "M38 42Q38 6 60 6Q82 6 82 42", role: "stroke", width: 5 },
        { d: "M18 40L102 40L110 102L10 102Z", role: "body" },
      ];
    case "crossbody":
      return [
        { d: "M30 52Q8 -2 60 -6Q112 -2 90 52", role: "stroke", width: 4 },
        {
          d: "M22 58q0-12 12-12h52q12 0 12 12v32q0 12-12 12h-52q-12 0-12-12z",
          role: "body",
        },
        { d: "M30 62L90 62", role: "metal" },
      ];
    case "guerteltasche":
      return [
        { d: "M0 62L120 62", role: "stroke", width: 5 },
        {
          d: "M14 64Q14 40 60 40Q106 40 106 64Q106 92 60 92Q14 92 14 64Z",
          role: "body",
        },
        { d: "M26 58Q60 50 94 58", role: "metal" },
      ];
    case "rucksack":
      return [
        { d: "M48 14Q48 2 60 2Q72 2 72 14", role: "stroke", width: 4 },
        { d: "M24 30Q24 12 60 12Q96 12 96 30L100 104L20 104Z", role: "body" },
        { d: "M24 30Q60 56 96 30L96 40Q60 66 24 40Z", role: "detail" },
        { d: rect(40, 70, 40, 24), role: "stroke", width: 1.5 },
      ];
    case "weekender":
      return [
        { d: "M40 40Q40 12 60 12Q80 12 80 40", role: "stroke", width: 5 },
        { d: "M6 52q0-14 16-14h76q16 0 16 14v44h-108z", role: "body" },
        { d: "M10 52L110 52", role: "metal" },
      ];
    default: // aktentasche / messenger
      return [
        { d: "M46 40L46 28L74 28L74 40", role: "stroke", width: 4 },
        { d: rect(12, 40, 96, 60), role: "body" },
        { d: rect(12, 40, 96, 24), role: "detail" },
        { d: rect(56, 60, 8, 6), role: "metal" },
      ];
  }
};

export const accessoryParts = (e: ExtraItem): ShapePart[] => {
  switch (e.id) {
    case "guertel":
      return [
        { d: rect(0, 30, 100, 14), role: "body" },
        { d: rect(8, 26, 18, 22), role: "stroke", width: 3 },
        { d: "M17 30L17 44", role: "stroke", width: 2 },
      ];
    case "kette":
      return Array.from({ length: 15 }, (_, k) => {
        const t = k / 14;
        return {
          d: circle(10 + 80 * t, 14 + 44 * Math.sin(Math.PI * t), 3.2),
          role: "metal" as const,
        };
      });
    case "ring":
      return [
        { d: circle(50, 40, 16), role: "stroke", width: 6 },
        { d: circle(50, 22, 6), role: "metal" },
      ];
    case "uhr":
      return [
        { d: rect(40, 0, 20, 75), role: "body" },
        { d: circle(50, 38, 17), role: "metal" },
        { d: circle(50, 38, 12), role: "detail" },
      ];
    case "sonnenbrille":
      return [
        {
          d: "M12 30q0-10 12-10h16q10 0 10 12q0 16-18 16q-20 0-20-18zM88 30q0-10-12-10h-16q-10 0-10 12q0 16 18 16q20 0 20-18z",
          role: "body",
        },
        {
          d: "M44 28Q50 22 56 28M12 26L0 22M88 26L100 22",
          role: "stroke",
          width: 2.5,
        },
      ];
    case "schal":
      return [
        { d: "M0 20Q25 8 50 20T100 20L100 44Q75 56 50 44T0 44Z", role: "body" },
        {
          d: "M4 44l-2 12M12 46l-1 12M20 48l0 12M84 46l1 12M92 45l2 12",
          role: "stroke",
          width: 1.5,
        },
      ];
    case "krawatte":
      return [
        {
          d: "M45 2L55 2L58 12L54 16L62 60L50 74L38 60L46 16L42 12Z",
          role: "body",
        },
      ];
    case "handschuhe":
      return [
        {
          d: "M30 74L30 34Q30 26 36 26L36 8q0-6 5-6t5 6L46 22L46 4q0-5 5-5t5 5L56 22L56 6q0-5 5-5t5 5L66 24L66 12q0-5 5-5t5 5L76 46Q76 60 66 66L66 74Z",
          role: "body",
        },
      ];
    case "socken":
      return [
        {
          d: "M40 0L58 0L58 40Q58 52 70 54L80 56Q92 58 92 66Q92 74 80 74L50 74Q40 74 40 62Z",
          role: "body",
        },
      ];
    default: // armband
      return Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return {
          d: circle(50 + 26 * Math.cos(a), 38 + 16 * Math.sin(a), 4.5),
          role: "metal" as const,
        };
      });
  }
};
