// Body measurements in cm. The size table is a set of round reference values
// for an adult unisex/men's EU range, not an official standard: real bodies
// differ, so the UI also takes the user's own measurements.

export type Measurements = {
  chest: number; // Brustumfang
  waist: number; // Taillenumfang (Bundhöhe)
  hip: number; // Hüft-/Gesäßumfang
  neck: number; // Halsumfang
  shoulder: number; // Schulterbreite, Schulterpunkt zu Schulterpunkt
  backLength: number; // Rückenlänge, 7. Halswirbel bis Taille
  arm: number; // Armlänge, Schulterpunkt bis Handgelenk
  wrist: number; // Handgelenkumfang
  inseam: number; // Innenbeinlänge, Schritt bis Boden
  rise: number; // Schritthöhe (sitzend gemessen, Taille bis Sitzfläche)
  thigh: number; // Oberschenkelumfang
  knee: number; // Knieumfang
  ankle: number; // Umfang über dem Knöchel
  head: number; // Kopfumfang
};

export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

const row = (...v: number[]) => v;
const T: Record<keyof Measurements, number[]> = {
  chest: row(88, 94, 100, 106, 112, 118),
  waist: row(76, 82, 88, 94, 100, 106),
  hip: row(92, 98, 104, 110, 116, 122),
  neck: row(37, 38.5, 40, 41.5, 43, 44.5),
  shoulder: row(43, 45, 47, 49, 51, 53),
  backLength: row(44, 45, 46, 47, 47.5, 48),
  arm: row(61, 62.5, 64, 65.5, 66.5, 67.5),
  wrist: row(16, 16.5, 17, 17.5, 18, 18.5),
  inseam: row(80, 81, 82, 83, 83.5, 84),
  rise: row(25, 26, 27, 28, 29, 30),
  thigh: row(54, 57, 60, 63, 66, 69),
  knee: row(37, 38.5, 40, 41.5, 43, 44.5),
  ankle: row(23, 24, 25, 26, 27, 28),
  head: row(56, 57, 58, 59, 60, 61),
};

export const measurementsFor = (size: Size): Measurements => {
  const i = SIZES.indexOf(size);
  return Object.fromEntries(
    Object.entries(T).map(([k, v]) => [k, v[i]])
  ) as Measurements;
};

export const MEASUREMENT_LABEL: Record<keyof Measurements, string> = {
  chest: "Brustumfang",
  waist: "Taillenumfang",
  hip: "Hüftumfang",
  neck: "Halsumfang",
  shoulder: "Schulterbreite",
  backLength: "Rückenlänge",
  arm: "Armlänge",
  wrist: "Handgelenk",
  inseam: "Innenbeinlänge",
  rise: "Schritthöhe",
  thigh: "Oberschenkel",
  knee: "Knie",
  ankle: "Knöchel",
  head: "Kopfumfang",
};

/** Plausible range per measurement, to catch typos (e.g. 1000 instead of 100). */
const RANGE: Record<keyof Measurements, [number, number]> = {
  chest: [60, 170],
  waist: [50, 170],
  hip: [60, 180],
  neck: [28, 60],
  shoulder: [30, 65],
  backLength: [33, 60],
  arm: [45, 80],
  wrist: [12, 26],
  inseam: [55, 100],
  rise: [18, 40],
  thigh: [35, 95],
  knee: [28, 60],
  ankle: [17, 40],
  head: [48, 66],
};

/** Merge custom values over a size; out-of-range or missing values fall back. */
export const withCustom = (
  base: Measurements,
  custom: Partial<Record<keyof Measurements, unknown>>
) => {
  const out = { ...base };
  const rejected: (keyof Measurements)[] = [];
  for (const k of Object.keys(base) as (keyof Measurements)[]) {
    const v = Number(custom[k]);
    if (custom[k] === undefined || custom[k] === "" || custom[k] === null)
      continue;
    if (Number.isFinite(v) && v >= RANGE[k][0] && v <= RANGE[k][1]) out[k] = v;
    else rejected.push(k);
  }
  return { measurements: out, rejected };
};
