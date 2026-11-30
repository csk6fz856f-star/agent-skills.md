// Colour maths for self-invented harmonies and contrast checks.

export const hslToHex = (h: number, s: number, l: number) => {
  const sat = s / 100;
  const lig = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) =>
    lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const hex = (x: number) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`;
};

export const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
};

export const hexToHsl = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h =
    max === r
      ? (g - b) / d + (g < b ? 6 : 0)
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  h *= 60;
  return { h, s: s * 100, l: l * 100 };
};

/** WCAG relative luminance, 0 (black) .. 1 (white). */
export const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrastRatio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** Slightly darker/lighter variant, used for seams, shadows and soles. */
export const shade = (hex: string, deltaL: number) => {
  const { h, s, l } = hexToHsl(hex);
  return hslToHex(h, s, Math.max(0, Math.min(100, l + deltaL)));
};

const HUE_NAMES: [number, string][] = [
  [15, "Rot"],
  [40, "Orange"],
  [65, "Senf"],
  [90, "Limette"],
  [150, "Grün"],
  [185, "Petrol"],
  [215, "Blau"],
  [255, "Indigo"],
  [290, "Violett"],
  [330, "Beere"],
  [360, "Rot"],
];

/** German descriptive name like "Dunkles Petrol" for an invented colour. */
export const describeColor = (hex: string) => {
  const { h, s, l } = hexToHsl(hex);
  if (l > 92 && s < 40) return "Off White";
  if (s < 12) {
    if (l < 18) return "Tiefschwarz";
    if (l < 40) return "Anthrazit";
    if (l < 70) return "Steingrau";
    return l > 90 ? "Kreideweiß" : "Hellgrau";
  }
  const base = HUE_NAMES.find(([max]) => h <= max)?.[1] ?? "Rot";
  if (s < 30 && l > 60) return `Gedecktes ${base}`;
  if (l < 28) return `Dunkles ${base}`;
  if (l > 72) return `Pastell-${base}`;
  if (s > 75) return `Kräftiges ${base}`;
  return base;
};
