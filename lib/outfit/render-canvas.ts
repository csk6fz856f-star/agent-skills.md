// Realistic flat-lay renderer for the browser (Canvas 2D). Same outfit data
// as the SVG renderer, but drawn like a product photo: fabric textures,
// light, folds, stitching, hardware and a real surface underneath.
// Works without any image service.

import { hslToHex, luminance, shade } from "./color";
import type { Outfit, OutfitItem } from "./generator";
import type { ExtraItem } from "./extras";
import {
  accessoryParts,
  bagParts,
  jacketParts,
  type ShapePart,
} from "./extras-shapes";
import { createRng, type Rng } from "./rng";

type Ctx = CanvasRenderingContext2D;
type Canvas = HTMLCanvasElement;

export const PHOTO_W = 1080;
export const PHOTO_H = 1350;
const U = PHOTO_H / 860; // layout units -> pixels
const OFF = 10000; // shadow trick: draw off-canvas, let the shadow land in place

type Fabric =
  | "denim"
  | "jersey"
  | "fleece"
  | "knit"
  | "wool"
  | "leather"
  | "suede"
  | "canvas"
  | "nylon";

const fabricFor = (it: OutfitItem): Fabric => {
  const c = it.cut.toLowerCase();
  switch (it.garment) {
    case "jeans":
      return "denim";
    case "muetze":
      return "knit";
    case "hoodie":
      return /kaschmir|merino|cable/.test(c) ? "knit" : "fleece";
    case "tshirt":
      return /strick/.test(c) ? "knit" : "jersey";
    case "jogger":
      if (/wool/.test(c)) return "wool";
      if (/nylon|track/.test(c)) return "nylon";
      if (/velours/.test(c)) return "suede";
      return "fleece";
    case "schuhe":
      if (/suede|boat/.test(c)) return "suede";
      if (/canvas|skate/.test(c)) return "canvas";
      return "leather";
  }
};

const newCanvas = (w: number, h: number): Canvas => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

// --- textures --------------------------------------------------------------

const lowFreq = (
  rng: Rng,
  size: number,
  cells: number,
  amp: number,
  height = size
) => {
  const small = newCanvas(
    cells,
    Math.max(2, Math.round((cells * height) / size))
  );
  const s = small.getContext("2d")!;
  const img = s.createImageData(small.width, small.height);
  for (let i = 0; i < small.width * small.height; i++) {
    const v = 128 + (rng() - 0.5) * 2 * amp;
    img.data.set([v, v, v, 255], i * 4);
  }
  s.putImageData(img, 0, 0);
  const big = newCanvas(size, height);
  const b = big.getContext("2d")!;
  b.imageSmoothingEnabled = true;
  b.imageSmoothingQuality = "high";
  b.drawImage(small, 0, 0, size, height);
  return big;
};

/** Grey texture (mean ~128) that is later blended over the fabric colour. */
const fabricTexture = (kind: Fabric, rng: Rng): Canvas => {
  const N = 256;
  const c = lowFreq(
    rng,
    N,
    kind === "leather" || kind === "suede" ? 10 : 6,
    kind === "leather" ? 18 : 8
  );
  const ctx = c.getContext("2d")!;
  const img = ctx.getImageData(0, 0, N, N);
  const d = img.data;
  const slub = Array.from({ length: N }, () => (rng() - 0.5) * 18);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      const n = rng() - 0.5;
      let v = d[i];
      switch (kind) {
        case "denim":
          v += 34 * Math.sin(((x + y) * 2 * Math.PI) / 4) + slub[x] + n * 26;
          break;
        case "jersey":
          v += 10 * Math.sin((x * 2 * Math.PI) / 3) + n * 18;
          break;
        case "fleece":
          v += n * 30;
          break;
        case "knit":
          v +=
            40 * Math.sin((x * 2 * Math.PI) / 7) +
            16 * Math.sin((y * 2 * Math.PI) / 5 + (x % 7 < 3.5 ? 0 : Math.PI)) +
            n * 14;
          break;
        case "wool":
          v += n * 34 + (rng() < 0.01 ? 50 : 0);
          break;
        case "leather":
          v += n * 10;
          break;
        case "suede":
          v += n * 22;
          break;
        case "canvas":
          v +=
            26 *
              Math.sin((x * 2 * Math.PI) / 3) *
              Math.sin((y * 2 * Math.PI) / 3) +
            n * 14;
          break;
        case "nylon":
          v += n * 6 - (x % 18 === 0 || y % 18 === 0 ? 14 : 0);
          break;
      }
      v = Math.max(0, Math.min(255, v));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
  ctx.putImageData(img, 0, 0);
  if (kind === "fleece" || kind === "suede") {
    // soften: draw a slightly blurred copy over itself via shadow
    ctx.globalAlpha = 0.5;
    ctx.drawImage(c, 1, 1);
    ctx.globalAlpha = 1;
  }
  return c;
};

// --- helpers ---------------------------------------------------------------

/** Draw something soft (blurred) using the shadow trick; works in every browser. */
const soft = (
  ctx: Ctx,
  k: number,
  blur: number,
  color: string,
  draw: () => void
) => {
  ctx.save();
  const m = ctx.getTransform();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * k;
  // move the drawing OFF units away in local space, and the shadow back by the
  // same distance in device space (rotation included)
  ctx.shadowOffsetX = OFF * m.a;
  ctx.shadowOffsetY = OFF * m.b;
  ctx.translate(-OFF, 0);
  ctx.fillStyle = "#000";
  ctx.strokeStyle = "#000";
  draw();
  ctx.restore();
};

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

const threadFor = (hex: string) =>
  luminance(hex) > 0.45 ? shade(hex, -22) : shade(hex, 22);

const stitch = (
  ctx: Ctx,
  path: Path2D,
  color: string,
  width = 1.1,
  dash: number[] = [4, 3]
) => {
  ctx.save();
  ctx.setLineDash(dash);
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(0,0,0,.25)";
  ctx.lineWidth = width;
  ctx.translate(0.6, 0.8);
  ctx.stroke(path);
  ctx.translate(-0.6, -0.8);
  ctx.strokeStyle = color;
  ctx.stroke(path);
  ctx.restore();
};

