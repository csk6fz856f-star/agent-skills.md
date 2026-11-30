import { describe, expect, it } from "vitest";
import {
  cutOutline,
  draftPattern,
  FITS_FOR,
  optionsFromCut,
  outline,
  type PatternGarment,
} from "./draft";
import { dist, signedArea } from "./geometry";
import { measurementsFor, SIZES, withCustom } from "./sizes";

const GARMENTS: PatternGarment[] = [
  "tshirt",
  "hoodie",
  "jogger",
  "jeans",
  "muetze",
];

const variants = () =>
  GARMENTS.flatMap((garment) =>
    FITS_FOR[garment].flatMap((fit) =>
      SIZES.map((size) => ({ garment, fit, size }))
    )
  );

describe("pattern drafting", () => {
  it("every piece is a closed, continuous outline without NaN", () => {
    for (const { garment, fit, size } of variants()) {
      const p = draftPattern(measurementsFor(size), {
        garment,
        fit,
        zip: "full",
        pocket: true,
      });
      expect(p.pieces.length).toBeGreaterThan(0);
      for (const piece of p.pieces) {
        const e = piece.edges;
        for (let i = 0; i < e.length; i++) {
          const end = e[i].pts[e[i].pts.length - 1];
          const next = e[(i + 1) % e.length].pts[0];
          expect(
            dist(end, next),
            `${garment}/${fit}/${size} ${piece.id} edge ${i}`
          ).toBeLessThan(1e-6);
        }
        const poly = outline(piece);
        expect(
          poly.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y))
        ).toBe(true);
        expect(Math.abs(signedArea(poly))).toBeGreaterThan(10);
      }
    }
  });

  it("seams that are sewn together have matching lengths", () => {
    for (const { garment, fit, size } of variants()) {
      const p = draftPattern(measurementsFor(size), { garment, fit });
      for (const s of p.seams)
        expect(
          Math.abs(s.a - s.b),
          `${garment}/${fit}/${size}: ${s.name} ${s.a.toFixed(2)} vs ${s.b.toFixed(2)}`
        ).toBeLessThanOrEqual(s.tolerance);
    }
  });

  it("garment widths follow size and fit", () => {
    const width = (size: (typeof SIZES)[number], fit: "slim" | "oversized") => {
      const front = draftPattern(measurementsFor(size), {
        garment: "tshirt",
        fit,
      }).pieces[0];
      return Math.max(...outline(front).map((q) => q.x));
    };
    expect(width("L", "slim")).toBeGreaterThan(width("S", "slim"));
    expect(width("M", "oversized")).toBeGreaterThan(width("M", "slim") + 4);
    // quarter chest incl. ease: (100 + 8) / 4 for M slim
    expect(width("M", "slim")).toBeCloseTo(27, 0);
  });

  it("seam allowance grows the outline, folds get none", () => {
    const front = draftPattern(measurementsFor("M"), {
      garment: "tshirt",
      fit: "regular",
    }).pieces[0];
    const poly = outline(front);
    const cut = cutOutline(front);
    expect(Math.abs(signedArea(cut))).toBeGreaterThan(
      Math.abs(signedArea(poly))
    );
    // the fold line stays on x = 0
    expect(Math.min(...cut.map((q) => q.x))).toBeGreaterThan(-0.05); // < 0.5 mm rounding at the curved neckline
  });
});

describe("options", () => {
  it("maps generated cuts to pattern options", () => {
    expect(optionsFromCut("hoodie", "Boxy Cropped Hoodie")).toMatchObject({
      fit: "boxy",
      length: "cropped",
      zip: "none",
    });
    expect(optionsFromCut("hoodie", "Zip-Hoodie")).toMatchObject({
      zip: "full",
    });
    expect(optionsFromCut("hoodie", "Half-Zip Fleece")).toMatchObject({
      zip: "half",
    });
    expect(optionsFromCut("jeans", "Straight Fit")).toMatchObject({
      fit: "straight",
    });
    expect(optionsFromCut("jeans", "Baggy Fit")).toMatchObject({ fit: "wide" });
    expect(optionsFromCut("jogger", "Nylon Track Pant")).toMatchObject({
      fit: "straight",
      cuffs: false,
    });
    expect(optionsFromCut("muetze", "Short Watch Cap")).toMatchObject({
      short: true,
    });
  });

  it("accepts own measurements and rejects typos", () => {
    const { measurements, rejected } = withCustom(measurementsFor("M"), {
      chest: "104",
      waist: 1000,
      hip: "",
    });
    expect(measurements.chest).toBe(104);
    expect(measurements.waist).toBe(88);
    expect(rejected).toEqual(["waist"]);
  });
});

describe("sheet output", () => {
  it("renders a 1:1 SVG and a valid multi-page A4 PDF for every garment", async () => {
    const { buildSheet, sheetToPdf, sheetToSvg, fabricEstimate } =
      await import("./sheet");
    for (const garment of GARMENTS) {
      const p = draftPattern(measurementsFor("M"), {
        garment,
        fit: FITS_FOR[garment][0],
      });
      const sheet = buildSheet(p, "M");
      const svg = sheetToSvg(sheet);
      expect(svg).toMatch(
        new RegExp(`width="${sheet.width}cm" height="${sheet.height}cm"`)
      );
      expect(svg).not.toContain("NaN");
      const pdf = new TextDecoder().decode(sheetToPdf(sheet));
      expect(pdf.startsWith("%PDF-1.4")).toBe(true);
      expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
      expect(Number(/\/Count (\d+)/.exec(pdf)?.[1])).toBeGreaterThan(0);
      expect(pdf).not.toContain("NaN");
      expect(fabricEstimate(p)).toBeGreaterThan(0);
    }
  });
});
