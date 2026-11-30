import { describe, expect, it } from "vitest";
import { withExtras } from "./extras";
import { accessoryParts, bagParts, jacketParts } from "./extras-shapes";
import { generateOutfit } from "./generator";
import { defaultPreferences } from "./preferences";
import { renderOutfitSvg } from "./render-svg";

const make = (seed: number, prefs = defaultPreferences()) =>
  withExtras(generateOutfit({}, prefs, { seed }), prefs);

describe("outfit extras", () => {
  it("adds jackets, bags and accessories that make sense together", () => {
    let jackets = 0;
    for (let seed = 0; seed < 300; seed++) {
      const o = make(seed);
      const j = o.extras.find((e) => e.category === "jacke");
      if (j) {
        jackets++;
        if (j.id === "puffer") expect(j.features).toContain("nylon");
        if (j.id === "sakko") expect(j.features).toContain("reverskragen");
        if (j.id === "lederjacke")
          expect(
            j.features.some((f) => f === "leder" || f === "wildleder")
          ).toBe(true);
        expect(jacketParts(j).length).toBeGreaterThan(1);
      }
      if (o.extras.some((e) => e.id === "krawatte"))
        expect(j?.id).toBe("sakko");
      for (const e of o.extras.filter((x) => x.category !== "jacke"))
        expect(
          (e.category === "tasche" ? bagParts(e) : accessoryParts(e)).length
        ).toBeGreaterThan(0);
      expect(o.description).toContain("Formen:");
      expect(renderOutfitSvg(o)).not.toContain("undefined");
    }
    expect(jackets).toBeGreaterThan(150);
  });

  it("follows learned garments and avoids disliked ones", () => {
    const prefs = {
      ...defaultPreferences(),
      items: { lederjacke: 5, puffer: -3 },
    };
    const ids = Array.from(
      { length: 200 },
      (_, s) => make(s, prefs).extras.find((e) => e.category === "jacke")?.id
    );
    expect(ids.filter((x) => x === "lederjacke").length).toBeGreaterThan(30);
    expect(ids.filter((x) => x === "puffer").length).toBeLessThan(3);
  });

  it("is reproducible from the seed", () => {
    expect(make(42)).toEqual(make(42));
  });
});
