// Parametric sewing patterns for T-shirt, hoodie, joggers, jeans and beanie.
// Simplified drafting (flat pattern basics), meant as a solid first draft:
// seams that are sewn together are constructed to the same length, and
// every piece carries seam allowance, grainline, fold marks and cut count.

import {
  along,
  chain,
  offsetPolygon,
  cubic,
  dist,
  length,
  line,
  pt,
  type Pt,
} from "./geometry";
import type { Measurements } from "./sizes";

export type PatternGarment =
  | "tshirt"
  | "hoodie"
  | "jogger"
  | "jeans"
  | "muetze";
export type Fit =
  | "slim"
  | "regular"
  | "boxy"
  | "oversized"
  | "straight"
  | "tapered"
  | "relaxed"
  | "wide"
  | "flared";
export type BodyLength = "cropped" | "regular" | "longline";

export type PatternOptions = {
  garment: PatternGarment;
  fit: Fit;
  length?: BodyLength;
  zip?: "none" | "full" | "half"; // hoodie
  sleeve?: "short" | "long"; // tshirt
  pocket?: boolean; // tshirt chest pocket, jogger cargo pocket
  cuffs?: boolean; // jogger: rib cuffs (false = straight hem)
  short?: boolean; // beanie: short watch cap
  seamAllowance?: number; // default 1 cm
};

export type Edge = { pts: Pt[]; sa: number; fold?: boolean; name?: string };

export type Piece = {
  id: string;
  name: string;
  cut: string; // e.g. "2× gegengleich", "1× im Stoffbruch"
  fabric?: string; // e.g. "Bündchenware"
  edges: Edge[];
  grain: [Pt, Pt];
  notches?: Pt[];
  note?: string;
};

export type Pattern = {
  garment: PatternGarment;
  title: string;
  options: Required<Pick<PatternOptions, "fit">> & PatternOptions;
  pieces: Piece[];
  fabric: string;
  notes: string[];
  seams: { name: string; a: number; b: number; tolerance: number }[]; // lengths that must match
};

export const GARMENT_PATTERN_LABEL: Record<PatternGarment, string> = {
  tshirt: "T-Shirt",
  hoodie: "Hoodie",
  jogger: "Jogger",
  jeans: "Jeans",
  muetze: "Mütze",
};

export const FITS_FOR: Record<PatternGarment, Fit[]> = {
  tshirt: ["slim", "regular", "boxy", "oversized"],
  hoodie: ["slim", "regular", "boxy", "oversized"],
  jogger: ["slim", "regular", "relaxed", "straight"],
  jeans: ["slim", "straight", "tapered", "relaxed", "flared", "wide"],
  muetze: ["regular"],
};

export const FIT_LABEL: Record<Fit, string> = {
  slim: "Slim",
  regular: "Regular",
  boxy: "Boxy",
  oversized: "Oversized",
  straight: "Straight",
  tapered: "Tapered",
  relaxed: "Relaxed",
  wide: "Wide Leg",
  flared: "Flared",
};

// --- tops -------------------------------------------------------------------------

const TOP_EASE: Record<string, { chest: number; drop: number }> = {
  slim: { chest: 8, drop: 0 },
  regular: { chest: 14, drop: 1.5 },
  boxy: { chest: 24, drop: 5 },
  oversized: { chest: 32, drop: 8 },
};

type Bodice = {
  front: Pt[]; // closed outline points, see edges
  frontEdges: Edge[];
  backEdges: Edge[];
  armFront: Pt[];
  armBack: Pt[];
  neckFront: Pt[];
  neckBack: Pt[];
  W: number;
  L: number;
  ad: number;
  drop: number;
};

/**
 * Half front and half back of a top, both cut on the fold at the centre.
 * Origin: high shoulder point level (y=0), centre line at x=0.
 */
const draftBodice = (
  m: Measurements,
  fit: string,
  len: BodyLength,
  base: "tshirt" | "hoodie",
  sa: number,
  hemSa: number
): Bodice => {
  const e = TOP_EASE[fit] ?? TOP_EASE.regular;
  const W = (m.chest + e.chest) / 4;
  const drop = e.drop;
  const nw = m.neck / 6 + (base === "hoodie" ? 1.5 : 0.8);
  const fnd = m.neck / 6 + (base === "hoodie" ? 2.5 : 2);
  const bnd = 2;
  const hs = m.shoulder / 2 + drop;
  const sd = Math.max(1.5, 4 - drop * 0.3);
  const ad = m.chest / 8 + 10 + drop * 0.8;
  const baseLen = base === "hoodie" ? m.backLength + 22 - 7 : m.backLength + 26;
  const L = baseLen + (len === "cropped" ? -10 : len === "longline" ? 8 : 0);

  const HPS = pt(nw, 0);
  const SP = pt(hs, sd);
  const UA = pt(W, ad);
  const arm = (scoop: number) =>
    cubic(
      SP,
      pt(SP.x - 0.6 + drop * 0.1, SP.y + (ad - SP.y) * 0.45),
      pt(SP.x + (W - SP.x) * scoop, ad),
      UA
    );
  const armFront = arm(0.3);
  const armBack = arm(0.45);
  const neck = (depth: number) =>
    cubic(pt(0, depth), pt(nw * 0.55, depth), pt(nw, depth * 0.55), HPS);
  const neckFront = neck(fnd);
  const neckBack = neck(bnd);

  const edges = (neckPts: Pt[], armPts: Pt[]): Edge[] => {
    const cnY = neckPts[0].y;
    return [
      { pts: neckPts, sa: base === "hoodie" ? sa : 0.75, name: "Ausschnitt" },
      { pts: line(HPS, SP), sa, name: "Schulter" },
      { pts: armPts, sa, name: "Armloch" },
      { pts: line(UA, pt(W, L)), sa, name: "Seitennaht" },
      { pts: line(pt(W, L), pt(0, L)), sa: hemSa, name: "Saum" },
      {
        pts: line(pt(0, L), pt(0, cnY)),
        sa: 0,
        fold: true,
        name: "Stoffbruch",
      },
    ];
  };
  return {
    front: [],
    frontEdges: edges(neckFront, armFront),
    backEdges: edges(neckBack, armBack),
    armFront,
    armBack,
    neckFront,
    neckBack,
    W,
    L,
    ad,
    drop,
  };
};

