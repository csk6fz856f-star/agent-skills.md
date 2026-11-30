// Lays out pattern pieces on a sheet and renders it 1:1, as SVG (cm units)
// and as a multi-page A4 PDF to print at 100 % and tape together.

import {
  allowances,
  cutOutline,
  GARMENT_PATTERN_LABEL,
  outline,
  type Pattern,
  type Piece,
} from "./draft";
import { bbox, length, type Pt } from "./geometry";

type Item =
  | {
      kind: "poly";
      pts: Pt[];
      closed: boolean;
      width: number;
      dash?: number[];
      color?: string;
    }
  | { kind: "text"; at: Pt; size: number; text: string; bold?: boolean };

export type Sheet = {
  width: number;
  height: number;
  items: Item[];
  title: string;
};

const GAP = 3;
const PRINT_WIDTH = 76; // cm: 4 A4 page widths, keeps the print compact

const wrap = (text: string, max: number) => {
  const out: string[] = [];
  let lineText = "";
  for (const w of text.split(/\s+/)) {
    if ((lineText + " " + w).trim().length > max) {
      out.push(lineText.trim());
      lineText = w;
    } else lineText += " " + w;
  }
  if (lineText.trim()) out.push(lineText.trim());
  return out;
};

const pieceItems = (
  p: Piece,
  dx: number,
  dy: number,
  sizeLabel: string,
  sa: number
): Item[] => {
  const t = (q: Pt): Pt => ({ x: q.x + dx, y: q.y + dy });
  const items: Item[] = [];
  items.push({
    kind: "poly",
    pts: cutOutline(p).map(t),
    closed: true,
    width: 0.06,
  });
  // sewing line only where there is an allowance; folds get a bold line
  for (const e of p.edges) {
    if (e.fold)
      items.push({
        kind: "poly",
        pts: e.pts.map(t),
        closed: false,
        width: 0.18,
      });
    else if (e.sa > 0)
      items.push({
        kind: "poly",
        pts: e.pts.map(t),
        closed: false,
        width: 0.03,
        dash: [0.5, 0.3],
        color: "#666666",
      });
  }
  // grainline with arrow heads
  const [g1, g2] = p.grain.map(t);
  const len = Math.hypot(g2.x - g1.x, g2.y - g1.y) || 1;
  const ux = (g2.x - g1.x) / len;
  const uy = (g2.y - g1.y) / len;
  const head = (q: Pt, s: number): Pt[] => [
    { x: q.x - s * (ux * 1.2 - uy * 0.6), y: q.y - s * (uy * 1.2 + ux * 0.6) },
    q,
    { x: q.x - s * (ux * 1.2 + uy * 0.6), y: q.y - s * (uy * 1.2 - ux * 0.6) },
  ];
  items.push({ kind: "poly", pts: [g1, g2], closed: false, width: 0.05 });
  items.push({ kind: "poly", pts: head(g2, 1), closed: false, width: 0.05 });
  items.push({ kind: "poly", pts: head(g1, -1), closed: false, width: 0.05 });
  for (const n of p.notches ?? []) {
    const q = t(n);
    items.push({
      kind: "poly",
      pts: [
        { x: q.x, y: q.y - sa },
        { x: q.x, y: q.y - sa - 0.6 },
      ],
      closed: false,
      width: 0.08,
    });
  }
  // fold labels
  for (const e of p.edges.filter((x) => x.fold)) {
    const mid = t(e.pts[Math.floor(e.pts.length / 2)] ?? e.pts[0]);
    items.push({
      kind: "text",
      at: { x: mid.x + 0.6, y: mid.y },
      size: 0.9,
      text: "STOFFBRUCH",
    });
  }
  // labels next to the grainline
  const box = bbox(outline(p).map(t));
  const lx = Math.min(Math.max(g1.x + 1.2, box.minX + 1), box.maxX - 6);
  let ly = Math.max(box.minY + 3, (g1.y + g2.y) / 2 - 3);
  const lines: [string, number, boolean][] = [
    [p.name, 1.3, true],
    [p.cut, 0.9, false],
    [sizeLabel, 0.8, false],
  ];
  if (p.fabric) lines.push([p.fabric, 0.75, false]);
  if (p.note) for (const w of wrap(p.note, 34)) lines.push([w, 0.7, false]);
  for (const [text, size, bold] of lines) {
    items.push({ kind: "text", at: { x: lx, y: ly }, size, text, bold });
    ly += size * 1.45;
  }
  return items;
};

/** Straight strips (bands, cuffs) longer than this are given as cut sizes. */
const STRIP_LIMIT = 40;