const ribs = (
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  step = 4.5,
  vertical = true
) => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = shade(base, -6);
  ctx.fillRect(x, y, w, h);
  for (let p = vertical ? x : y; p < (vertical ? x + w : y + h); p += step) {
    const g = vertical
      ? ctx.createLinearGradient(p, 0, p + step, 0)
      : ctx.createLinearGradient(0, p, 0, p + step);
    g.addColorStop(0, rgba(shade(base, -22), 0.9));
    g.addColorStop(0.5, rgba(shade(base, 10), 0.9));
    g.addColorStop(1, rgba(shade(base, -22), 0.9));
    ctx.fillStyle = g;
    if (vertical) ctx.fillRect(p, y, step, h);
    else ctx.fillRect(x, p, w, step);
  }
  ctx.restore();
};

const metal = (ctx: Ctx, x: number, y: number, r: number, tone: string) => {
  const g = ctx.createRadialGradient(
    x - r * 0.35,
    y - r * 0.35,
    r * 0.1,
    x,
    y,
    r
  );
  g.addColorStop(0, "#fff8e6");
  g.addColorStop(0.35, tone);
  g.addColorStop(1, shade(tone, -30));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

const tube = (ctx: Ctx, path: Path2D, color: string, w: number) => {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0,0,0,.28)";
  ctx.lineWidth = w + 1.5;
  ctx.translate(0.8, 1.4);
  ctx.stroke(path);
  ctx.translate(-0.8, -1.4);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke(path);
  ctx.strokeStyle = "rgba(255,255,255,.35)";
  ctx.lineWidth = w * 0.3;
  ctx.translate(-w * 0.18, -w * 0.18);
  ctx.stroke(path);
  ctx.restore();
};

// --- patterns (painted into the fabric before texture and light) ------------

