// 2D helpers for sewing patterns. Units: centimetres, y grows downwards.

export type Pt = { x: number; y: number };

export const pt = (x: number, y: number): Pt => ({ x, y });
export const add = (a: Pt, b: Pt): Pt => pt(a.x + b.x, a.y + b.y);
export const sub = (a: Pt, b: Pt): Pt => pt(a.x - b.x, a.y - b.y);
export const mul = (a: Pt, k: number): Pt => pt(a.x * k, a.y * k);
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a: Pt, b: Pt, t: number): Pt =>
  pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);

/** Points along a cubic Bézier, endpoints included. */
export const cubic = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, steps = 24): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    out.push(
      pt(
        u * u * u * p0.x +
          3 * u * u * t * p1.x +
          3 * u * t * t * p2.x +
          t * t * t * p3.x,
        u * u * u * p0.y +
          3 * u * u * t * p1.y +
          3 * u * t * t * p2.y +
          t * t * t * p3.y
      )
    );
  }
  return out;
};

export const line = (a: Pt, b: Pt): Pt[] => [a, b];

/** Join point lists that share endpoints (the shared point is kept once). */
export const chain = (...parts: Pt[][]): Pt[] =>
  parts.reduce<Pt[]>(
    (acc, p) => (acc.length ? acc.concat(p.slice(1)) : p.slice()),
    []
  );

export const length = (pts: Pt[]) =>
  pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1], p) : 0), 0);

/** Point at a given distance along a polyline (clamped to its ends). */
export const along = (pts: Pt[], d: number): Pt => {
  let rest = d;
  for (let i = 1; i < pts.length; i++) {
    const seg = dist(pts[i - 1], pts[i]);
    if (rest <= seg) return lerp(pts[i - 1], pts[i], seg ? rest / seg : 0);
    rest -= seg;
  }
  return pts[pts.length - 1];
};

/** Shoelace area; the sign tells the winding. */
export const signedArea = (poly: Pt[]) => {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
};

export const bbox = (pts: Pt[]) => {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
};

const intersect = (a1: Pt, a2: Pt, b1: Pt, b2: Pt): Pt | undefined => {
  const d1 = sub(a2, a1);
  const d2 = sub(b2, b1);
  const den = d1.x * d2.y - d1.y * d2.x;
  if (Math.abs(den) < 1e-9) return undefined;
  const t = ((b1.x - a1.x) * d2.y - (b1.y - a1.y) * d2.x) / den;
  return add(a1, mul(d1, t));
};

/**
 * Outline grown outward by a seam allowance that may differ per segment
 * (0 on a fold). `segAllowance[i]` belongs to the segment poly[i] -> poly[i+1].
 */
export const offsetPolygon = (poly: Pt[], segAllowance: number[]): Pt[] => {
  const n = poly.length;
  const sign = signedArea(poly) > 0 ? 1 : -1;
  const lines = poly.map((p, i) => {
    const q = poly[(i + 1) % n];
    const d = sub(q, p);
    const len = Math.hypot(d.x, d.y) || 1;
    const nrm = pt((sign * d.y) / len, (sign * -d.x) / len);
    const s = segAllowance[i] ?? 0;
    return { a: add(p, mul(nrm, s)), b: add(q, mul(nrm, s)), s };
  });
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const prev = lines[(i - 1 + n) % n];
    const cur = lines[i];
    const x = intersect(prev.a, prev.b, cur.a, cur.b);
    const limit = 3 * Math.max(prev.s, cur.s, 0.5);
    if (x && dist(x, poly[i]) <= limit) out.push(x);
    else {
      // parallel or very sharp corner: keep both offset ends (a small bevel)
      out.push(prev.b, cur.a);
    }
  }
  return out;
};

/** Remove points closer than `eps` to the previous one. */
export const dedupe = (pts: Pt[], eps = 1e-6) =>
  pts.filter((p, i) => i === 0 || dist(p, pts[i - 1]) > eps);