/** Width/height incl. allowance if the piece is an axis-aligned rectangle. */
export const rectSize = (p: Piece) => {
  if (p.edges.length !== 4 || p.edges.some((e) => e.pts.length !== 2))
    return undefined;
  const aligned = p.edges.every(
    (e) =>
      Math.abs(e.pts[0].x - e.pts[1].x) < 1e-9 ||
      Math.abs(e.pts[0].y - e.pts[1].y) < 1e-9
  );
  if (!aligned) return undefined;
  const b = bbox(cutOutline(p));
  return { w: b.maxX - b.minX, h: b.maxY - b.minY };
};

const fmt = (v: number) =>
  (Math.round(v * 10) / 10).toString().replace(".", ",");

/** A long strip drawn as a short box with its exact cut size written on it. */
const stripItems = (
  p: Piece,
  x: number,
  y: number,
  size: { w: number; h: number },
  sizeLabel: string
): Item[] => {
  const w = 22;
  const h = size.h;
  const zig: Pt[] = [
    { x: x + w, y },
    { x: x + w - 1, y: y + h * 0.33 },
    { x: x + w + 1, y: y + h * 0.66 },
    { x: x + w, y: y + h },
  ];
  return [
    {
      kind: "poly",
      pts: [{ x, y }, ...zig, { x, y: y + h }],
      closed: true,
      width: 0.06,
    },
    {
      kind: "text",
      at: { x: x + w + 2, y: y + 1.2 },
      size: 1.1,
      text: `${p.name}: Zuschnitt nach Maß`,
      bold: true,
    },
    {
      kind: "text",
      at: { x: x + w + 2, y: y + 2.6 },
      size: 0.9,
      text: `${fmt(size.w)} × ${fmt(size.h)} cm inkl. Nahtzugabe · ${p.cut}`,
    },
    {
      kind: "text",
      at: { x: x + w + 2, y: y + 3.8 },
      size: 0.75,
      text: [p.fabric, p.note, sizeLabel].filter(Boolean).join(" · "),
    },
  ];
};

/** Arrange pieces left to right in rows (no rotation), with a header block. */
export const buildSheet = (
  pattern: Pattern,
  sizeLabel: string,
  layoutWidth = PRINT_WIDTH
): Sheet => {
  const sa = pattern.pieces[0]?.edges.find((e) => !e.fold)?.sa ?? 1;
  const items: Item[] = [];
  const title = `COLUP · ${pattern.title} · Größe ${sizeLabel}`;
  // header: title, notes and a 10 cm test square to check the print scale
  items.push({
    kind: "text",
    at: { x: 1, y: 2 },
    size: 1.4,
    text: title,
    bold: true,
  });
  items.push({
    kind: "text",
    at: { x: 1, y: 3.8 },
    size: 0.85,
    text: `Nahtzugabe ${String(sa).replace(".", ",")} cm ist enthalten (Saum laut Schnittteil). Gestrichelt: Nählinie.`,
  });
  items.push({
    kind: "text",
    at: { x: 1, y: 5.1 },
    size: 0.85,
    text: `Stoff: ${pattern.fabric}`,
  });
  let hy = 6.4;
  for (const n of pattern.notes)
    for (const w of wrap(n, 70)) {
      items.push({ kind: "text", at: { x: 1, y: hy }, size: 0.75, text: w });
      hy += 1.05;
    }
  const sq = { x: 1, y: hy + 0.8 };
  items.push({
    kind: "poly",
    pts: [
      sq,
      { x: sq.x + 10, y: sq.y },
      { x: sq.x + 10, y: sq.y + 10 },
      { x: sq.x, y: sq.y + 10 },
    ],
    closed: true,
    width: 0.05,
  });
  items.push({
    kind: "text",
    at: { x: sq.x + 0.8, y: sq.y + 4.8 },
    size: 0.75,
    text: "Prüfquadrat",
  });
  items.push({
    kind: "text",
    at: { x: sq.x + 0.8, y: sq.y + 5.9 },
    size: 0.75,
    text: "10 × 10 cm",
  });
  let cursorY = sq.y + 13;

  // shelf packing: tallest pieces first, rows as wide as the layout allows
  const strips = pattern.pieces.filter(
    (p) => (rectSize(p)?.w ?? 0) > STRIP_LIMIT
  );
  const boxes = pattern.pieces
    .filter((p) => !strips.includes(p))
    .map((piece) => ({ piece, b: bbox(cutOutline(piece)) }))
    .sort((a, b) => b.b.maxY - b.b.minY - (a.b.maxY - a.b.minY));
  const widest = Math.max(...boxes.map(({ b }) => b.maxX - b.minX));
  const limit = Math.max(layoutWidth, widest + 2);
  let x = 1;
  let rowH = 0;
  let maxX = 40;
  for (const { piece, b } of boxes) {
    const w = b.maxX - b.minX;
    const h = b.maxY - b.minY;
    if (x > 1 && x + w > limit) {
      x = 1;
      cursorY += rowH + GAP;
      rowH = 0;
    }
    items.push(
      ...pieceItems(
        piece,
        x - b.minX,
        cursorY - b.minY,
        `${GARMENT_PATTERN_LABEL[pattern.garment]} · ${sizeLabel}`,
        sa
      )
    );
    x += w + GAP;
    rowH = Math.max(rowH, h);
    maxX = Math.max(maxX, x);
  }
  cursorY += rowH + GAP;
  for (const p of strips) {
    const size = rectSize(p)!;
    items.push(
      ...stripItems(
        p,
        1,
        cursorY,
        size,
        `${GARMENT_PATTERN_LABEL[pattern.garment]} · ${sizeLabel}`
      )
    );
    cursorY += Math.max(size.h, 4.5) + 2;
  }
  return {
    width: Math.ceil(maxX),
    height: Math.ceil(cursorY + 1),
    items,
    title,
  };
};