/** Sleeve whose cap seam fits the armhole (front + back + ease). */
const draftSleeve = (
  m: Measurements,
  armholeLen: number,
  drop: number,
  ad: number,
  longSleeve: boolean,
  cuff: boolean,
  sa: number,
  hemSa: number
) => {
  const ch = Math.max(4, ad * 0.55 - drop * 1.4);
  const capEase = 0.6;
  const target = armholeLen + capEase;
  const capFor = (b: number) => {
    const left = cubic(
      pt(-b, ch),
      pt(-b * 0.55, ch),
      pt(-b * 0.35, 0),
      pt(0, 0)
    );
    const right = cubic(pt(0, 0), pt(b * 0.35, 0), pt(b * 0.55, ch), pt(b, ch));
    return chain(left, right);
  };
  let lo = 4;
  let hi = 45;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (length(capFor(mid)) < target) lo = mid;
    else hi = mid;
  }
  const b = (lo + hi) / 2;
  const cap = capFor(b);
  const cuffH = cuff ? 7 : 0;
  const SL = longSleeve ? m.arm - drop - cuffH + 2 : 22 - drop * 0.6;
  const hw = longSleeve ? Math.min(b - 1, (m.wrist + 10) / 2) : b * 0.88;
  const y = ch + SL;
  const edges: Edge[] = [
    { pts: cap, sa, name: "Armkugel" },
    { pts: line(pt(b, ch), pt(hw, y)), sa, name: "Ärmelnaht" },
    {
      pts: line(pt(hw, y), pt(-hw, y)),
      sa: cuff ? sa : hemSa,
      name: cuff ? "Bündchenansatz" : "Saum",
    },
    { pts: line(pt(-hw, y), pt(-b, ch)), sa, name: "Ärmelnaht" },
  ];
  return { edges, capLen: length(cap), b, hw, y, ch };
};

const rect = (
  w: number,
  h: number,
  sa: number,
  foldBottom: boolean,
  name: string
): Edge[] => [
  { pts: line(pt(0, 0), pt(w, 0)), sa, name },
  { pts: line(pt(w, 0), pt(w, h)), sa, name: "Kante" },
  {
    pts: line(pt(w, h), pt(0, h)),
    sa: foldBottom ? 0 : sa,
    fold: foldBottom,
    name: foldBottom ? "Stoffbruch" : name,
  },
  { pts: line(pt(0, h), pt(0, 0)), sa, name: "Kante" },
];