const paintPattern = (
  ctx: Ctx,
  it: OutfitItem,
  w: number,
  h: number,
  palette: string[]
) => {
  const p = it.patternColor.hex;
  const dark = shade(it.color.hex, -14);
  ctx.save();
  const tile = (
    tw: number,
    th: number,
    draw: (x: number, y: number) => void
  ) => {
    for (let y = -th; y < h + th; y += th)
      for (let x = -tw; x < w + tw; x += tw) draw(x, y);
  };
  switch (it.pattern) {
    case "nadelstreifen":
      ctx.fillStyle = rgba(p, 0.85);
      tile(14, h + 14, (x) => ctx.fillRect(x + 6.4, 0, 1.1, h));
      break;
    case "breton":
      ctx.fillStyle = p;
      tile(w + 18, 18, (_, y) => ctx.fillRect(0, y, w, 6));
      break;
    case "hahnentritt":
      ctx.fillStyle = p;
      tile(16, 16, (x, y) => {
        ctx.beginPath();
        ctx.rect(x, y, 8, 8);
        ctx.moveTo(x + 8, y + 8);
        ctx.lineTo(x + 16, y + 16);
        ctx.lineTo(x + 8, y + 16);
        ctx.moveTo(x, y + 8);
        ctx.lineTo(x + 8, y + 16);
        ctx.lineTo(x + 8, y + 8);
        ctx.moveTo(x + 8, y);
        ctx.lineTo(x + 16, y + 8);
        ctx.lineTo(x + 16, y);
        ctx.fill();
      });
      break;
    case "glencheck":
      tile(28, 28, (x, y) => {
        ctx.fillStyle = rgba(p, 0.4);
        ctx.fillRect(x, y, 2, 28);
        ctx.fillRect(x + 5, y, 1, 28);
        ctx.fillRect(x, y, 28, 2);
        ctx.fillRect(x, y + 5, 28, 1);
        ctx.fillStyle = rgba(dark, 0.3);
        ctx.fillRect(x + 14, y, 6, 28);
        ctx.fillRect(x, y + 14, 28, 6);
      });
      break;
    case "argyle":
      tile(32, 44, (x, y) => {
        ctx.fillStyle = rgba(p, 0.8);
        ctx.beginPath();
        ctx.moveTo(x + 16, y);
        ctx.lineTo(x + 32, y + 22);
        ctx.lineTo(x + 16, y + 44);
        ctx.lineTo(x, y + 22);
        ctx.fill();
      });
      break;
    case "zopfstrick":
      ctx.strokeStyle = rgba(dark, 0.6);
      ctx.lineWidth = 3.4;
      tile(22, 30, (x, y) => {
        ctx.beginPath();
        ctx.moveTo(x + 5, y);
        ctx.bezierCurveTo(x + 17, y + 8, x + 17, y + 22, x + 5, y + 30);
        ctx.moveTo(x + 17, y);
        ctx.bezierCurveTo(x + 5, y + 8, x + 5, y + 22, x + 17, y + 30);
        ctx.stroke();
      });
      break;
    case "colorblock":
      ctx.fillStyle = p;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);
      ctx.fillStyle = shade(p, -20);
      ctx.fillRect(0, h * 0.5, w, h * 0.05);
      break;
    case "camo": {
      const r = createRng(7);
      for (let i = 0; i < (w * h) / 900; i++) {
        ctx.fillStyle = i % 2 ? dark : rgba(p, 0.75);
        ctx.beginPath();
        ctx.ellipse(
          r() * w,
          r() * h,
          8 + r() * 12,
          4 + r() * 7,
          r() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      break;
    }
    case "schachbrett":
      ctx.fillStyle = p;
      tile(16, 16, (x, y) => {
        ctx.fillRect(x, y, 8, 8);
        ctx.fillRect(x + 8, y + 8, 8, 8);
      });
      break;
    case "seitenstreifen":
      ctx.fillStyle = p;
      ctx.fillRect(w * 0.06, 0, w * 0.035, h);
      ctx.fillRect(w * 0.905, 0, w * 0.035, h);
      break;
    case "grafik":
      ctx.strokeStyle = p;
      ctx.fillStyle = p;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.48, w * 0.13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w / 2 - w * 0.09, h * 0.48);
      ctx.lineTo(w / 2 + w * 0.09, h * 0.48);
      ctx.moveTo(w / 2, h * 0.48 - w * 0.09);
      ctx.lineTo(w / 2, h * 0.48 + w * 0.09);
      ctx.stroke();
      ctx.fillRect(w / 2 - w * 0.16, h * 0.48 + w * 0.17, w * 0.32, 7);
      break;
    case "siebziger-streifen":
      [palette[1], palette[2], palette[3]].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, h * 0.42 + i * 12, w, 10);
      });
      break;
    case "wellen":
      ctx.strokeStyle = p;
      ctx.lineWidth = 3.5;
      tile(40, 22, (x, y) => {
        ctx.beginPath();
        ctx.moveTo(x, y + 11);
        ctx.quadraticCurveTo(x + 10, y, x + 20, y + 11);
        ctx.quadraticCurveTo(x + 30, y + 22, x + 40, y + 11);
        ctx.stroke();
      });
      break;
    case "punkte":
      ctx.fillStyle = p;
      tile(16, 16, (x, y) => {
        ctx.beginPath();
        ctx.arc(x + 4, y + 4, 2.6, 0, Math.PI * 2);
        ctx.arc(x + 12, y + 12, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
  }
  ctx.restore();
};

// --- the fabric pass: colour, pattern, texture, light, folds ---------------

type Piece = {
  path: Path2D;
  w: number;
  h: number;
  fabric: Fabric;
  folds: number;
};

const textureCache = new Map<Fabric, Canvas>();
const textureOf = (kind: Fabric) => {
  if (!textureCache.has(kind))
    textureCache.set(kind, fabricTexture(kind, createRng(kind.length * 977)));
  return textureCache.get(kind)!;
};

const fabricPass = (
  ctx: Ctx,
  k: number,
  piece: Piece,
  it: OutfitItem,
  palette: string[],
  rng: Rng,
  color = it.color.hex
) => {
  const { path, w, h } = piece;
  // drop shadow onto the surface
  ctx.save();
  ctx.shadowColor = "rgba(20,14,8,.42)";
  ctx.shadowBlur = 22 * k;
  ctx.shadowOffsetX = 5 * k;
  ctx.shadowOffsetY = 9 * k;
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.restore();

  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = color;
  ctx.fillRect(-10, -10, w + 20, h + 20);
  if (color === it.color.hex) paintPattern(ctx, it, w, h, palette);

  // denim wash: lighter where the fabric wears (thighs, knees)
  if (piece.fabric === "denim") {
    const fade = (x: number, y: number, rx: number, ry: number, a: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
    };
    fade(w * 0.3, h * 0.33, 46, 70, 0.2);
    fade(w * 0.7, h * 0.33, 46, 70, 0.2);
    fade(w * 0.3, h * 0.62, 30, 34, 0.12);
    fade(w * 0.7, h * 0.62, 30, 34, 0.12);
  }

  // fabric texture
  const pat = ctx.createPattern(textureOf(piece.fabric), "repeat")!;
  const tScale =
    piece.fabric === "knit" ? 0.55 : piece.fabric === "denim" ? 0.42 : 0.5;
  pat.setTransform(new DOMMatrix().scaleSelf(tScale, tScale));
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = piece.fabric === "leather" ? 0.5 : 0.8;
  ctx.fillStyle = pat;
  ctx.fillRect(-10, -10, w + 20, h + 20);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";

  // key light from top left
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "rgba(255,250,240,.18)");
  g.addColorStop(0.55, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(0,0,0,.24)");
  ctx.fillStyle = g;
  ctx.fillRect(-10, -10, w + 20, h + 20);

  // volume: fabric lies higher in the middle than at the edges
  const vol = ctx.createRadialGradient(
    w * 0.45,
    h * 0.42,
    Math.min(w, h) * 0.1,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.7
  );
  vol.addColorStop(0, "rgba(255,255,255,.10)");
  vol.addColorStop(1, "rgba(0,0,0,.16)");
  ctx.fillStyle = vol;
  ctx.fillRect(-10, -10, w + 20, h + 20);

  // folds: soft dark creases with a light ridge next to them
  for (let i = 0; i < piece.folds; i++) {
    const x1 = rng() * w;
    const y1 = rng() * h;
    const ang =
      (rng() - 0.5) * 1.2 +
      (piece.fabric === "denim" ? Math.PI / 2 : rng() * Math.PI);
    const len = (0.1 + rng() * 0.2) * Math.max(w, h);
    const x2 = x1 + Math.cos(ang) * len;
    const y2 = y1 + Math.sin(ang) * len;
    const cx = (x1 + x2) / 2 + (rng() - 0.5) * len * 0.6;
    const cy = (y1 + y2) / 2 + (rng() - 0.5) * len * 0.6;
    const wdt = 5 + rng() * 7;
    const crease = () => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.lineWidth = wdt;
      ctx.stroke();
    };
    soft(ctx, k, 13, "rgba(0,0,0,.26)", crease);
    ctx.save();
    ctx.translate(wdt * 0.9, -wdt * 0.6);
    soft(ctx, k, 12, "rgba(255,255,255,.14)", crease);
    ctx.restore();
  }

  // ambient occlusion along the inside edge
  soft(ctx, k, 14, "rgba(0,0,0,.45)", () => {
    ctx.lineWidth = 10;
    ctx.stroke(path);
  });
  ctx.restore();
};

// --- garments ----------------------------------------------------------------

type Draw = (
  ctx: Ctx,
  k: number,
  it: OutfitItem,
  palette: string[],
  rng: Rng
) => void;

