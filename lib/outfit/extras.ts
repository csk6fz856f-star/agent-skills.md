// Completes a generated outfit with a jacket, a bag and accessories, and
// gives every piece form features (collar, closure, material, length, ...).
// Choices follow the outfit's style and the learned profile; disliked
// garments and features are avoided. Pure and reproducible from the seed.

import { IMPLIES } from "../fashion/analyze";
import {
  FEATURE_BY_ID,
  FEATURES,
  ITEM_BY_ID,
  itemsIn,
  type Category,
  type Dimension,
  type FeatureDef,
  type ItemDef,
} from "../fashion/taxonomy";
import type { Color, Garment, Style } from "./catalog";
import { describeOutfit, type Outfit } from "./generator";
import type { Preferences } from "./preferences";
import { createRng, weightedPick, type Rng } from "./rng";

export type ExtraCategory = "jacke" | "tasche" | "accessoire";

export type ExtraItem = {
  category: ExtraCategory;
  id: string;
  label: string;
  color: Color;
  features: string[]; // feature ids
};

export type OutfitExtras = {
  extras: ExtraItem[];
  form: Partial<Record<Garment, string[]>>; // feature ids per core garment
};

const METALS: Color[] = [
  { name: "Gold", hex: "#c9a24a", tags: ["gold"] },
  { name: "Silber", hex: "#c4c6c8", tags: ["silber", "silver"] },
];
const LEATHER: Color[] = [
  { name: "Cognac-Leder", hex: "#8a4b22", tags: ["braun", "cognac", "leder"] },
  { name: "Schwarzes Leder", hex: "#1c1b1a", tags: ["schwarz", "leder"] },
  { name: "Dunkelbraunes Leder", hex: "#4a2c1d", tags: ["braun", "leder"] },
];

/** How much an outfit wants a lexicon entry: style fit × learned preference. */
const want = (
  aff: Partial<Record<Style, number>>,
  o: Pick<Outfit, "style" | "fusionWith">,
  learned: number | undefined
) => {
  const fit =
    (aff[o.style] ?? 0.1) + (o.fusionWith ? (aff[o.fusionWith] ?? 0) * 0.5 : 0);
  const l = learned ?? 0;
  if (l < -0.5) return 0.01; // disliked: practically never
  return Math.max(0.02, fit) * (1 + 0.5 * Math.max(0, Math.min(l, 6)));
};

const pickItem = (
  rng: Rng,
  cat: Category,
  o: Outfit,
  prefs: Preferences,
  exclude: string[] = []
) => {
  const pool = itemsIn(cat).filter((x) => !exclude.includes(x.id));
  return weightedPick(rng, pool, (x) => want(x.styles, o, prefs.items?.[x.id]));
};

const DIM_CHANCE: Record<
  ExtraCategory | "core",
  Partial<Record<Dimension, number>>
> = {
  jacke: {
    kragen: 1,
    verschluss: 1,
    material: 1,
    laenge: 0.6,
    taschenform: 0.5,
    konstruktion: 0.3,
    detail: 0.35,
  },
  core: {
    verschluss: 0.3,
    material: 0.35,
    konstruktion: 0.25,
    detail: 0.25,
    laenge: 0.3,
  },
  tasche: { material: 1 },
  accessoire: { material: 0.6 },
};

/** What fits each jacket: collars, closures and materials it is really made with. */
const JACKET_RULES: Record<string, Partial<Record<Dimension, string[]>>> = {
  lederjacke: {
    kragen: ["reverskragen", "stehkragen", "hemdkragen", "fellkragen"],
    verschluss: ["zip", "druckknoepfe"],
    material: ["leder", "wildleder"],
  },
  bomber: {
    kragen: ["college_kragen", "stehkragen"],
    verschluss: ["zip"],
    material: ["nylon", "satin", "leder", "wolle_tuch"],
  },
  trackjacke: {
    kragen: ["stehkragen"],
    verschluss: ["zip"],
    material: ["nylon", "satin", "sweat"],
  },
  varsity: {
    kragen: ["college_kragen"],
    verschluss: ["druckknoepfe"],
    material: ["wolle_tuch", "leder"],
  },
  blouson: {
    kragen: ["stehkragen", "hemdkragen"],
    verschluss: ["zip", "knoepfe"],
    material: ["wolle_tuch", "canvas", "wildleder", "nylon"],
  },
  trench: {
    kragen: ["reverskragen"],
    verschluss: ["knoepfe"],
    material: ["canvas"],
  },
  mantel: {
    kragen: ["reverskragen", "stehkragen"],
    verschluss: ["knoepfe", "knebel"],
    material: ["wolle_tuch", "tweed", "kaschmir"],
  },
  steppjacke: {
    kragen: ["stehkragen", "hemdkragen", "college_kragen"],
    verschluss: ["druckknoepfe", "zip"],
    material: ["nylon", "wolle_tuch"],
  },
  puffer: {
    kragen: ["stehkragen", "kapuze"],
    verschluss: ["zip"],
    material: ["nylon"],
  },
  denimjacke: {
    kragen: ["hemdkragen", "fellkragen"],
    verschluss: ["knoepfe"],
    material: ["denim", "cord"],
  },
  workjacke: {
    kragen: ["hemdkragen"],
    verschluss: ["knoepfe", "zip"],
    material: ["canvas", "cord", "denim"],
  },
  kunstfelljacke: {
    kragen: ["fellkragen", "reverskragen"],
    verschluss: ["knoepfe", "zip", "knebel"],
    material: ["kunstfell"],
  },
  sakko: {
    kragen: ["reverskragen"],
    verschluss: ["knoepfe"],
    material: ["wolle_tuch", "tweed", "cord"],
  },
  windbreaker: {
    kragen: ["kapuze", "stehkragen"],
    verschluss: ["zip"],
    material: ["nylon"],
  },
};