const tshirt = (m: Measurements, o: PatternOptions, sa: number): Pattern => {
  const fit = o.fit;
  const len = o.length ?? "regular";
  const longSleeve = o.sleeve === "long";
  const body = draftBodice(m, fit, len, "tshirt", sa, 2.5);
  const armhole = length(body.armFront) + length(body.armBack);
  const sl = draftSleeve(
    m,
    armhole,
    body.drop,
    body.ad,
    longSleeve,
    false,
    sa,
    2.5
  );
  const neckLen = 2 * (length(body.neckFront) + length(body.neckBack));
  const bandLen = neckLen * 0.85;
  const pieces: Piece[] = [
    {
      id: "vorne",
      name: "Vorderteil",
      cut: "1× im Stoffbruch",
      edges: body.frontEdges,
      grain: [pt(body.W * 0.5, 12), pt(body.W * 0.5, body.L - 8)],
    },
    {
      id: "hinten",
      name: "Rückenteil",
      cut: "1× im Stoffbruch",
      edges: body.backEdges,
      grain: [pt(body.W * 0.5, 12), pt(body.W * 0.5, body.L - 8)],
    },
    {
      id: "aermel",
      name: "Ärmel",
      cut: "2× gegengleich",
      edges: sl.edges,
      grain: [pt(0, sl.ch + 2), pt(0, sl.y - 3)],
      notches: [pt(0, 0)],
    },
    {
      id: "halsblende",
      name: "Halsblende",
      cut: "1× im Stoffbruch (längs)",
      fabric: "Bündchenware oder Shirtstoff",
      edges: rect(bandLen, 2.5, 0.75, true, "Ansatz"),
      grain: [pt(bandLen * 0.2, 1.2), pt(bandLen * 0.8, 1.2)],
      note: "Rundum 15 % kürzer als der Ausschnitt, beim Annähen dehnen",
    },
  ];
  if (o.pocket)
    pieces.push({
      id: "tasche",
      name: "Brusttasche",
      cut: "1×",
      edges: rect(11, 13, 1, false, "Kante"),
      grain: [pt(5.5, 2), pt(5.5, 11)],
      note: "Oberkante 2,5 cm umschlagen",
    });
  return {
    garment: "tshirt",
    title: `T-Shirt ${FIT_LABEL[fit]}${len !== "regular" ? " " + len : ""}${longSleeve ? ", Langarm" : ""}`,
    options: { ...o, fit },
    pieces,
    fabric: "Single Jersey oder Heavy Jersey (Baumwolle, 160–240 g/m²)",
    notes: [
      "Halsblende längs falten, in Vierteln an den Ausschnitt stecken, gedehnt annähen.",
      fit === "boxy" || fit === "oversized"
        ? "Überschnittene Schulter: Ärmel sitzt tiefer, die Schulternaht liegt auf dem Oberarm."
        : "Ärmel zuerst flach einsetzen, dann Seiten- und Ärmelnaht in einem Zug schließen.",
    ],
    seams: [
      {
        name: "Armkugel ↔ Armloch (+0,6 cm Einhalteweite)",
        a: sl.capLen,
        b: armhole + 0.6,
        tolerance: 0.3,
      },
    ],
  };
};

const hoodie = (m: Measurements, o: PatternOptions, sa: number): Pattern => {
  const fit = o.fit;
  const len = o.length ?? "regular";
  const zip = o.zip ?? "none";
  const body = draftBodice(m, fit, len, "hoodie", sa, sa);
  const armhole = length(body.armFront) + length(body.armBack);
  const sl = draftSleeve(m, armhole, body.drop, body.ad, true, true, sa, sa);
  const neckHalf = length(body.neckFront) + length(body.neckBack);

  // hood: neck edge as long as half the neckline, front edge folded as tunnel
  const Hh = m.head * 0.6;
  const Hw = m.head * 0.43;
  const theta = (8 * Math.PI) / 180;
  const A = pt(0, Hh);
  const B = pt(neckHalf * Math.cos(theta), Hh - neckHalf * Math.sin(theta));
  const C = pt(Hw, Hh * 0.42);
  const D = pt(Hw * 0.42, 0);
  const hoodEdges: Edge[] = [
    { pts: line(A, B), sa, name: "Halsansatz" },
    {
      pts: chain(
        cubic(B, pt(B.x + 3, B.y - 5), pt(Hw + 1, Hh * 0.62), C),
        cubic(C, pt(Hw - 1, Hh * 0.12), pt(Hw * 0.75, 0), D)
      ),
      sa,
      name: "Mittelnaht",
    },
    {
      pts: chain(
        cubic(D, pt(Hw * 0.15, 0), pt(0, 2), pt(0, 6)),
        line(pt(0, 6), A)
      ),
      sa: 3,
      name: "Vorderkante (Tunnel)",
    },
  ];

  // front: on the fold, or two halves with a zip
  let frontEdges = body.frontEdges;
  let frontCut = "1× im Stoffbruch";
  if (zip === "full") {
    frontEdges = body.frontEdges.map((e) =>
      e.fold ? { ...e, fold: false, sa: 1.5, name: "Reißverschluss" } : e
    );
    frontCut = "2× gegengleich";
  }

  const pocketW = body.W * 0.75;
  const pocketH = 22;
  const pocket: Edge[] = [
    { pts: line(pt(0, 0), pt(pocketW - 8, 0)), sa, name: "Oberkante" },
    { pts: line(pt(pocketW - 8, 0), pt(pocketW, 10)), sa: 2, name: "Eingriff" },
    { pts: line(pt(pocketW, 10), pt(pocketW, pocketH)), sa, name: "Seite" },
    { pts: line(pt(pocketW, pocketH), pt(0, pocketH)), sa, name: "Unterkante" },
    {
      pts: line(pt(0, pocketH), pt(0, 0)),
      sa: 0,
      fold: true,
      name: "Stoffbruch",
    },
  ];
  const hemLen = body.W * 4 * 0.82;
  const cuffLen = m.wrist + 3;
  const pieces: Piece[] = [
    {
      id: "vorne",
      name: "Vorderteil",
      cut: frontCut,
      edges: frontEdges,
      grain: [pt(body.W * 0.5, 12), pt(body.W * 0.5, body.L - 6)],
    },
    {
      id: "hinten",
      name: "Rückenteil",
      cut: "1× im Stoffbruch",
      edges: body.backEdges,
      grain: [pt(body.W * 0.5, 12), pt(body.W * 0.5, body.L - 6)],
    },
    {
      id: "aermel",
      name: "Ärmel",
      cut: "2× gegengleich",
      edges: sl.edges,
      grain: [pt(0, sl.ch + 2), pt(0, sl.y - 3)],
      notches: [pt(0, 0)],
    },
    {
      id: "kapuze",
      name: "Kapuze",
      cut: "2× gegengleich (+2× Futter, optional)",
      edges: hoodEdges,
      grain: [pt(Hw * 0.45, 6), pt(Hw * 0.45, Hh - 4)],
    },
    {
      id: "bund",
      name: "Saumbündchen",
      cut:
        zip === "full"
          ? "2× im Stoffbruch (längs)"
          : "1× im Stoffbruch (längs)",
      fabric: "Bündchenware",
      edges: rect(zip === "full" ? hemLen / 2 : hemLen, 7, sa, true, "Ansatz"),
      grain: [pt(4, 3.5), pt(14, 3.5)],
      note: "Ca. 18 % kürzer als die Saumweite, beim Annähen dehnen",
    },
    {
      id: "manschette",
      name: "Ärmelbündchen",
      cut: "2× im Stoffbruch (längs)",
      fabric: "Bündchenware",
      edges: rect(cuffLen, 7, sa, true, "Ansatz"),
      grain: [pt(3, 3.5), pt(cuffLen - 3, 3.5)],
    },
  ];
  if (zip !== "full")
    pieces.splice(4, 0, {
      id: "tasche",
      name: "Kängurutasche",
      cut: "1× im Stoffbruch",
      edges: pocket,
      grain: [pt(pocketW * 0.4, 3), pt(pocketW * 0.4, pocketH - 3)],
      note: "Eingriffe 1 cm doppelt umbügeln und absteppen",
    });
  const notes = [
    "Kapuzenteile an der Mittelnaht verbinden, Vorderkante 3 cm als Tunnel für die Kordel umnähen (vorher Ösen setzen).",
    "Kapuzenansatz trifft vorne die Mitte, hinten die hintere Mitte.",
  ];
  if (zip === "full")
    notes.unshift(
      `Teilbarer Reißverschluss, Länge ca. ${Math.round(body.L - (m.neck / 6 + 2.5))} cm (Ausschnitt bis Saumbündchen-Unterkante, ggf. auf nächste Handelslänge runden).`
    );
  if (zip === "half")
    notes.unshift(
      "Half-Zip: Vorderteil im Bruch zuschneiden, in der vorderen Mitte 20 cm einschneiden und einen 20-cm-Reißverschluss mit Beleg einsetzen."
    );
  return {
    garment: "hoodie",
    title: `Hoodie ${FIT_LABEL[fit]}${len !== "regular" ? " " + len : ""}${zip === "full" ? ", Zip" : zip === "half" ? ", Half-Zip" : ""}`,
    options: { ...o, fit },
    pieces,
    fabric: "Sweat/French Terry oder Fleece (280–400 g/m²), Bündchenware",
    notes,
    seams: [
      {
        name: "Armkugel ↔ Armloch (+0,6 cm Einhalteweite)",
        a: sl.capLen,
        b: armhole + 0.6,
        tolerance: 0.3,
      },
      {
        name: "Kapuzenansatz ↔ halber Halsausschnitt",
        a: dist(A, B),
        b: neckHalf,
        tolerance: 0.05,
      },
    ],
  };
};

