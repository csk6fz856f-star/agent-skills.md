import { describe, expect, it } from "vitest";
import { analyzeLook, detect, trendReport } from "./analyze";
import { CATEGORIES, FEATURES, ITEMS, itemsIn } from "./taxonomy";
import { scoreKeyword, normalizeText } from "./text";

describe("lexicon", () => {
  it("covers every category and has unique ids with explanations", () => {
    for (const c of CATEGORIES)
      expect(itemsIn(c).length, c).toBeGreaterThanOrEqual(4);
    const ids = [
      ...ITEMS.map((x) => "i:" + x.id),
      ...FEATURES.map((x) => "f:" + x.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
    for (const fd of FEATURES)
      expect(fd.explain.length, fd.id).toBeGreaterThan(10);
  });
});

describe("negation", () => {
  it("covers the next word only", () => {
    const t = normalizeText("keine baggy jeans, keine zu weiten hosen");
    expect(scoreKeyword(t, "baggy")).toBe(-1);
    expect(scoreKeyword(t, "jeans")).toBe(1);
    expect(scoreKeyword(t, "weiten")).toBe(-1);
  });
});

describe("detect and analyze", () => {
  it("finds garments, form features and dislikes", () => {
    const d = detect(
      "Boxy cropped Zip-Hoodie mit Kapuze, gerade Jeans, Lederjacke, Loafer, Gürtel, keine baggy"
    );
    expect(d.items).toMatchObject({
      hoodie: expect.any(Number),
      jeans: expect.any(Number),
      lederjacke: expect.any(Number),
      loafer: expect.any(Number),
      guertel: expect.any(Number),
    });
    expect(d.features.boxy).toBeGreaterThan(0);
    expect(d.features.cropped).toBeGreaterThan(0);
    expect(d.features.zip).toBeGreaterThan(0);
    expect(d.features.leder).toBeGreaterThan(0); // implied by the leather jacket
    expect(d.features.wide).toBeLessThan(0);
  });

  it("explains style, silhouette, formality and layering", () => {
    const a = analyzeLook(
      "boxy cropped hoodie, straight jeans, lederjacke, derby, guertel, keine baggy"
    );
    expect(a.silhouette?.label).toMatch(/V-Form/);
    expect(a.summary.join(" ")).toMatch(/streckt die Beine/);
    expect(a.dislikes).toContain("Weit / Wide Leg");
    const om = analyzeLook(
      "old money: half-zip aus kaschmir, bundfaltenhose, loafer, uhr"
    );
    expect(om.style.lead).toBe("oldMoney");
    expect(om.formality?.label).toMatch(/elegant|smart/);
    const hl = analyzeLook("sakko mit jogger und sneaker");
    expect(hl.formality?.highLow).toMatch(/Sakko/);
  });

  it("aggregates many looks into a trend report", () => {
    const t = trendReport([
      { text: "lederjacke, hoodie, straight jeans" },
      { text: "lederjacke, half-zip, stoffhose", weight: 2 },
      { text: "track jacke, seitenstreifen, keine baggy" },
    ]);
    expect(t.items[0].label).toBe("Lederjacke");
    expect(t.items[0].looks).toBe(2);
    expect(t.dislikes[0].label).toBe("Weit / Wide Leg");
    expect(
      t.styles.oldMoney + t.styles.streetwear + t.styles.retro
    ).toBeGreaterThanOrEqual(99);
  });
});