const hoodie: Draw = (ctx, k, it, palette, rng) => {
  const body = new Path2D(
    "M95 52L205 52L268 88L298 232L258 244L236 134L236 268L64 268L64 134L42 244L2 232L32 88Z"
  );
  const fab = fabricFor(it);
  fabricPass(
    ctx,
    k,
    { path: body, w: 300, h: 270, fabric: fab, folds: 9 },
    it,
    palette,
    rng
  );
  const thread = threadFor(it.color.hex);
  ribs(ctx, 64, 252, 172, 17, it.color.hex);
  for (const cuff of [
    "M2 232L42 244L45 230L6 218Z",
    "M298 232L258 244L255 230L294 218Z",
  ]) {
    const p = new Path2D(cuff);
    ctx.save();
    ctx.clip(p);
    ribs(ctx, -10, 200, 320, 60, it.color.hex, 4, false);
    ctx.restore();
  }
  stitch(ctx, new Path2D("M64 251H236"), thread);
  if (/zip/i.test(it.cut)) {
    ctx.fillStyle = shade(it.color.hex, -30);
    ctx.fillRect(147, 74, 6, 178);
    for (let y = 76; y < 250; y += 3.2) {
      ctx.fillStyle = y % 6.4 < 3.2 ? "#c9c6bd" : "#8d8a82";
      ctx.fillRect(146, y, 8, 1.8);
    }
    metal(ctx, 150, 82, 4.5, "#c9c6bd");
    ctx.fillStyle = "#a9a59c";
    ctx.fillRect(147.5, 84, 5, 16);
  } else {
    const pocket = new Path2D("M100 188H200L214 246H86Z");
    soft(ctx, k, 6, "rgba(0,0,0,.35)", () => {
      ctx.lineWidth = 3;
      ctx.stroke(new Path2D("M100 189H200"));
    });
    stitch(ctx, new Path2D("M102 191H198L211 244M102 191L89 244"), thread);
    ctx.save();
    ctx.strokeStyle = rgba(shade(it.color.hex, -25), 0.6);
    ctx.lineWidth = 1.4;
    ctx.stroke(pocket);
    ctx.restore();
  }
  // hood
  const hood = new Path2D(
    "M100 54Q100 6 150 6Q200 6 200 54Q176 80 150 80Q124 80 100 54Z"
  );
  fabricPass(
    ctx,
    k,
    { path: hood, w: 200, h: 82, fabric: fab, folds: 3 },
    it,
    palette,
    rng
  );
  const inner = new Path2D(
    "M118 52Q150 30 182 52Q168 70 150 70Q132 70 118 52Z"
  );
  ctx.save();
  ctx.clip(inner);
  const ig = ctx.createRadialGradient(150, 46, 2, 150, 56, 36);
  ig.addColorStop(0, shade(it.color.hex, -45));
  ig.addColorStop(1, shade(it.color.hex, -22));
  ctx.fillStyle = ig;
  ctx.fillRect(110, 26, 80, 50);
  ctx.restore();
  stitch(ctx, new Path2D("M104 54Q104 10 150 10Q196 10 196 54"), thread);
  const cord =
    it.patternColor.hex === it.color.hex
      ? shade(it.color.hex, 32)
      : it.patternColor.hex;
  tube(ctx, new Path2D("M138 70Q134 96 133 120"), cord, 3.4);
  tube(ctx, new Path2D("M162 70Q167 98 168 120"), cord, 3.4);
  metal(ctx, 133, 122, 2.6, "#c9c6bd");
  metal(ctx, 168, 122, 2.6, "#c9c6bd");
};

const tshirt: Draw = (ctx, k, it, palette, rng) => {
  const body = new Path2D(
    "M72 10Q125 36 178 10L245 46L218 98L190 82L190 206L60 206L60 82L32 98L5 46Z"
  );
  fabricPass(
    ctx,
    k,
    { path: body, w: 250, h: 210, fabric: fabricFor(it), folds: 7 },
    it,
    palette,
    rng
  );
  const thread = threadFor(it.color.hex);
  const ringer = it.pattern === "ringer";
  const collarColor = ringer ? it.patternColor.hex : shade(it.color.hex, -6);
  const collar = new Path2D("M72 10Q125 46 178 10");
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(0,0,0,.25)";
  ctx.lineWidth = 9;
  ctx.translate(0, 2);
  ctx.stroke(collar);
  ctx.restore();
  tube(ctx, collar, collarColor, 7);
  if (ringer) {
    tube(ctx, new Path2D("M33 96L7 47"), collarColor, 6);
    tube(ctx, new Path2D("M217 96L243 47"), collarColor, 6);
  }
  stitch(ctx, new Path2D("M62 198H188"), thread);
  stitch(ctx, new Path2D("M36 91L10 46M214 91L240 46"), thread);
  if (/pocket/i.test(it.cut)) {
    const p = new Path2D("M140 70H170V104H140Z");
    soft(ctx, k, 4, "rgba(0,0,0,.3)", () => {
      ctx.lineWidth = 2;
      ctx.stroke(p);
    });
    stitch(ctx, p, thread);
  }
};

const jeansDraw: Draw = (ctx, k, it, palette, rng) => {
  const wide = /baggy|wide|flare|boot|relaxed|carpenter/i.test(it.cut);
  const legs = new Path2D(
    wide
      ? "M20 24L200 24L218 312L124 312L110 124L96 312L2 312Z"
      : "M22 24L198 24L204 312L126 312L110 124L94 312L16 312Z"
  );
  fabricPass(
    ctx,
    k,
    { path: legs, w: 220, h: 314, fabric: "denim", folds: 10 },
    it,
    palette,
    rng
  );
  const band = new Path2D("M20 2H200V26H20Z");
  fabricPass(
    ctx,
    k,
    { path: band, w: 220, h: 28, fabric: "denim", folds: 0 },
    it,
    palette,
    rng,
    shade(it.color.hex, -4)
  );
  const thread = "#c98a3a";
  stitch(ctx, new Path2D("M22 6H198M22 22H198"), thread, 1.3);
  stitch(ctx, new Path2D("M110 26V96Q110 112 96 112M118 26V100"), thread, 1.3);
  stitch(
    ctx,
    new Path2D("M36 30Q40 64 74 66M184 30Q180 64 146 66"),
    thread,
    1.3
  );
  stitch(
    ctx,
    new Path2D("M39 30Q43 60 74 62M181 30Q177 60 146 62"),
    thread,
    1.3
  );
  // whiskers
  for (const [x, dir] of [
    [92, -1],
    [128, 1],
  ] as const)
    for (let i = 0; i < 4; i++)
      soft(ctx, k, 4, "rgba(255,255,255,.28)", () => {
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, 70 + i * 8);
        ctx.quadraticCurveTo(
          x + dir * 20,
          66 + i * 9,
          x + dir * 42,
          72 + i * 11
        );
        ctx.stroke();
      });
  // belt loops, button, rivets
  for (const x of [30, 70, 150, 190]) {
    ctx.fillStyle = shade(it.color.hex, -8);
    ctx.fillRect(x - 3, 0, 6, 28);
    stitch(
      ctx,
      new Path2D(`M${x - 2} 2V26M${x + 2} 2V26`),
      thread,
      0.8,
      [2, 2]
    );
  }
  metal(ctx, 110, 14, 6, "#b07a3e");
  metal(ctx, 74, 66, 2.6, "#b07a3e");
  metal(ctx, 146, 66, 2.6, "#b07a3e");
  stitch(
    ctx,
    new Path2D(wide ? "M4 304H122M126 304H216" : "M18 304H124M128 304H202"),
    thread,
    1.3
  );
  if (/carpenter/i.test(it.cut)) {
    const p = new Path2D("M160 140H174V210H160Z");
    soft(ctx, k, 4, "rgba(0,0,0,.35)", () => {
      ctx.lineWidth = 2;
      ctx.stroke(p);
    });
    stitch(ctx, p, thread);
  }
};