// --- bottoms ----------------------------------------------------------------------------

const LEG: Record<
  string,
  { hipEase: number; kneeEase: number; hem: number; rise: number }
> = {
  slim: { hipEase: 4, kneeEase: 4, hem: 34, rise: -2 },
  straight: { hipEase: 6, kneeEase: 10, hem: 40, rise: -2 },
  tapered: { hipEase: 8, kneeEase: 8, hem: 34, rise: -1 },
  relaxed: { hipEase: 10, kneeEase: 14, hem: 44, rise: 0 },
  flared: { hipEase: 5, kneeEase: 3, hem: 52, rise: -2 },
  wide: { hipEase: 12, kneeEase: 22, hem: 56, rise: 1 },
  regular: { hipEase: 10, kneeEase: 12, hem: 36, rise: 1 },
};

type Leg = {
  edges: Edge[];
  inseam: Pt[];
  outseam: Pt[];
  waist: Pt[];
  hemY: number;
  crease: number;
  crotch: Pt[];
};

/**
 * One trouser leg piece. Side seam on the left (x≈0), centre on the right.
 * Back legs get a longer seat and a raised, slanted centre back.
 */
const draftLeg = (
  m: Measurements,
  fitKey: string,
  side: "front" | "back",
  opts: {
    waistInset: number;
    cbRaise: number;
    inseamLen?: number;
    hemTotal?: number;
    sa: number;
    hemSa: number;
    waistSa: number;
  }
): Leg => {
  const f = LEG[fitKey] ?? LEG.regular;
  const H = m.hip + f.hipEase;
  const R = m.rise + 1.5 + f.rise;
  const q = side === "front" ? H / 4 - 1 : H / 4 + 1;
  const ext = side === "front" ? H / 16 : H / 8 - 1;
  const drop = side === "front" ? 0 : 1;
  const crease = (q + ext) / 2 + (side === "front" ? 0 : -1);
  const kneeHalf =
    ((m.knee + f.kneeEase) / 2 + (side === "front" ? -1 : 1)) / 2;
  const hemTotal = opts.hemTotal ?? f.hem;
  const hemHalf = (hemTotal / 2 + (side === "front" ? -1 : 1)) / 2;
  const crotchPt = pt(q + ext, R + drop);
  const centreTop = pt(q - (side === "back" ? 2.5 : 0), -opts.cbRaise);
  const sideTop = pt(opts.waistInset, 0);
  const hipY = R * 0.65;

  const crotch = cubic(
    pt(q - (side === "back" ? 0.8 : 0), R * 0.55),
    pt(q, R * 0.85),
    pt(q + ext * 0.25, R + drop),
    crotchPt
  );
  const centre = chain(
    line(centreTop, pt(q - (side === "back" ? 0.8 : 0), R * 0.55)),
    crotch
  );

  // hem y: chosen so that front and back inseams have the same length
  const kneeY = (hemY: number) => R + (hemY - R) * 0.48;
  const inseamFor = (hemY: number) =>
    chain(
      cubic(
        crotchPt,
        pt(crotchPt.x - 1.5, R + 6),
        pt(crease + kneeHalf, kneeY(hemY) - 12),
        pt(crease + kneeHalf, kneeY(hemY))
      ),
      line(pt(crease + kneeHalf, kneeY(hemY)), pt(crease + hemHalf, hemY))
    );
  let hemY = R + m.inseam - (side === "front" ? 0 : 0) - 3;
  if (opts.inseamLen !== undefined) {
    let lo = R;
    let hi = R + m.inseam + 20;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (length(inseamFor(mid)) < opts.inseamLen) lo = mid;
      else hi = mid;
    }
    hemY = (lo + hi) / 2;
  }
  const inseam = inseamFor(hemY);
  const outseam = chain(
    line(pt(crease - hemHalf, hemY), pt(crease - kneeHalf, kneeY(hemY))),
    cubic(
      pt(crease - kneeHalf, kneeY(hemY)),
      pt(crease - kneeHalf, kneeY(hemY) - 14),
      pt(-0.6, hipY + 8),
      pt(-0.6, hipY)
    ),
    cubic(pt(-0.6, hipY), pt(-0.6, hipY * 0.5), pt(sideTop.x * 0.6, 3), sideTop)
  );
  const waist = line(centreTop, sideTop);
  const edges: Edge[] = [
    { pts: waist.slice().reverse(), sa: opts.waistSa, name: "Bundansatz" },
    {
      pts: centre,
      sa: opts.sa,
      name: side === "front" ? "Vordere Mitte" : "Hintere Mitte",
    },
    { pts: inseam, sa: opts.sa, name: "Innenbeinnaht" },
    {
      pts: line(pt(crease + hemHalf, hemY), pt(crease - hemHalf, hemY)),
      sa: opts.hemSa,
      name: "Saum",
    },
    { pts: outseam, sa: opts.sa, name: "Seitennaht" },
  ];
  // the outline must run continuously: waist (side->centre) then centre, inseam, hem, outseam back to side
  edges[0].pts = line(sideTop, centreTop);
  return { edges, inseam, outseam, waist, hemY, crease, crotch: centre };
};