/** Fabric needed (rough): sheet length when the pieces are laid at 140 cm width. */
export const fabricEstimate = (pattern: Pattern) => {
  const area = pattern.pieces.reduce((s, p) => {
    if (/Bündchen/.test(p.fabric ?? "")) return s; // rib knit is bought separately
    const b = bbox(cutOutline(p));
    const n = /(\d+)×/.exec(p.cut)?.[1];
    const count = n ? Number(n) : 1;
    const folded = /Stoffbruch/.test(p.cut) ? 2 : 1;
    return s + (b.maxX - b.minX) * (b.maxY - b.minY) * count * folded;
  }, 0);
  return Math.ceil(((area * 1.25) / 140 / 100) * 10) / 10; // metres, +25 % for gaps
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const sheetToSvg = (sheet: Sheet, opts: { preview?: boolean } = {}) => {
  const body = sheet.items
    .map((it) => {
      if (it.kind === "text")
        return `<text x="${it.at.x.toFixed(2)}" y="${it.at.y.toFixed(2)}" font-size="${it.size}" font-family="Helvetica, Arial, sans-serif"${it.bold ? ' font-weight="700"' : ""} fill="#111">${esc(it.text)}</text>`;
      const d =
        it.pts
          .map((q, i) => `${i ? "L" : "M"}${q.x.toFixed(2)} ${q.y.toFixed(2)}`)
          .join("") + (it.closed ? "Z" : "");
      return `<path d="${d}" fill="none" stroke="${it.color ?? "#111"}" stroke-width="${it.width}"${it.dash ? ` stroke-dasharray="${it.dash.join(" ")}"` : ""} stroke-linejoin="round"/>`;
    })
    .join("");
  const size = opts.preview
    ? `width="100%" preserveAspectRatio="xMidYMin meet"`
    : `width="${sheet.width}cm" height="${sheet.height}cm"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sheet.width} ${sheet.height}" ${size}><title>${esc(sheet.title)}</title><rect width="${sheet.width}" height="${sheet.height}" fill="#fff"/>${body}</svg>`;
};

// --- PDF (A4 tiles) -------------------------------------------------------------------

const PT = 72 / 2.54; // points per cm
const PAGE_W = 21;
const PAGE_H = 29.7;
const MARGIN = 1;
const TILE_W = PAGE_W - 2 * MARGIN;
const TILE_H = PAGE_H - 2 * MARGIN - 0.8; // room for the page label

// Helvetica with WinAnsi encoding: map the few non-ASCII characters we use
const WIN: Record<string, number> = {
  "–": 0x96,
  "„": 0x84,
  "“": 0x93,
  "”": 0x94,
  "’": 0x92,
  "€": 0x80,
  "·": 0xb7,
  "×": 0xd7,
};
const pdfString = (s: string) => {
  let out = "";
  for (const ch of s.replace(/↔/g, "<->")) {
    const c = ch.codePointAt(0)!;
    if (ch === "(" || ch === ")" || ch === "\\") out += "\\" + ch;
    else if (c >= 32 && c < 127) out += ch;
    else if (WIN[ch]) out += "\\" + WIN[ch].toString(8).padStart(3, "0");
    else if (c >= 160 && c <= 255) out += "\\" + c.toString(8).padStart(3, "0");
    else out += "?";
  }
  return out;
};

const n = (v: number) => (Math.round(v * 100) / 100).toString();

export const sheetToPdf = (sheet: Sheet): Uint8Array => {
  const cols = Math.ceil(sheet.width / TILE_W);
  const rows = Math.ceil(sheet.height / TILE_H);
  const pages: string[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const ox = c * TILE_W;
      const oy = r * TILE_H;
      const X = (x: number) => n((x - ox + MARGIN) * PT);
      const Y = (y: number) => n((PAGE_H - (y - oy + MARGIN)) * PT);
      let s = "";
      let drawn = 0;
      // page label and tile frame (cut along the frame, tape to neighbours)
      s += `BT /F1 9 Tf ${n(MARGIN * PT)} ${n(0.5 * PT)} Td (${pdfString(`${sheet.title} - Seite ${String.fromCharCode(65 + r)}${c + 1} (Reihe ${r + 1}/${rows}, Spalte ${c + 1}/${cols}) - Drucken in Originalgröße (100 %)`)}) Tj ET\n`;
      s += `0.6 G 0.3 w [2 2] 0 d ${n(MARGIN * PT)} ${n((PAGE_H - MARGIN - TILE_H) * PT)} ${n(TILE_W * PT)} ${n(TILE_H * PT)} re S [] 0 d 0 G\n`;
      s += `q ${n(MARGIN * PT)} ${n((PAGE_H - MARGIN - TILE_H) * PT)} ${n(TILE_W * PT)} ${n(TILE_H * PT)} re W n\n`;
      for (const it of sheet.items) {
        if (it.kind === "text") {
          const tw = it.size * 0.55 * it.text.length; // rough text width
          if (
            it.at.x + tw < ox ||
            it.at.x > ox + TILE_W ||
            it.at.y < oy ||
            it.at.y - it.size > oy + TILE_H
          )
            continue;
          s += `BT /${it.bold ? "F2" : "F1"} ${n(it.size * PT)} Tf ${X(it.at.x)} ${Y(it.at.y)} Td (${pdfString(it.text)}) Tj ET\n`;
          drawn++;
          continue;
        }
        const b = bbox(it.pts);
        if (
          b.maxX < ox ||
          b.minX > ox + TILE_W ||
          b.maxY < oy ||
          b.minY > oy + TILE_H
        )
          continue;
        s += `${it.color ? "0.4 G " : "0 G "}${n(it.width * PT)} w ${it.dash ? `[${it.dash.map((d) => n(d * PT)).join(" ")}] 0 d ` : "[] 0 d "}1 j `;
        s += it.pts
          .map((q, i) => `${X(q.x)} ${Y(q.y)} ${i ? "l" : "m"}`)
          .join(" ");
        s += it.closed ? " h S\n" : " S\n";
        drawn++;
      }
      s += "Q\n";
      if (drawn) pages.push(s); // empty tiles are not printed; the labels keep their grid position
    }

  // assemble the PDF objects
  const objs: string[] = [];
  const pageIds: number[] = [];
  const fontId = 3;
  const boldId = 4;
  let id = 5;
  const bodies: [number, string][] = [];
  for (const content of pages) {
    const contentId = id++;
    const pageId = id++;
    pageIds.push(pageId);
    bodies.push([
      contentId,
      `<< /Length ${content.length} >>\nstream\n${content}endstream`,
    ]);
    bodies.push([
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(PAGE_W * PT)} ${n(PAGE_H * PT)}] /Resources << /Font << /F1 ${fontId} 0 R /F2 ${boldId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    ]);
  }
  objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objs[2] = `<< /Type /Pages /Kids [${pageIds.map((p) => `${p} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  objs[fontId] =
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objs[boldId] =
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  for (const [i, b] of bodies) objs[i] = b;

  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (let i = 1; i < objs.length; i++) {
    offsets[i] = out.length;
    out += `${i} 0 obj\n${objs[i]}\nendobj\n`;
  }
  const xref = out.length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < objs.length; i++)
    out += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // everything above is ASCII (non-ASCII text is octal-escaped), so 1 char = 1 byte
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i);
  return bytes;
};

/** Page count of the A4 print, for the UI. */
export const pdfPages = (sheet: Sheet) => {
  const pdf = sheetToPdf(sheet);
  const text = new TextDecoder().decode(pdf);
  return Number(/\/Count (\d+)/.exec(text)?.[1] ?? 0);
};

/** Quick stats of a piece, e.g. for a parts list. */
export const pieceSize = (p: Piece) => {
  const b = bbox(cutOutline(p));
  return {
    w: b.maxX - b.minX,
    h: b.maxY - b.minY,
    seam: length(outline(p)),
    allowances: allowances(p),
  };
};