const joggerDraw: Draw = (ctx, k, it, palette, rng) => {
  const legs = new Path2D(
    "M26 24L194 24L200 284L130 288L110 124L90 288L20 284Z"
  );
  const fab = fabricFor(it);
  fabricPass(
    ctx,
    k,
    { path: legs, w: 220, h: 310, fabric: fab, folds: 11 },
    it,
    palette,
    rng
  );
  const thread = threadFor(it.color.hex);
  for (const [x, y, w, h] of [
    [22, 2, 176, 26],
    [20, 282, 72, 26],
    [128, 282, 72, 26],
  ]) {
    soft(ctx, k, 10, "rgba(0,0,0,.35)", () => ctx.fillRect(x, y + 3, w, h));
    ribs(ctx, x, y, w, h, it.color.hex, 4, w < 100);
  }
  const cord = shade(it.color.hex, luminance(it.color.hex) > 0.4 ? -30 : 35);
  tube(ctx, new Path2D("M102 24Q96 58 88 70"), cord, 3);
  tube(ctx, new Path2D("M118 24Q124 58 132 70"), cord, 3);
  stitch(ctx, new Path2D("M110 28V118"), thread);
  if (/cargo/i.test(it.cut)) {
    const p = new Path2D("M150 150H190V196H150Z");
    fabricPass(
      ctx,
      k,
      { path: p, w: 200, h: 200, fabric: fab, folds: 1 },
      it,
      palette,
      rng
    );
    stitch(ctx, new Path2D("M152 160H188"), thread);
    metal(ctx, 170, 156, 2.4, "#3b3b3b");
  }
};

const shoeDraw: Draw = (ctx, k, it, palette, rng) => {
  const high = /high/i.test(it.cut);
  const loafer = /loafer|boat|derby/i.test(it.cut);
  const upper = new Path2D(
    loafer
      ? "M12 74C12 52 20 40 36 40C60 40 80 30 110 30C150 30 186 44 200 62L200 74Z"
      : high
        ? "M14 74L14 14C14 8 20 6 28 6L58 6C64 6 66 10 68 14C80 26 110 34 148 42C176 48 196 56 200 66L200 74Z"
        : "M12 74L12 46C12 34 18 28 30 28C38 28 44 34 52 34C58 34 62 22 70 18C76 15 82 18 84 24C100 30 124 36 148 42C176 48 196 56 200 66L200 74Z"
  );
  const fab = fabricFor(it);
  fabricPass(
    ctx,
    k,
    { path: upper, w: 210, h: 80, fabric: fab, folds: 2 },
    it,
    palette,
    rng
  );
  // leather sheen
  if (fab === "leather")
    soft(ctx, k, 7, "rgba(255,255,255,.45)", () => {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(140, 34);
      ctx.quadraticCurveTo(170, 42, 186, 58);
      ctx.stroke();
    });
  // sole
  const soleColor = loafer ? shade(it.color.hex, -30) : "#f1ede4";
  const sole = new Path2D(
    `M8 ${70}H202Q206 ${70} 206 ${76}V${loafer ? 80 : 84}Q206 ${loafer ? 86 : 90} 198 ${loafer ? 86 : 90}H14Q6 ${loafer ? 86 : 90} 6 ${loafer ? 80 : 84}V76Q6 70 8 70Z`
  );
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.4)";
  ctx.shadowBlur = 10 * k;
  ctx.shadowOffsetY = 4 * k;
  const sg = ctx.createLinearGradient(0, 70, 0, 90);
  sg.addColorStop(0, shade(soleColor, 6));
  sg.addColorStop(1, shade(soleColor, -14));
  ctx.fillStyle = sg;
  ctx.fill(sole);
  ctx.restore();
  if (!loafer) {
    ctx.strokeStyle = rgba(shade(soleColor, -25), 0.6);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let x = 10; x < 204; x += 5) {
      ctx.moveTo(x, 80);
      ctx.lineTo(x, 89);
    }
    ctx.stroke();
  }
  const thread = threadFor(it.color.hex);
  if (loafer) {
    // apron (moc stitch) and penny strap
    stitch(
      ctx,
      new Path2D("M70 44C90 34 130 32 160 42C150 54 110 56 80 52"),
      thread,
      1.1,
      [3, 2]
    );
    const strap =
      it.patternColor.hex === it.color.hex
        ? shade(it.color.hex, -22)
        : it.patternColor.hex;
    tube(ctx, new Path2D("M60 50Q90 44 120 48"), strap, 5);
    stitch(ctx, new Path2D("M14 70C16 54 24 46 38 46"), thread, 1, [3, 2]);
  } else {
    // heel counter, toe cap and collar padding
    const heel = new Path2D(
      high
        ? "M14 74L14 36C26 34 36 44 40 74Z"
        : "M12 74L12 46C24 44 34 54 38 74Z"
    );
    ctx.save();
    ctx.clip(upper);
    ctx.fillStyle = rgba(shade(it.color.hex, -18), 0.5);
    ctx.fill(heel);
    const toe = new Path2D(
      "M150 74C152 58 160 46 168 46C184 50 198 58 200 66L200 74Z"
    );
    ctx.fillStyle = rgba(shade(it.color.hex, 8), 0.35);
    ctx.fill(toe);
    ctx.restore();
    stitch(ctx, heel, thread, 0.9, [2.5, 2]);
    stitch(
      ctx,
      new Path2D("M150 72C152 58 160 48 168 47"),
      thread,
      0.9,
      [2.5, 2]
    );
    stitch(
      ctx,
      new Path2D(
        high
          ? "M18 70L18 16C18 12 22 10 28 10L58 10"
          : "M16 70L16 46C16 36 22 32 30 32C38 32 44 38 52 38"
      ),
      thread,
      0.9,
      [3, 2]
    );
    // laces from the tongue down towards the toe
    const lace =
      luminance(it.color.hex) < 0.08 || luminance(it.color.hex) > 0.6
        ? "#f6f4ef"
        : "#ffffff";
    const n = high ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = (high ? 72 : 82) + t * (high ? 64 : 52);
      const y = (high ? 20 : 28) + t * (high ? 20 : 12);
      metal(ctx, x - 4, y - 3, 1.8, "#9a968e");
      metal(ctx, x + 5, y + 5, 1.8, "#9a968e");
      tube(ctx, new Path2D(`M${x - 4} ${y - 3}L${x + 5} ${y + 5}`), lace, 2.4);
      if (i > 0)
        tube(
          ctx,
          new Path2D(`M${x - 4} ${y + 5}L${x + 3} ${y - 4}`),
          lace,
          2.2
        );
    }
    if (it.pattern === "seitenstreifen" || it.pattern === "colorblock") {
      ctx.save();
      ctx.clip(upper);
      ctx.fillStyle = it.patternColor.hex;
      if (it.pattern === "colorblock") ctx.fillRect(0, 52, 210, 20);
      else {
        ctx.beginPath();
        ctx.moveTo(70, 70);
        ctx.quadraticCurveTo(110, 40, 160, 48);
        ctx.lineTo(166, 56);
        ctx.quadraticCurveTo(116, 52, 84, 70);
        ctx.fill();
      }
      ctx.restore();
    }
  }
};