const jogger = (m: Measurements, o: PatternOptions, sa: number): Pattern => {
  const fit = o.fit;
  const cuffs = o.cuffs ?? true;
  const ankleCuff = m.ankle + 2;
  const hemTotal = cuffs ? ankleCuff + 10 : undefined;
  const common = { sa, hemSa: cuffs ? sa : 3, waistSa: sa, hemTotal };
  const front = draftLeg(m, fit, "front", {
    ...common,
    waistInset: 0,
    cbRaise: 0,
  });
  const back = draftLeg(m, fit, "back", {
    ...common,
    waistInset: 0,
    cbRaise: 3,
    inseamLen: length(front.inseam),
  });
  const waistLen = 2 * (length(front.waist) + length(back.waist));
  const f = LEG[fit] ?? LEG.regular;
  const pieces: Piece[] = [
    {
      id: "vorne",
      name: "Vorderhose",
      cut: "2× gegengleich",
      edges: front.edges,
      grain: [pt(front.crease, 12), pt(front.crease, front.hemY - 8)],
    },
    {
      id: "hinten",
      name: "Hinterhose",
      cut: "2× gegengleich",
      edges: back.edges,
      grain: [pt(back.crease, 12), pt(back.crease, back.hemY - 8)],
    },
    {
      id: "bund",
      name: "Tunnelbund",
      cut: "1× im Stoffbruch (längs)",
      edges: rect(waistLen, 4.5, sa, true, "Ansatz"),
      grain: [pt(5, 2.2), pt(25, 2.2)],
      note: `Gummiband 4 cm breit, Länge ca. ${Math.round(m.waist * 0.9)} cm`,
    },
    {
      id: "beutel",
      name: "Taschenbeutel",
      cut: "4× (2 Paar)",
      fabric: "Futter oder Oberstoff",
      edges: [
        { pts: line(pt(0, 0), pt(18, 0)), sa, name: "Bund" },
        {
          pts: cubic(pt(18, 0), pt(19, 14), pt(16, 26), pt(8, 30)),
          sa,
          name: "Rand",
        },
        {
          pts: cubic(pt(8, 30), pt(2, 30), pt(0, 26), pt(0, 18)),
          sa,
          name: "Rand",
        },
        { pts: line(pt(0, 18), pt(0, 0)), sa, name: "Seitennaht" },
      ],
      grain: [pt(8, 4), pt(8, 24)],
      note: "Eingriff 16 cm in der Seitennaht, 3 cm unter dem Bund",
    },
  ];
  if (cuffs)
    pieces.push({
      id: "fussbund",
      name: "Fußbündchen",
      cut: "2× im Stoffbruch (längs)",
      fabric: "Bündchenware",
      edges: rect(ankleCuff, 8, sa, true, "Ansatz"),
      grain: [pt(3, 4), pt(ankleCuff - 3, 4)],
    });
  if (o.pocket)
    pieces.push({
      id: "cargo",
      name: "Cargotasche mit Patte",
      cut: "2× Tasche + 4× Patte",
      edges: rect(17, 20, 1, false, "Kante"),
      grain: [pt(8.5, 2), pt(8.5, 18)],
      note: "Auf die Seitennaht, Oberkante auf Kniehöhe minus 15 cm",
    });
  return {
    garment: "jogger",
    title: `Jogger ${FIT_LABEL[fit]}${cuffs ? "" : ", gerader Saum"}`,
    options: { ...o, fit },
    pieces,
    fabric: "Sweat, French Terry, Fleece oder Nylon (dann ohne Bündchen)",
    notes: [
      "Zuerst Innenbeinnähte schließen, dann die Hosenbeine an der Schrittnaht verbinden.",
      `Hüftweite inkl. Bewegungszugabe: ${Math.round(m.hip + f.hipEase)} cm.`,
    ],
    seams: [
      {
        name: "Innenbeinnaht vorne ↔ hinten",
        a: length(front.inseam),
        b: length(back.inseam),
        tolerance: 0.3,
      },
      {
        name: "Seitennaht vorne ↔ hinten",
        a: length(front.outseam),
        b: length(back.outseam),
        tolerance: 2,
      },
    ],
  };
};

