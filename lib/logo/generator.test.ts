import { describe, expect, it } from "vitest";
import { contrastRatio } from "../outfit/color";
import {
  ARCHETYPES,
  BRAND,
  generateLogo,
  renderLogoSvg,
  type LogoGround,
} from "./generator";

const GROUNDS: LogoGround[] = ["hell", "dunkel", "farbe"];

describe("logo generator", () => {
  it("puts the COLUP wordmark into every logo, on every ground", () => {
    for (let seed = 0; seed < 400; seed++) {
      const logo = generateLogo({ seed });
      for (const g of GROUNDS) {
        const svg = renderLogoSvg(logo, g);
        expect(svg).toMatch(new RegExp(`>${BRAND}<`));
        expect(svg).not.toContain("undefined");
        expect(svg).not.toContain("NaN");
      }
    }
  });

  it("covers every archetype and is reproducible from its seed", () => {
    for (const archetype of ARCHETYPES) {
      const a = generateLogo({ archetype, seed: 7, now: new Date(0) });
      expect(a.archetype).toBe(archetype);
      expect(generateLogo({ archetype, seed: 7, now: new Date(0) })).toEqual(a);
    }
  });

  it("keeps the mark readable on light and dark grounds", () => {
    for (let seed = 0; seed < 300; seed++) {
      const { colors } = generateLogo({ seed });
      expect(contrastRatio(colors.ink, colors.light)).toBeGreaterThan(4);
    }
  });

  it("gives every rendering its own ids so several logos can share a page", () => {
    const logo = generateLogo({ archetype: "varsity", seed: 3 });
    const ids = (svg: string) =>
      [...svg.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    const light = ids(renderLogoSvg(logo, "hell"));
    const dark = ids(renderLogoSvg(logo, "dunkel"));
    expect(light.length).toBeGreaterThan(0);
    expect(light.some((id) => dark.includes(id))).toBe(false);
  });
});

describe("logo prints on garments", () => {
  it("has no background, still says COLUP and stays readable on any fabric colour", () => {
    for (let seed = 0; seed < 200; seed++) {
      const logo = generateLogo({ seed });
      for (const fabric of [
        "#141414",
        "#f4f1ea",
        "#c8102e",
        "#8fb0d0",
        "#b88a5a",
      ]) {
        const svg = renderLogoSvg(logo, "hell", { onColor: fabric });
        expect(svg).toMatch(/>COLUP</);
        expect(svg).not.toMatch(/^<svg[^>]*><rect width="600"/);
        const fills = [...svg.matchAll(/fill="(#[0-9a-f]{6})"/gi)].map(
          (m) => m[1]
        );
        expect(
          Math.max(...fills.map((f) => contrastRatio(f, fabric)))
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