const beanieDraw: Draw = (ctx, k, it, palette, rng) => {
  const pom = /pom/i.test(it.cut);
  const short = /short|watch/i.test(it.cut);
  const top = short ? 34 : 14;
  const dome = new Path2D(`M10 104Q10 ${top} 75 ${top}Q140 ${top} 140 104Z`);
  if (pom) {
    const pc =
      it.patternColor.hex === it.color.hex
        ? shade(it.color.hex, 18)
        : it.patternColor.hex;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.35)";
    ctx.shadowBlur = 12 * k;
    ctx.shadowOffsetY = 4 * k;
    ctx.fillStyle = pc;
    ctx.beginPath();
    ctx.arc(75, top - 2, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.lineCap = "round";
    for (let i = 0; i < 260; i++) {
      const a = rng() * Math.PI * 2;
      const r = rng() * 17;
      const x = 75 + Math.cos(a) * r;
      const y = top - 2 + Math.sin(a) * r;
      ctx.strokeStyle = rgba(shade(pc, (rng() - 0.5) * 40), 0.8);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4);
      ctx.stroke();
    }
  }
  fabricPass(
    ctx,
    k,
    { path: dome, w: 150, h: 110, fabric: "knit", folds: 2 },
    it,
    palette,
    rng
  );
  // crown gathering lines
  ctx.strokeStyle = rgba(shade(it.color.hex, -25), 0.35);
  ctx.lineWidth = 1;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(75 + i * 3, top + 2);
    ctx.quadraticCurveTo(75 + i * 14, top + 30, 75 + i * 20, 74);
    ctx.stroke();
  }
  soft(ctx, k, 10, "rgba(0,0,0,.45)", () => ctx.fillRect(4, 76, 142, 34));
  ribs(ctx, 4, 74, 142, 34, it.color.hex, 5);
  ctx.save();
  ctx.beginPath();
  ctx.rect(4, 74, 142, 34);
  ctx.clip();
  const cg = ctx.createLinearGradient(0, 74, 0, 108);
  cg.addColorStop(0, "rgba(255,255,255,.18)");
  cg.addColorStop(1, "rgba(0,0,0,.25)");
  ctx.fillStyle = cg;
  ctx.fillRect(4, 74, 142, 34);
  ctx.restore();
};

// --- surfaces ----------------------------------------------------------------