const jeans = (m: Measurements, o: PatternOptions, sa: number): Pattern => {
  const fit = o.fit;
  const f = LEG[fit] ?? LEG.straight;
  const H = m.hip + f.hipEase;
  // waist shaping: half of the waist (+1 cm ease) split between front and yoke top
  const wf = m.waist / 4 + 0.5;
  const qf = H / 4 - 1;
  const qb = H / 4 + 1;
  const front = draftLeg(m, fit, "front", {
    sa,
    hemSa: 3,
    waistSa: sa,
    waistInset: Math.max(0, qf - wf),
    cbRaise: 0,
  });
  const back = draftLeg(m, fit, "back", {
    sa,
    hemSa: 3,
    waistSa: sa,
    waistInset: Math.max(0, qb - 2.5 - wf),
    cbRaise: 3,
    inseamLen: length(front.inseam),
  });

  // yoke: cut the top of the back leg off along a line 7 cm (centre) / 4 cm (side) below the waist
  const cTop = back.waist[0];
  const sTop = back.waist[1];
  const centrePath = back.crotch; // centreTop -> crotch point, y increasing
  const outUp = back.outseam; // hem -> sideTop, y decreasing
  const yokeC = atY(centrePath, cTop.y + 7);
  const yokeS = atY(outUp.slice().reverse(), sTop.y + 4);
  const yoke: Edge[] = [
    { pts: line(sTop, cTop), sa, name: "Bundansatz" },
    {
      pts: [...centrePath.filter((p) => p.y < yokeC.y), yokeC],
      sa,
      name: "Hintere Mitte",
    },
    { pts: line(yokeC, yokeS), sa, name: "Passennaht" },
    {
      pts: [yokeS, ...outUp.filter((p) => p.y < yokeS.y)],
      sa,
      name: "Seitennaht",
    },
  ];
  const backLower: Edge[] = [
    { pts: line(yokeS, yokeC), sa, name: "Passennaht" },
    {
      pts: [yokeC, ...centrePath.filter((p) => p.y > yokeC.y)],
      sa,
      name: "Hintere Mitte",
    },
    ...back.edges.slice(2, 4),
    {
      pts: [...outUp.filter((p) => p.y > yokeS.y), yokeS],
      sa,
      name: "Seitennaht",
    },
  ];
  // front: fly extension 3.5 cm along the centre front down to 18 cm
  const fe = front.edges;
  const cf = fe[1].pts;
  const flyTop = cf[0];
  const flyEdges: Edge[] = [
    {
      pts: line(fe[0].pts[0], pt(flyTop.x + 3.5, flyTop.y)),
      sa,
      name: "Bundansatz",
    },
    {
      pts: chain(
        line(pt(flyTop.x + 3.5, flyTop.y), pt(flyTop.x + 3.5, 16)),
        cubic(
          pt(flyTop.x + 3.5, 16),
          pt(flyTop.x + 3.5, 19),
          pt(flyTop.x + 1, 20),
          along(cf, 20.5)
        )
      ),
      sa,
      name: "Schlitzbeleg",
    },
    {
      pts: cf.filter((p) => p.y > along(cf, 20.5).y),
      sa,
      name: "Vordere Mitte",
    },
    ...fe.slice(2),
  ];
  // the fly edge must connect to the remaining centre seam
  flyEdges[2].pts.unshift(along(cf, 20.5));

  const waistLen = 2 * (length(front.waist) + length(yoke[0].pts)) + 3.5;
  const pieces: Piece[] = [
    {
      id: "vorne",
      name: "Vorderhose (mit Schlitzbeleg)",
      cut: "2× gegengleich",
      edges: flyEdges,
      grain: [pt(front.crease, 14), pt(front.crease, front.hemY - 8)],
      note: "Tascheneingriff: von 11 cm am Bund bis 8 cm an der Seitennaht im Bogen ausschneiden",
    },
    {
      id: "hinten",
      name: "Hinterhose",
      cut: "2× gegengleich",
      edges: backLower,
      grain: [pt(back.crease, 14), pt(back.crease, back.hemY - 8)],
    },
    {
      id: "passe",
      name: "Hintere Passe",
      cut: "2× gegengleich",
      edges: yoke,
      grain: [pt((cTop.x + sTop.x) / 2, 1), pt((cTop.x + sTop.x) / 2, 5)],
    },
    {
      id: "bund",
      name: "Bund",
      cut: "1× im Stoffbruch (längs)",
      edges: rect(waistLen, 4, sa, true, "Ansatz"),
      grain: [pt(5, 2), pt(25, 2)],
      note: "Mit Bundeinlage verstärken; 3,5 cm Untertritt für den Knopf",
    },
    {
      id: "gesaesstasche",
      name: "Gesäßtasche",
      cut: "2×",
      edges: [
        { pts: line(pt(0, 0), pt(14, 0)), sa: 2.5, name: "Oberkante" },
        { pts: line(pt(14, 0), pt(14.5, 13)), sa: 1, name: "Kante" },
        { pts: line(pt(14.5, 13), pt(7, 15.5)), sa: 1, name: "Kante" },
        { pts: line(pt(7, 15.5), pt(-0.5, 13)), sa: 1, name: "Kante" },
        { pts: line(pt(-0.5, 13), pt(0, 0)), sa: 1, name: "Kante" },
      ],
      grain: [pt(7, 2), pt(7, 12)],
    },
    {
      id: "taschenbeutel",
      name: "Taschenbeutel vorne",
      cut: "2× gegengleich (Futter)",
      fabric: "Taschenfutter",
      edges: [
        { pts: line(pt(0, 0), pt(17, 0)), sa, name: "Bund" },
        {
          pts: cubic(pt(17, 0), pt(18, 14), pt(14, 26), pt(6, 27)),
          sa,
          name: "Rand",
        },
        {
          pts: cubic(pt(6, 27), pt(1, 27), pt(0, 22), pt(0, 16)),
          sa,
          name: "Rand",
        },
        { pts: line(pt(0, 16), pt(0, 0)), sa, name: "Seitennaht" },
      ],
      grain: [pt(8, 3), pt(8, 22)],
    },
    {
      id: "schlitzuntertritt",
      name: "Schlitzuntertritt",
      cut: "1× im Stoffbruch (längs)",
      edges: rect(20, 4, sa, true, "Kante"),
      grain: [pt(2, 2), pt(18, 2)],
    },
  ];
  return {
    garment: "jeans",
    title: `Jeans ${FIT_LABEL[fit]}`,
    options: { ...o, fit },
    pieces,
    fabric:
      "Denim, 12–14 oz (ca. 400–475 g/m²), vorher waschen (läuft oft 3–5 % ein)",
    notes: [
      "Kappnähte an Innenbein und Passe, Seitennaht versäubern und 2× absteppen.",
      "Reißverschluss 18 cm (Jeans, Metall), Knopf 17 mm, 6 Nieten.",
      fit === "wide"
        ? "Hinweis: Weite Hosen hattest du ausgeschlossen. Dieser Schnitt ist trotzdem verfügbar."
        : `Saumweite gesamt ca. ${f.hem} cm.`,
    ],
    seams: [
      {
        name: "Innenbeinnaht vorne ↔ hinten",
        a: length(front.inseam),
        b: length(back.inseam),
        tolerance: 0.3,
      },
    ],
  };
};

