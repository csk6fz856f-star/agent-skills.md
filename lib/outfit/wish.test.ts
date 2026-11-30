import { describe, expect, it } from "vitest";
import { generateLogo, renderLogoSvg } from "../logo/generator";
import { generateOutfit } from "./generator";
import { defaultPreferences } from "./preferences";
import {
  applyWish,
  parseWishText,
  resolveColor,
  sanitizeWish,
  wishRequest,
} from "./wish";

describe("parseWishText", () => {
  it("reads garments with colours, patterns and cuts from free German text", () => {
    const w = parseWishText(
      "Old Money Look: navy Hoodie mit Zopfstrick, beige Jogger, weiße Loafer und eine Mütze in Bordeaux. Logo im Heritage-Stil mit Krone."
    );
    expect(w.style).toBe("oldMoney");
    expect(w.bottom).toBe("jogger");
    expect(w.items?.hoodie).toMatchObject({
      color: "#1d2a44",
      pattern: "zopfstrick",
    });
    expect(w.items?.jogger?.color).toBe("#d8cbb3");
    expect(w.items?.schuhe).toMatchObject({ color: "#f6f5f1", cut: "loafer" });
    expect(w.items?.muetze?.color).toBe("#6d1f2c");
    expect(w.logo).toMatchObject({ archetype: "heritage", emblem: "krone" });
  });

  it("returns an empty wish for text without fashion words", () => {
    expect(parseWishText("hallo, wie geht's?")).toEqual({});
  });
});

describe("applyWish", () => {
  it("pins wished fields on every generated outfit and keeps the rest varied", () => {
    const wish = parseWishText("navy hoodie, beige jogger, weisse sneaker");
    const seen = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const o = applyWish(
        generateOutfit({ ...wishRequest(wish) }, defaultPreferences(), {
          seed,
        }),
        wish
      );
      expect(o.bottom).toBe("jogger");
      expect(o.items.hoodie.color.hex).toBe("#1d2a44");
      expect(o.items.jogger.color.hex).toBe("#d8cbb3");
      expect(o.description).toContain("Hoodie");
      expect(o.description).toContain("Navy");
      seen.add(o.items.tshirt.color.hex);
    }
    expect(seen.size).toBeGreaterThan(3);
  });
});

describe("sanitizeWish", () => {
  it("keeps known fields from untrusted JSON and drops the rest", () => {
    const w = sanitizeWish({
      style: "retro",
      bottom: "jeans",
      items: {
        hoodie: { color: "#AA3311", pattern: "camo", cut: "Oversized" },
        socks: { color: "red" },
        tshirt: { pattern: "<script>" },
      },
      logo: {
        archetype: "sport",
        emblem: "keil",
        colors: { ink: "navy", accent: "javascript:alert(1)" },
      },
      evil: "x",
    });
    expect(w).toEqual({
      style: "retro",
      bottom: "jeans",
      items: {
        hoodie: {
          color: "#aa3311",
          colorName: expect.any(String),
          pattern: "camo",
          cut: "Oversized",
        },
      },
      logo: { archetype: "sport", emblem: "keil", colors: { ink: "#1d2a44" } },
    });
    expect(resolveColor("Butter Yellow")?.hex).toBe("#e8d48b");
  });
});

describe("logo overrides", () => {
  it("applies valid overrides, ignores invalid ones, and still says COLUP", () => {
    const logo = generateLogo({
      archetype: "heritage",
      seed: 4,
      overrides: {
        emblem: "krone",
        layout: "nope",
        tagline: "est. 2027 <b>",
        colors: { ink: "#112233" },
      },
    });
    expect(logo.emblem).toBe("krone");
    expect(["emblem-oben", "emblem-links"]).toContain(logo.layout);
    expect(logo.tagline).toBe("EST. 2027 B");
    expect(logo.colors.ink).toBe("#112233");
    expect(renderLogoSvg(logo)).toMatch(/>COLUP</);
  });
});

describe("parseWishText keeps details on the right garment", () => {
  it("does not leak a pattern or the word logo onto other garments", () => {
    const w = parseWishText(
      "navy Hoodie mit Zopfstrick, beige Jogger, eine Mütze in Bordeaux. Logo mit Krone."
    );
    expect(w.items?.hoodie?.pattern).toBe("zopfstrick");
    expect(w.items?.jogger?.pattern).toBeUndefined();
    expect(w.items?.muetze?.pattern).toBeUndefined();
    expect(w.items?.muetze?.color).toBe("#6d1f2c");
  });
});