const pickFeatures = (
  rng: Rng,
  cat: Category,
  chances: Partial<Record<Dimension, number>>,
  o: Outfit,
  prefs: Preferences,
  forced: string[],
  rules: Partial<Record<Dimension, string[]>> = {}
) => {
  const chosen = [...forced];
  const taken = new Set(forced.map((id) => FEATURE_BY_ID.get(id)?.dim));
  for (const [dim, chance] of Object.entries(chances) as [
    Dimension,
    number,
  ][]) {
    if (taken.has(dim) || rng() > chance) continue;
    const allowed = rules[dim];
    const pool = FEATURES.filter(
      (f) =>
        f.dim === dim &&
        f.applies.includes(cat) &&
        (!allowed || allowed.includes(f.id))
    );
    if (!pool.length) continue;
    const f = weightedPick(rng, pool, (x: FeatureDef) =>
      want(x.styles, o, prefs.features?.[x.id])
    );
    if ((prefs.features?.[f.id] ?? 0) < -0.5) continue;
    chosen.push(f.id);
    taken.add(dim);
  }
  return chosen;
};

// form features already implied by the generated cut names
const CUT_FEATURES: [RegExp, string][] = [
  [/boxy/i, "boxy"],
  [/oversized/i, "oversized"],
  [/cropped/i, "cropped"],
  [/longline/i, "longline"],
  [/half-zip/i, "halfzip_f"],
  [/zip/i, "zip"],
  [/cable|zopf/i, "zopfstrick_f"],
  [/kaschmir/i, "kaschmir"],
  [/merino|strick/i, "strick"],
  [/fleece/i, "sweat"],
  [/straight/i, "straight"],
  [/slim/i, "slim"],
  [/tapered/i, "tapered"],
  [/relaxed/i, "relaxed"],
  [/pleated|plissee/i, "bundfalten"],
  [/tailored/i, "tailored_f"],
  [/nylon|track/i, "nylon"],
  [/ringer/i, "kontrast"],
  [/pocket/i, "brusttasche"],
  [/carpenter/i, "doppelknie"],
  [/suede/i, "wildleder"],
];

const CORE_CATEGORY: Record<Garment, Category> = {
  hoodie: "oberteil",
  tshirt: "oberteil",
  jeans: "hose",
  jogger: "hose",
  schuhe: "schuhe",
  muetze: "kopf",
};

const CORE_DEFAULTS: Partial<Record<Garment, string[]>> = {
  hoodie: ["kapuze", "rippbuendchen"],
  tshirt: ["rundhals"],
  jogger: ["gummizug"],
};