// --- beanie ----------------------------------------------------------------------------

const beanie = (m: Measurements, o: PatternOptions, sa: number): Pattern => {
  const w = (m.head * 0.86) / 2; // rib knit: negative ease
  const crown = o.short ? 18 : 22;
  const cuff = o.short ? 0 : 7;
  const h = crown + cuff * 2;
  const s = Math.min(sa, 0.75);
  const edges: Edge[] = [
    {
      pts: cubic(pt(0, 7), pt(0, 0), pt(w * 0.25, 0), pt(w / 2, 0)),
      sa: s,
      name: "Oberkante",
    },
    {
      pts: cubic(pt(w / 2, 0), pt(w * 0.75, 0), pt(w, 0), pt(w, 7)),
      sa: s,
      name: "Oberkante",
    },
    { pts: line(pt(w, 7), pt(w, h)), sa: s, name: "Seitennaht" },
    { pts: line(pt(w, h), pt(0, h)), sa: 0, name: "Saumkante (Schnittkante)" },
    { pts: line(pt(0, h), pt(0, 7)), sa: s, name: "Seitennaht" },
  ];
  return {
    garment: "muetze",
    title: `Mütze ${o.short ? "kurz (Watch Cap)" : "mit Umschlag"}`,
    options: { ...o, fit: "regular" },
    pieces: [
      {
        id: "muetze",
        name: "Mützenteil",
        cut: "2×",
        fabric: "Rippstrick mit Querdehnung",
        edges,
        grain: [pt(w / 2, 6), pt(w / 2, h - 4)],
        note: "Maschenrichtung senkrecht",
      },
    ],
    fabric: "Rippstrick oder dehnbarer Strickstoff (Querdehnung mind. 40 %)",
    notes: [
      "Beide Teile rechts auf rechts an Ober- und Seitenkanten nähen (Overlock oder Zickzack).",
      o.short
        ? "Unterkante 2 cm einschlagen und mit Zwillingsnadel absteppen."
        : "Umschlag: Unterkante 14 cm nach außen doppelt umschlagen, damit die Schnittkante innen liegt.",
    ],
    seams: [],
  };
};

