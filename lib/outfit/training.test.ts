import { describe, expect, it } from "vitest";
import { generateLogo } from "../logo/generator";
import { generateOutfit } from "./generator";
import { defaultPreferences } from "./preferences";
import {
  linkWords,
  logoBias,
  mergeSignals,
  platformOf,
  signalsFromText,
  signalsFromVision,
  studioProfile,
  type TrainingRecord,
} from "./training";

const rec = (over: Partial<TrainingRecord>): TrainingRecord => ({
  id: "r",
  platform: "TikTok",
  sources: ["link"],
  addedAt: "2026-11-30T10:00:00Z",
  signals: { styles: {}, colors: {}, patterns: {}, cuts: {} },
  ...over,
});

describe("links", () => {
  it("recognises the platforms", () => {
    expect(platformOf("https://vm.tiktok.com/ZGd4FRh71/")).toBe("TikTok");
    expect(platformOf("https://www.instagram.com/p/C1abc/")).toBe("Instagram");
    expect(platformOf("https://pin.it/3xYz")).toBe("Pinterest");
    expect(platformOf("https://de.pinterest.com/pin/123/")).toBe("Pinterest");
    expect(platformOf("https://shop.example/x")).toBe("Web");
    expect(platformOf(undefined)).toBe("Notiz");
  });

  it("reads hashtags, searches and slugs but skips share codes and ids", () => {
    expect(linkWords("https://www.tiktok.com/tag/oldmoney")).toContain(
      "oldmoney"
    );
    expect(
      linkWords("https://www.instagram.com/explore/tags/streetwear/")
    ).toContain("streetwear");
    expect(
      linkWords(
        "https://www.pinterest.com/search/pins/?q=retro%20varsity%20jacket"
      )
    ).toContain("retro varsity jacket");
    expect(linkWords("https://vm.tiktok.com/ZGd4FRh71/")).not.toContain(
      "ZGd4FRh71"
    );
    expect(
      signalsFromText("https://www.tiktok.com/tag/oldmoney", undefined).styles
        .oldMoney
    ).toBeGreaterThan(0);
  });
});

describe("screenshots", () => {
  it("keeps only known values from Claude's answer", () => {
    const { signals, summary, logo } = signalsFromVision({
      styles: { oldMoney: 9, streetwear: -2, goth: 3 },
      colors: ["navy", "Beige", "sparkle"],
      patterns: ["zopfstrick", "uni", "leopard"],
      cuts: ["loafer", "jetpack"],
      logo: "heritage",
      summary: "Navy Zopfstrick-Pullover mit beiger Hose.",
    });
    expect(signals.styles).toEqual({ oldMoney: 3 });
    expect(signals.colors).toEqual({ navy: 1, beige: 1 });
    expect(signals.patterns).toEqual({ zopfstrick: 1.5 });
    expect(signals.cuts).toEqual({ loafer: 1 });
    expect(logo).toBe("heritage");
    expect(summary).toMatch(/Zopfstrick/);
    expect(signalsFromVision("nonsense").signals.styles).toEqual({});
  });
});

describe("studio training", () => {
  it("steers one studio without touching the shared profile, and can be undone", () => {
    const shared = defaultPreferences();
    const records = [1, 2, 3].map((i) =>
      rec({
        id: String(i),
        signals: {
          styles: { streetwear: 2 },
          colors: { olive: 1 },
          patterns: { camo: 1 },
          cuts: {},
        },
      })
    );
    const trained = studioProfile(shared, records);
    expect(shared.styles.streetwear).toBe(1);
    expect(trained.styles.streetwear).toBeGreaterThan(
      trained.styles.oldMoney * 5
    );
    let street = 0;
    for (let seed = 0; seed < 100; seed++)
      if (generateOutfit({}, trained, { seed }).style === "streetwear")
        street++;
    expect(street).toBeGreaterThan(70);
    expect(studioProfile(shared, [])).toEqual(shared);
  });

  it("pushes logos towards the trained direction and colours", () => {
    const records = [
      rec({
        logo: "varsity",
        signals: mergeSignals(
          { styles: { retro: 2 }, colors: {}, patterns: {}, cuts: {} },
          { styles: {}, colors: { senf: 1 }, patterns: {}, cuts: {} }
        ),
      }),
    ];
    const bias = logoBias(
      studioProfile(defaultPreferences(), records),
      records
    );
    let varsity = 0;
    for (let seed = 0; seed < 200; seed++)
      if (generateLogo({ seed, bias }).archetype === "varsity") varsity++;
    expect(varsity).toBeGreaterThan(80);
    const plain = generateLogo({ seed: 5 });
    expect(generateLogo({ seed: 5, bias: {} })).toEqual({
      ...plain,
      createdAt: expect.any(String),
    });
  });
});

describe("form learning", () => {
  it("learns garments and form features from notes and screenshots", () => {
    const s = signalsFromText(
      undefined,
      "kurze lederjacke mit stehkragen, half-zip, keine baggy jeans"
    );
    expect(s.items?.lederjacke).toBeGreaterThan(0);
    expect(s.items?.jeans).toBeGreaterThan(0); // "keine baggy jeans" dislikes baggy, not jeans
    expect(s.features?.stehkragen).toBeGreaterThan(0);
    expect(s.features?.wide).toBeLessThan(0);
    const v = signalsFromVision({
      items: ["bomber", "nonsense"],
      features: ["rippbuendchen", "cropped", "<x>"],
    });
    expect(v.signals.items).toEqual({ bomber: 1 });
    expect(v.signals.features).toEqual({ rippbuendchen: 1, cropped: 1 });
    const p = studioProfile(defaultPreferences(), [rec({ signals: s })]);
    expect(p.items.lederjacke).toBeGreaterThan(0);
    expect(p.features.stehkragen).toBeGreaterThan(0);
  });
});