export const buildExtras = (
  outfit: Outfit,
  prefs: Preferences
): OutfitExtras => {
  const rng = createRng(outfit.seed ^ 0xe7a5);
  const extras: ExtraItem[] = [];
  const pal = outfit.palette;
  const notCore = (c: Color) =>
    ![outfit.items.hoodie.color.hex, outfit.items.tshirt.color.hex].includes(
      c.hex
    );

  // jacket: likelier when the profile has learned jackets
  const jacketLove = Math.max(
    0,
    ...itemsIn("jacke").map((j) => prefs.items?.[j.id] ?? 0)
  );
  if (rng() < Math.min(0.9, 0.6 + jacketLove * 0.05)) {
    const j: ItemDef = pickItem(rng, "jacke", outfit, prefs);
    const forced = (IMPLIES[j.id] ?? []).filter((id) =>
      FEATURE_BY_ID.get(id)?.applies.includes("jacke")
    );
    const features = pickFeatures(
      rng,
      "jacke",
      DIM_CHANCE.jacke,
      outfit,
      prefs,
      forced,
      JACKET_RULES[j.id]
    );
    const leather =
      features.includes("leder") || features.includes("wildleder");
    const color = leather
      ? LEATHER[Math.floor(rng() * LEATHER.length)]
      : weightedPick(rng, pal, (c) => (notCore(c) ? 1 : 0.15));
    extras.push({
      category: "jacke",
      id: j.id,
      label: j.label,
      color,
      features,
    });
  }
  if (rng() < 0.55) {
    const b = pickItem(rng, "tasche", outfit, prefs);
    const color =
      rng() < 0.4
        ? LEATHER[Math.floor(rng() * LEATHER.length)]
        : weightedPick(rng, pal, () => 1);
    extras.push({
      category: "tasche",
      id: b.id,
      label: b.label,
      color,
      features: pickFeatures(
        rng,
        "tasche",
        DIM_CHANCE.tasche,
        outfit,
        prefs,
        []
      ),
    });
  }
  const accCount = rng() < 0.35 ? 2 : 1;
  // a tie only belongs with a blazer
  const usedAcc: string[] = extras.some((e) => e.id === "sakko")
    ? []
    : ["krawatte"];
  for (let k = 0; k < accCount; k++) {
    const a = pickItem(rng, "accessoire", outfit, prefs, usedAcc);
    usedAcc.push(a.id);
    const metal = ["kette", "ring", "uhr", "armband"].includes(a.id);
    const leather = ["guertel", "handschuhe"].includes(a.id);
    const color = metal
      ? METALS[Math.floor(rng() * METALS.length)]
      : leather
        ? LEATHER[Math.floor(rng() * LEATHER.length)]
        : weightedPick(rng, pal, () => 1);
    extras.push({
      category: "accessoire",
      id: a.id,
      label: a.label,
      color,
      features: [],
    });
  }

  // form features for the core garments: from the cut name, defaults, then learned ones
  const form: OutfitExtras["form"] = {};
  for (const g of [
    "hoodie",
    "tshirt",
    "jeans",
    "jogger",
    "muetze",
  ] as Garment[]) {
    const cut = outfit.items[g].cut;
    const fromCut = CUT_FEATURES.filter(
      ([re, id]) =>
        re.test(cut) &&
        FEATURE_BY_ID.get(id)?.applies.includes(CORE_CATEGORY[g])
    ).map(([, id]) => id);
    const unique = [
      ...new Set([...(CORE_DEFAULTS[g] ?? []), ...fromCut]),
    ].filter((id, idx, arr) => {
      // one feature per dimension, the cut name wins over defaults
      const dim = FEATURE_BY_ID.get(id)!.dim;
      return (
        arr.findIndex((x) => FEATURE_BY_ID.get(x)!.dim === dim) === idx ||
        fromCut.includes(id)
      );
    });
    form[g] = pickFeatures(
      rng,
      CORE_CATEGORY[g],
      DIM_CHANCE.core,
      outfit,
      prefs,
      unique
    );
  }
  return { extras, form };
};

export const featureLabels = (ids: string[]) =>
  ids.map((id) => FEATURE_BY_ID.get(id)?.label ?? id);

/** Outfit with extras attached and description / prompt updated. */
export const withExtras = (
  outfit: Outfit,
  prefs: Preferences,
  mood?: string
): Outfit & OutfitExtras => {
  const ex = buildExtras(outfit, prefs);
  const base = describeOutfit(outfit, mood);
  const extraText = ex.extras
    .map(
      (e) =>
        `${ITEM_BY_ID.get(e.id)?.label ?? e.label} in ${e.color.name}${e.features.length ? ` (${featureLabels(e.features).join(", ")})` : ""}`
    )
    .join(" · ");
  const formText = (["hoodie", "tshirt", outfit.bottom] as Garment[])
    .map((g) =>
      ex.form[g]?.length
        ? `${g === "tshirt" ? "T-Shirt" : g === "hoodie" ? "Hoodie" : g === "jeans" ? "Jeans" : "Jogger"}: ${featureLabels(ex.form[g]!).join(", ")}`
        : ""
    )
    .filter(Boolean)
    .join(" · ");
  return {
    ...outfit,
    ...ex,
    description:
      base.description +
      (extraText ? ` · Dazu: ${extraText}.` : "") +
      (formText ? ` Formen: ${formText}.` : ""),
    imagePrompt: base.imagePrompt.replace(
      /\. ([^.]*)\. High detail/,
      (_m, hint) =>
        `${extraText ? `, layered with ${extraText}` : ""}. ${hint}. Focus on cut, silhouette and construction. High detail`
    ),
  };
};