/** Point on a path (monotonic in y) at height y, linearly interpolated. */
function atY(path: Pt[], y: number): Pt {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    if ((a.y <= y && y <= b.y) || (b.y <= y && y <= a.y)) {
      const t = b.y === a.y ? 0 : (y - a.y) / (b.y - a.y);
      return pt(a.x + (b.x - a.x) * t, y);
    }
  }
  return path[path.length - 1];
}

/** Build a pattern. Unknown fits fall back to the garment's first fit. */
export const draftPattern = (m: Measurements, o: PatternOptions): Pattern => {
  const fits = FITS_FOR[o.garment];
  const fit = fits.includes(o.fit) ? o.fit : fits[0];
  const opts = { ...o, fit };
  const sa = Math.max(0.5, Math.min(2, o.seamAllowance ?? 1));
  switch (o.garment) {
    case "tshirt":
      return tshirt(m, opts, sa);
    case "hoodie":
      return hoodie(m, opts, sa);
    case "jogger":
      return jogger(m, opts, sa);
    case "jeans":
      return jeans(m, opts, sa);
    case "muetze":
      return beanie(m, opts, sa);
  }
};

/** Map a generated outfit cut (e.g. "Boxy Cropped Hoodie") to pattern options. */
export const optionsFromCut = (
  garment: PatternGarment,
  cut: string
): PatternOptions => {
  const c = cut.toLowerCase();
  const has = (...k: string[]) => k.some((x) => c.includes(x));
  switch (garment) {
    case "tshirt":
      return {
        garment,
        fit: has("oversized")
          ? "oversized"
          : has("boxy")
            ? "boxy"
            : has("piqué", "pique", "strick")
              ? "slim"
              : "regular",
        length: has("longline")
          ? "longline"
          : has("cropped")
            ? "cropped"
            : "regular",
        sleeve: "short",
        pocket: has("pocket"),
      };
    case "hoodie":
      return {
        garment,
        fit: has("oversized")
          ? "oversized"
          : has("boxy")
            ? "boxy"
            : has("merino", "kaschmir")
              ? "slim"
              : "regular",
        length: has("cropped") ? "cropped" : "regular",
        zip: has("half-zip") ? "half" : has("zip") ? "full" : "none",
      };
    case "jogger":
      return {
        garment,
        fit: has("tailored", "wool")
          ? "slim"
          : has("vintage", "velours")
            ? "relaxed"
            : has("track", "nylon")
              ? "straight"
              : "regular",
        cuffs: !has("track", "nylon"),
        pocket: has("cargo"),
      };
    case "jeans":
      return {
        garment,
        fit: has("baggy", "wide")
          ? "wide"
          : has("flare", "bootcut")
            ? "flared"
            : has("slim")
              ? "slim"
              : has("tapered")
                ? "tapered"
                : has("relaxed", "carpenter", "pleated")
                  ? "relaxed"
                  : "straight",
      };
    case "muetze":
      return { garment, fit: "regular", short: has("short", "watch") };
  }
};

/**
 * Whole outline (sewing line) of a piece as a closed polygon: each edge
 * contributes its points except its last (which starts the next edge).
 * `allowances()` returns the matching seam allowance per polygon segment.
 */
export const outline = (p: Piece): Pt[] =>
  p.edges.flatMap((e) => e.pts.slice(0, -1));
export const allowances = (p: Piece): number[] =>
  p.edges.flatMap((e) => e.pts.slice(0, -1).map(() => e.sa));
export const cutOutline = (p: Piece): Pt[] =>
  offsetPolygon(outline(p), allowances(p));
