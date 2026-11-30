import { describe, expect, it } from "vitest";
import { GARMENTS, STYLES } from "./catalog";
import { contrastRatio } from "./color";
import { generateOutfit } from "./generator";
import {
  extractPageText,
  extractSignals,
  scoreKeyword,
  normalizeText,
} from "./link-analyzer";
import {
  applySignals,
  defaultPreferences,
  normalizePreferences,
} from "./preferences";
import { agentMessageSchema } from "./request";
import { renderOutfitSvg } from "./render-svg";

const now = new Date("2026-01-01T00:00:00Z");

describe("generateOutfit", () => {
  it("is reproducible from its seed", () => {
    const a = generateOutfit({}, defaultPreferences(), { seed: 42, now });
    const b = generateOutfit({}, defaultPreferences(), { seed: 42, now });
    expect(a).toEqual(b);
  });

  it("covers all six garments with valid colours and at most two patterns", () => {
    for (let seed = 0; seed < 300; seed++) {
      const o = generateOutfit({}, defaultPreferences(), { seed, now });
      for (const g of GARMENTS)
        expect(o.items[g].color.hex).toMatch(/^#[0-9a-f]{6}$/);
      const patterned = GARMENTS.filter((g) => o.items[g].pattern !== "uni");
      expect(patterned.length).toBeLessThanOrEqual(2);
      expect(o.items.jeans.pattern).toBe("uni");
      expect(
        contrastRatio(o.items.tshirt.color.hex, o.items.hoodie.color.hex)
      ).toBeGreaterThan(1.2);
    }
  });

  it("honours explicit request fields", () => {
    const o = generateOutfit(
      { style: "retro", bottom: "jogger" },
      defaultPreferences(),
      { seed: 1 }
    );
    expect(o.style).toBe("retro");
    expect(o.bottom).toBe("jogger");
    const mix = generateOutfit({ style: "mix" }, defaultPreferences(), {
      seed: 1,
    });
    expect(mix.fusionWith).toBeDefined();
    expect(mix.fusionWith).not.toBe(mix.style);
  });

  it("follows the learned style weights", () => {
    const prefs = {
      ...defaultPreferences(),
      styles: { oldMoney: 8, streetwear: 0.2, retro: 0.2 },
    };
    const counts = Object.fromEntries(STYLES.map((s) => [s, 0]));
    for (let seed = 0; seed < 200; seed++)
      counts[generateOutfit({}, prefs, { seed }).style]++;
    expect(counts.oldMoney).toBeGreaterThan(160);
  });
});

describe("link analyzer", () => {
  it("finds styles, colours, patterns and cuts, with the note counting double", () => {
    const s = extractSignals({
      url: "https://www.pinterest.com/search/pins/?q=old%20money%20outfit",
      note: "navy und beige, Zopfstrick, Loafer",
    });
    expect(s.styles.oldMoney).toBeGreaterThan(0);
    expect(s.colors.navy).toBeGreaterThan(0);
    expect(s.colors.beige).toBeGreaterThan(0);
    expect(s.patterns.zopfstrick).toBeGreaterThan(0);
    expect(s.cuts.loafer).toBeGreaterThan(0);
  });

  it("treats negated words as dislikes", () => {
    expect(scoreKeyword(normalizeText("bitte keine neon farben"), "neon")).toBe(
      -1
    );
    expect(
      extractSignals({ url: "https://x.y", note: "kein camo" }).patterns.camo
    ).toBeLessThan(0);
  });

  it("reads title, meta tags, headings and alt texts from HTML", () => {
    const html = `<html><head><title>Vintage 70s Look &amp; more</title>
      <meta property="og:description" content="Ringer tee in mustard">
      <meta name="viewport" content="width=device-width"></head>
      <body><h2>Flared jeans</h2><img alt="brown suede runner" src="x.jpg"><p>Newsletter abonnieren</p></body></html>`;
    const { title, text } = extractPageText(html);
    expect(title).toBe("Vintage 70s Look & more");
    expect(text).toContain("Ringer tee in mustard");
    expect(text).toContain("Flared jeans");
    expect(text).toContain("brown suede runner");
    expect(text).not.toContain("Newsletter");
    expect(text).not.toContain("width=device-width");
    expect(
      extractSignals({ url: "https://shop.example", pageText: text }).styles
        .retro
    ).toBeGreaterThan(0);
  });
});

describe("preferences", () => {
  it("applies signals with decay and keeps every style alive", () => {
    let p = defaultPreferences();
    for (let i = 0; i < 30; i++)
      p = applySignals(
        p,
        {
          url: `https://e.x/${i}`,
          addedAt: now.toISOString(),
          signals: {
            styles: { streetwear: 2 },
            colors: { olive: 1 },
            patterns: {},
            cuts: {},
          },
        },
        now
      );
    expect(p.version).toBe(30);
    expect(p.styles.streetwear).toBeGreaterThan(p.styles.oldMoney * 10);
    expect(p.styles.oldMoney).toBeGreaterThan(0);
    expect(p.colors.olive).toBeGreaterThan(5);
    expect(p.links).toHaveLength(30);
  });

  it("recovers from a broken file", () => {
    expect(normalizePreferences("nonsense")).toEqual(defaultPreferences());
    expect(normalizePreferences({ styles: { retro: 3 } }).styles).toEqual({
      oldMoney: 1,
      streetwear: 1,
      retro: 3,
    });
  });
});

describe("request schema", () => {
  it("accepts outfit and link messages and rejects junk", () => {
    expect(
      agentMessageSchema.parse({ type: "outfit", style: "mix" })
    ).toMatchObject({ count: 1 });
    expect(
      agentMessageSchema.safeParse({ type: "link", url: "https://pin.it/abc" })
        .success
    ).toBe(true);
    expect(
      agentMessageSchema.safeParse({ type: "outfit", style: "goth" }).success
    ).toBe(false);
    expect(
      agentMessageSchema.safeParse({ type: "link", url: "kein link" }).success
    ).toBe(false);
  });
});

describe("renderOutfitSvg", () => {
  it("produces an SVG that references every pattern it defines", () => {
    for (let seed = 0; seed < 50; seed++) {
      const svg = renderOutfitSvg(
        generateOutfit({}, defaultPreferences(), { seed })
      );
      expect(svg.startsWith("<svg")).toBe(true);
      expect(svg).not.toContain("undefined");
      for (const m of svg.matchAll(/url\(#(p-[a-z]+)\)/g))
        expect(svg).toContain(`id="${m[1]}"`);
    }
  });
});