const surface = (ctx: Ctx, style: Outfit["style"], rng: Rng) => {
  const W = PHOTO_W;
  const H = PHOTO_H;
  if (style === "retro") {
    // warm wooden floorboards
    const planks = 6;
    const pw = W / planks;
    for (let i = 0; i < planks; i++) {
      const base = hslToHex(26 + rng() * 8, 38 + rng() * 10, 36 + rng() * 9);
      ctx.fillStyle = base;
      ctx.fillRect(i * pw, 0, pw, H);
      ctx.strokeStyle = rgba(shade(base, -14), 0.55);
      for (let g = 0; g < 26; g++) {
        const x0 = i * pw + rng() * pw;
        ctx.lineWidth = 0.6 + rng() * 1.6;
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        for (let y = 0; y <= H; y += 40)
          ctx.lineTo(x0 + Math.sin(y / 120 + g) * 5, y);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(0,0,0,.45)";
      ctx.fillRect(i * pw - 1.5, 0, 3, H);
    }
  } else if (style === "streetwear") {
    ctx.fillStyle = "#a9a8a3";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "overlay";
    ctx.drawImage(lowFreq(rng, W, 14, 30, H), 0, 0);
    ctx.globalAlpha = 0.6;
    ctx.drawImage(lowFreq(rng, W, 48, 22, H), 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = rng() < 0.5 ? "rgba(0,0,0,.25)" : "rgba(255,255,255,.3)";
      ctx.fillRect(rng() * W, rng() * H, 1 + rng() * 2, 1 + rng() * 2);
    }
  } else {
    // linen
    ctx.fillStyle = "#e6dfd0";
    ctx.fillRect(0, 0, W, H);
    const weave = ctx.createPattern(fabricTexture("canvas", rng), "repeat")!;
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = weave;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.drawImage(lowFreq(rng, W, 10, 14, H), 0, 0);
    ctx.globalCompositeOperation = "source-over";
  }
};

const finish = (ctx: Ctx, style: Outfit["style"], rng: Rng) => {
  const W = PHOTO_W;
  const H = PHOTO_H;
  // soft window light + vignette
  const v = ctx.createRadialGradient(
    W * 0.35,
    H * 0.3,
    W * 0.15,
    W * 0.5,
    H * 0.5,
    W * 0.95
  );
  v.addColorStop(0, "rgba(255,248,235,.10)");
  v.addColorStop(0.6, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,.32)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  // colour grade
  ctx.globalCompositeOperation = "soft-light";
  ctx.fillStyle =
    style === "retro"
      ? "rgba(255,170,90,.22)"
      : style === "streetwear"
        ? "rgba(120,140,170,.16)"
        : "rgba(255,225,190,.14)";
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
  // film grain
  const grain = newCanvas(256, 256);
  const g = grain.getContext("2d")!;
  const img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 128 + (rng() - 0.5) * (style === "retro" ? 90 : 55);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = ctx.createPattern(grain, "repeat")!;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
};

// --- jackets, bags, accessories ---------------------------------------------------

const MATERIAL_FABRIC: Record<string, Fabric> = {
  leder: "leather",
  wildleder: "suede",
  nylon: "nylon",
  satin: "nylon",
  denim: "denim",
  cord: "canvas",
  canvas: "canvas",
  wolle_tuch: "wool",
  tweed: "wool",
  kaschmir: "knit",
  strick: "knit",
  flanell: "wool",
  sweat: "fleece",
  kunstfell: "fleece",
};

const fabricOfExtra = (e: ExtraItem): Fabric => {
  const m = e.features.find((f) => MATERIAL_FABRIC[f]);
  if (m) return MATERIAL_FABRIC[m];
  if (
    [
      "puffer",
      "bomber",
      "trackjacke",
      "windbreaker",
      "crossbody",
      "guerteltasche",
      "rucksack",
    ].includes(e.id)
  )
    return "nylon";
  if (["guertel", "handschuhe", "aktentasche"].includes(e.id)) return "leather";
  if (["schal", "socken"].includes(e.id)) return "knit";
  return e.category === "tasche" ? "canvas" : "wool";
};

/** Draw one extra from its shared shape parts, with fabric, light and folds. */
const drawExtra = (
  ctx: Ctx,
  k: number,
  e: ExtraItem,
  parts: ShapePart[],
  palette: string[],
  rng: Rng,
  box: number
) => {
  const fake: OutfitItem = {
    garment: "hoodie",
    cut: e.label,
    color: e.color,
    pattern: "uni",
    patternColor: e.color,
  };
  const fab = fabricOfExtra(e);
  const lining = palette[2] ?? "#888888";
  const metalTone = ["Gold"].includes(e.color.name) ? "#d4b15a" : "#c9c6bd";
  for (const p of parts) {
    const path = new Path2D(p.d);
    switch (p.role) {
      case "body":
        fabricPass(
          ctx,
          k,
          {
            path,
            w: box,
            h: box,
            fabric: fab,
            folds: e.category === "jacke" ? 6 : 1,
          },
          fake,
          palette,
          rng
        );
        if (fab === "leather")
          soft(ctx, k, 9, "rgba(255,255,255,.35)", () => {
            ctx.lineWidth = 5;
            ctx.stroke(path);
          });
        break;
      case "fur": {
        fabricPass(
          ctx,
          k,
          { path, w: box, h: box, fabric: "fleece", folds: 0 },
          fake,
          palette,
          rng,
          shade(e.color.hex, 14)
        );
        ctx.save();
        ctx.clip(path);
        ctx.strokeStyle = rgba(shade(e.color.hex, 30), 0.5);
        ctx.lineWidth = 0.8;
        for (let n = 0; n < 500; n++) {
          const x = rng() * box;
          const y = rng() * box;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + (rng() - 0.5) * 5, y + (rng() - 0.5) * 5);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case "lining":
        fabricPass(
          ctx,
          k,
          { path, w: box, h: box, fabric: "jersey", folds: 0 },
          fake,
          palette,
          rng,
          lining
        );
        break;
      case "detail":
        fabricPass(
          ctx,
          k,
          { path, w: box, h: box, fabric: fab, folds: 0 },
          fake,
          palette,
          rng,
          shade(e.color.hex, -10)
        );
        break;
      case "metal": {
        ctx.save();
        const g = ctx.createLinearGradient(0, 0, box, box);
        g.addColorStop(0, "#fffaf0");
        g.addColorStop(0.4, metalTone);
        g.addColorStop(1, shade(metalTone, -35));
        ctx.fillStyle = g;
        ctx.shadowColor = "rgba(0,0,0,.35)";
        ctx.shadowBlur = 3 * k;
        ctx.shadowOffsetY = 1 * k;
        ctx.fill(path);
        ctx.restore();
        break;
      }
      default:
        ctx.save();
        ctx.strokeStyle = shade(
          e.color.hex,
          luminance(e.color.hex) < 0.08 ? 35 : -35
        );
        ctx.lineWidth = p.width ?? 1.5;
        ctx.lineCap = "round";
        ctx.stroke(path);
        ctx.restore();
    }
  }
};

// --- composition ---------------------------------------------------------------

const place = (
  ctx: Ctx,
  draw: Draw,
  it: OutfitItem,
  palette: string[],
  rng: Rng,
  x: number,
  y: number,
  scale: number,
  rot = 0,
  w = 0,
  h = 0,
  after?: (ctx: Ctx, k: number) => void
) => {
  ctx.save();
  ctx.translate((x + w / 2) * U, (y + h / 2) * U);
  ctx.rotate(rot);
  ctx.scale(U * scale, U * scale);
  ctx.translate(-w / 2, -h / 2);
  draw(ctx, U * scale, it, palette, rng);
  after?.(ctx, U * scale);
  ctx.restore();
};

// --- logo prints -----------------------------------------------------------------

/** Images of the logo, each already coloured for the surface it lands on. */
export type Prints = {
  hoodie?: CanvasImageSource;
  tshirt?: CanvasImageSource;
  jogger?: CanvasImageSource;
  muetze?: CanvasImageSource; // printed on the woven label
  labelColor?: string;
};

type Spot = { x: number; y: number; w: number; h: number };

// where the print sits on each garment (local garment units, logo ratio 5:3)
const spotFor = (g: keyof Omit<Prints, "labelColor">, it: OutfitItem): Spot => {
  switch (g) {
    case "hoodie":
      return /zip/i.test(it.cut)
        ? { x: 166, y: 100, w: 60, h: 36 }
        : { x: 92, y: 98, w: 116, h: 70 };
    case "tshirt":
      return { x: 130, y: 52, w: 60, h: 36 };
    case "jogger":
      return { x: 142, y: 56, w: 50, h: 30 };
    case "muetze":
      return { x: 50, y: 80, w: 50, h: 24 };
  }
};

const applyPrint = (
  ctx: Ctx,
  img: CanvasImageSource,
  spot: Spot,
  fabric: Fabric,
  label?: string
) => {
  ctx.save();
  if (label) {
    // woven label sewn onto the cuff
    ctx.shadowColor = "rgba(0,0,0,.35)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    ctx.fillStyle = label;
    ctx.fillRect(spot.x, spot.y, spot.w, spot.h);
    ctx.shadowColor = "transparent";
    stitch(
      ctx,
      new Path2D(
        `M${spot.x + 2} ${spot.y + 2}h${spot.w - 4}v${spot.h - 4}h${-(spot.w - 4)}Z`
      ),
      threadFor(label),
      0.7,
      [1.5, 1.5]
    );
  }
  ctx.globalAlpha = label ? 1 : 0.93;
  // keep the logo's 5:3 shape inside the spot
  const ratio = 600 / 360;
  const w = Math.min(spot.w, spot.h * ratio);
  const h = w / ratio;
  ctx.drawImage(
    img,
    spot.x + (spot.w - w) / 2,
    spot.y + (spot.h - h) / 2,
    w,
    h
  );
  ctx.globalAlpha = 1;
  // the fabric shows through the print
  ctx.beginPath();
  ctx.rect(spot.x, spot.y, spot.w, spot.h);
  ctx.clip();
  const pat = ctx.createPattern(
    textureOf(label ? "canvas" : fabric),
    "repeat"
  )!;
  pat.setTransform(new DOMMatrix().scaleSelf(0.5, 0.5));
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = label ? 0.35 : 0.45;
  ctx.fillStyle = pat;
  ctx.fillRect(spot.x, spot.y, spot.w, spot.h);
  ctx.restore();
};

const printer =
  (
    prints: Prints | undefined,
    g: keyof Omit<Prints, "labelColor">,
    it: OutfitItem
  ) =>
  (ctx: Ctx) => {
    const img = prints?.[g];
    if (!img) return;
    applyPrint(
      ctx,
      img,
      spotFor(g, it),
      fabricFor(it),
      g === "muetze" ? (prints.labelColor ?? "#f4f1ea") : undefined
    );
  };

/** Paint the outfit onto a canvas of PHOTO_W x PHOTO_H. */
export const renderOutfitPhoto = (
  canvas: HTMLCanvasElement,
  outfit: Outfit,
  prints?: Prints
) => {
  canvas.width = PHOTO_W;
  canvas.height = PHOTO_H;
  const ctx = canvas.getContext("2d")!;
  const rng = createRng(outfit.seed ^ 0x5eed);
  const it = outfit.items;
  const palette = outfit.palette.map((c) => c.hex);
  const tilt = () => (rng() - 0.5) * 0.08;
  surface(ctx, outfit.style, rng);
  const left = (PHOTO_W / U - 640) / 2;
  place(
    ctx,
    outfit.bottom === "jeans" ? jeansDraw : joggerDraw,
    it[outfit.bottom],
    palette,
    rng,
    left + 70,
    420,
    1.12,
    tilt(),
    220,
    314,
    outfit.bottom === "jogger"
      ? printer(prints, "jogger", it.jogger)
      : undefined
  );
  const hoodieRot = tilt();
  place(
    ctx,
    hoodie,
    it.hoodie,
    palette,
    rng,
    left + 18,
    96,
    1.04,
    hoodieRot,
    300,
    270,
    printer(prints, "hoodie", it.hoodie)
  );
  // jacket worn open over the hoodie, same position and tilt
  const jacket = outfit.extras?.find((e) => e.category === "jacke");
  if (jacket)
    place(
      ctx,
      (c, k) => drawExtra(c, k, jacket, jacketParts(jacket), palette, rng, 300),
      it.hoodie,
      palette,
      rng,
      left + 18,
      96,
      1.04,
      hoodieRot,
      300,
      270
    );
  place(
    ctx,
    tshirt,
    it.tshirt,
    palette,
    rng,
    left + 360,
    250,
    1.02,
    tilt(),
    250,
    210,
    printer(prints, "tshirt", it.tshirt)
  );
  place(
    ctx,
    beanieDraw,
    it.muetze,
    palette,
    rng,
    left + 440,
    74,
    1.05,
    tilt() * 2,
    150,
    110,
    printer(prints, "muetze", it.muetze)
  );
  place(
    ctx,
    shoeDraw,
    it.schuhe,
    palette,
    rng,
    left + 380,
    560,
    1.12,
    -0.06 + tilt(),
    210,
    92
  );
  place(
    ctx,
    shoeDraw,
    it.schuhe,
    palette,
    rng,
    left + 400,
    660,
    1.12,
    0.03 + tilt(),
    210,
    92
  );
  // bag and accessories in a row along the bottom edge
  const small = (outfit.extras ?? []).filter((e) => e.category !== "jacke");
  small.forEach((e, n) => {
    const isBag = e.category === "tasche";
    const parts = isBag ? bagParts(e) : accessoryParts(e);
    const box = isBag ? 120 : 100;
    place(
      ctx,
      (c, k) => drawExtra(c, k, e, parts, palette, rng, box),
      it.hoodie,
      palette,
      rng,
      left + 8 + n * 138,
      768,
      isBag ? 0.86 : 0.95,
      (rng() - 0.5) * 0.2,
      box,
      isBag ? 105 : 75
    );
  });
  finish(ctx, outfit.style, rng);
  return canvas;
};
