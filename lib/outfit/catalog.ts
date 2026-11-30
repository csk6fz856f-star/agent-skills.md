// Style catalog: the raw material the outfit generator combines.
// Three style worlds (Old Money, Streetwear, Retro), each with curated
// palettes, patterns and garment cuts. Keywords feed the link analyzer.

export const GARMENTS = [
  "jeans",
  "hoodie",
  "schuhe",
  "muetze",
  "jogger",
  "tshirt",
] as const;
export type Garment = (typeof GARMENTS)[number];

export const STYLES = ["oldMoney", "streetwear", "retro"] as const;
export type Style = (typeof STYLES)[number];

export const PATTERNS = [
  "uni",
  "nadelstreifen",
  "breton",
  "hahnentritt",
  "glencheck",
  "argyle",
  "zopfstrick",
  "colorblock",
  "camo",
  "schachbrett",
  "seitenstreifen",
  "grafik",
  "siebziger-streifen",
  "wellen",
  "punkte",
  "ringer",
] as const;
export type Pattern = (typeof PATTERNS)[number];

export type Color = { name: string; hex: string; tags: string[] };

export type Palette = {
  name: string;
  // base: grounding colour, mid: second neutral, accent: pop, light: brightest
  base: Color;
  mid: Color;
  accent: Color;
  light: Color;
};

export type StyleDef = {
  label: string;
  keywords: string[];
  palettes: Palette[];
  // which patterns suit which garment in this style (uni is always allowed)
  patterns: Partial<Record<Garment, Pattern[]>>;
  cuts: Record<Garment, string[]>;
  // HSL bounds for self-invented harmonies; hues = allowed hue ranges for the
  // lead colour, so invented palettes still read as this style
  hsl: {
    sat: [number, number];
    light: [number, number];
    hues: [number, number][];
  };
  promptHint: string;
};

const c = (name: string, hex: string, ...tags: string[]): Color => ({
  name,
  hex,
  tags: [name.toLowerCase(), ...tags],
});

export const DENIM: Color[] = [
  c("Raw Indigo", "#1f2a44", "indigo", "dunkel", "dark", "blau", "blue"),
  c("Mid Wash", "#4a6a93", "blau", "blue", "mid"),
  c("Light Wash", "#8fb0d0", "hell", "light", "blau", "blue"),
  c("Washed Black", "#2b2b2e", "schwarz", "black"),
  c("Ecru Denim", "#e9e1cf", "ecru", "creme", "cream", "weiss", "white"),
];

export const STYLE_DEFS: Record<Style, StyleDef> = {
  oldMoney: {
    label: "Old Money",
    keywords: [
      "old money",
      "oldmoney",
      "quiet luxury",
      "preppy",
      "ivy",
      "ivy league",
      "country club",
      "tennis",
      "polo",
      "yacht",
      "cashmere",
      "kaschmir",
      "loro piana",
      "ralph lauren",
      "tailored",
      "elegant",
      "klassisch",
      "classic",
      "riviera",
      "equestrian",
    ],
    palettes: [
      {
        name: "Riviera",
        base: c("Navy", "#1d2a44", "blau", "blue", "dunkel"),
        mid: c("Camel", "#b88a5a", "braun", "brown", "beige"),
        accent: c("Bordeaux", "#6d1f2c", "rot", "red", "burgundy", "weinrot"),
        light: c("Cream", "#f1ead8", "creme", "ecru", "weiss", "white"),
      },
      {
        name: "Country Club",
        base: c("Forest Green", "#24392b", "gruen", "green", "dunkel"),
        mid: c("Stone", "#bdb5a3", "grau", "beige", "taupe"),
        accent: c("Butter Yellow", "#e8d48b", "gelb", "yellow", "pastell"),
        light: c("Off White", "#f4f1ea", "weiss", "white"),
      },
      {
        name: "Cashmere Winter",
        base: c("Charcoal", "#33343a", "grau", "grey", "gray", "dunkel"),
        mid: c("Oatmeal", "#d8cbb3", "beige", "creme"),
        accent: c("Dusty Blue", "#8aa1b8", "blau", "blue", "hellblau"),
        light: c("Ivory", "#f6f0e3", "weiss", "white", "creme"),
      },
      {
        name: "Equestrian",
        base: c("Chocolate", "#3d2a20", "braun", "brown", "dunkel"),
        mid: c("Tan", "#c49a6c", "braun", "beige", "cognac"),
        accent: c("Hunter Green", "#355e3b", "gruen", "green", "olive"),
        light: c("Bone", "#ece4d4", "creme", "weiss", "white"),
      },
    ],
    patterns: {
      hoodie: ["zopfstrick", "uni"],
      tshirt: ["breton", "uni"],
      jogger: ["nadelstreifen", "glencheck", "hahnentritt", "uni"],
      muetze: ["zopfstrick", "argyle", "uni"],
      jeans: ["uni"],
      schuhe: ["uni"],
    },
    cuts: {
      jeans: ["Straight Leg", "Slim Straight", "Pleated Denim"],
      hoodie: ["Kaschmir-Hoodie", "Zip-Hoodie aus Merino", "Cable-Knit Hoodie"],
      schuhe: ["Loafer", "Suede Derby", "Leder-Court-Sneaker", "Boat Shoes"],
      muetze: ["Kaschmir-Beanie", "Zopfstrick-Beanie", "Rippstrick-Beanie"],
      jogger: ["Tailored Jogger", "Wool-Blend Jogger", "Plissee-Jogger"],
      tshirt: ["Piqué-T-Shirt", "Supima-Rundhals", "Strick-T-Shirt"],
    },
    hsl: {
      sat: [15, 40],
      light: [20, 88],
      hues: [
        [200, 232],
        [95, 150],
        [18, 40],
        [340, 358],
      ],
    },
    promptHint:
      "quiet luxury, old money aesthetic, soft natural daylight, linen backdrop",
  },
  streetwear: {
    label: "Streetwear",
    keywords: [
      "streetwear",
      "street",
      "hype",
      "hypebeast",
      "skate",
      "skater",
      "urban",
      "oversized",
      "baggy",
      "techwear",
      "gorpcore",
      "sneaker",
      "sneakers",
      "jordan",
      "nike",
      "supreme",
      "stussy",
      "carhartt",
      "drop",
      "graffiti",
      "hip hop",
      "y2k",
    ],
    palettes: [
      {
        name: "Blackout Volt",
        base: c("Jet Black", "#141414", "schwarz", "black", "dunkel"),
        mid: c("Concrete", "#8c8c8c", "grau", "grey", "gray"),
        accent: c("Volt", "#d4ff3a", "neon", "gelb", "gruen", "green"),
        light: c("Optic White", "#f7f7f5", "weiss", "white"),
      },
      {
        name: "Utility Olive",
        base: c("Olive", "#4b5130", "gruen", "green", "khaki", "dunkel"),
        mid: c("Sand", "#cdbb92", "beige", "khaki"),
        accent: c("Safety Orange", "#ff6a13", "orange", "neon"),
        light: c("Bone", "#ece6d8", "creme", "weiss", "white"),
      },
      {
        name: "Court Red",
        base: c("Washed Black", "#2a2a2c", "schwarz", "black"),
        mid: c("Heather Grey", "#a9a9ad", "grau", "grey", "gray"),
        accent: c("Varsity Red", "#c8102e", "rot", "red"),
        light: c("White", "#fbfbfb", "weiss", "white"),
      },
      {
        name: "Ice Lilac",
        base: c("Graphite", "#2f3136", "grau", "grey", "dunkel"),
        mid: c("Lilac", "#b9a6d9", "lila", "purple", "pastell", "violett"),
        accent: c("Ice Blue", "#7fd6f2", "blau", "blue", "hellblau"),
        light: c("Cloud", "#eef0f3", "weiss", "white"),
      },
    ],
    patterns: {
      hoodie: ["colorblock", "grafik", "camo", "uni"],
      tshirt: ["grafik", "colorblock", "uni"],
      jogger: ["seitenstreifen", "camo", "uni"],
      muetze: ["schachbrett", "uni"],
      jeans: ["uni"],
      schuhe: ["colorblock", "uni"],
    },
    cuts: {
      jeans: [
        "Baggy Fit",
        "Carpenter Jeans",
        "Wide Leg",
        "Straight Fit",
        "Tapered Raw Denim",
      ],
      hoodie: ["Oversized Heavyweight", "Boxy Cropped Hoodie", "Zip-Hoodie"],
      schuhe: ["High-Top Sneaker", "Chunky Runner", "Skate-Shoe"],
      muetze: ["Fisherman Beanie", "Short Watch Cap", "Logo-Beanie"],
      jogger: ["Cargo-Jogger", "Nylon Track Pant", "Fleece Jogger"],
      tshirt: ["Boxy Heavyweight Tee", "Oversized Graphic Tee", "Longline Tee"],
    },
    hsl: {
      sat: [55, 95],
      light: [12, 92],
      hues: [[0, 360]],
    },
    promptHint:
      "streetwear editorial, concrete floor, hard flash photography, urban mood",
  },
  retro: {
    label: "Retro",
    keywords: [
      "retro",
      "vintage",
      "thrift",
      "secondhand",
      "70s",
      "80s",
      "90s",
      "70er",
      "80er",
      "90er",
      "seventies",
      "eighties",
      "nineties",
      "ringer",
      "varsity",
      "college",
      "disco",
      "groovy",
      "americana",
      "workwear",
    ],
    palettes: [
      {
        name: "Seventies Sunset",
        base: c("Chocolate Brown", "#4a2c1d", "braun", "brown", "dunkel"),
        mid: c("Mustard", "#d4a020", "gelb", "yellow", "senf"),
        accent: c("Burnt Orange", "#cc5a1e", "orange", "rost", "rust"),
        light: c("Cream", "#f2e6cc", "creme", "weiss", "white"),
      },
      {
        name: "Diner Teal",
        base: c("Deep Teal", "#1f4e52", "tuerkis", "teal", "gruen", "dunkel"),
        mid: c("Peach", "#f2a97e", "pfirsich", "orange", "pastell"),
        accent: c("Cherry", "#b3213a", "rot", "red"),
        light: c("Vanilla", "#f6edd6", "creme", "weiss", "white"),
      },
      {
        name: "Varsity 80s",
        base: c("College Navy", "#1c2541", "blau", "blue", "navy", "dunkel"),
        mid: c("Athletic Gold", "#e0aa3e", "gelb", "gold", "yellow"),
        accent: c("Kelly Green", "#2e8b57", "gruen", "green"),
        light: c("Heather Oat", "#e6dfcf", "beige", "creme"),
      },
      {
        name: "Faded 90s",
        base: c("Faded Black", "#3a3a3a", "schwarz", "black"),
        mid: c("Sage", "#9cae8e", "gruen", "green", "salbei"),
        accent: c("Dusty Rose", "#c98b8b", "rosa", "pink", "rose"),
        light: c("Washed White", "#efeae0", "weiss", "white"),
      },
    ],
    patterns: {
      hoodie: ["siebziger-streifen", "colorblock", "uni"],
      tshirt: ["ringer", "wellen", "siebziger-streifen", "uni"],
      jogger: ["seitenstreifen", "uni"],
      muetze: ["siebziger-streifen", "punkte", "uni"],
      jeans: ["uni"],
      schuhe: ["seitenstreifen", "uni"],
    },
    cuts: {
      jeans: [
        "Flared Jeans",
        "Bootcut",
        "Relaxed 90s Fit",
        "Straight Vintage Fit",
      ],
      hoodie: ["Vintage College Hoodie", "Faded Pullover", "Half-Zip Fleece"],
      schuhe: ["Suede Retro-Runner", "Canvas Low-Top", "Terrace Sneaker"],
      muetze: ["Pom-Pom Beanie", "Rippstrick-Watchcap", "Ski-Beanie"],
      jogger: ["Track Pant mit Paspel", "Velours-Jogger", "Vintage Sweatpant"],
      tshirt: ["Ringer-Tee", "Faded Band-Shirt", "Pocket Tee"],
    },
    hsl: {
      sat: [35, 70],
      light: [22, 88],
      hues: [
        [8, 55],
        [165, 195],
        [90, 140],
        [345, 360],
      ],
    },
    promptHint:
      "retro 70s/90s vintage look, warm film grain, kodak portra colours",
  },
};

export const PATTERN_LABEL: Record<Pattern, string> = {
  uni: "Uni",
  nadelstreifen: "Nadelstreifen",
  breton: "Breton-Streifen",
  hahnentritt: "Hahnentritt",
  glencheck: "Glencheck",
  argyle: "Argyle",
  zopfstrick: "Zopfstrick",
  colorblock: "Color-Block",
  camo: "Camouflage",
  schachbrett: "Schachbrett",
  seitenstreifen: "Seitenstreifen",
  grafik: "Grafik-Print",
  "siebziger-streifen": "70er-Streifen",
  wellen: "Retro-Wellen",
  punkte: "Punkte",
  ringer: "Ringer-Kontrastbund",
};

export const GARMENT_LABEL: Record<Garment, string> = {
  jeans: "Jeans",
  hoodie: "Hoodie",
  schuhe: "Schuhe",
  muetze: "Mütze",
  jogger: "Jogger",
  tshirt: "T-Shirt",
};

// Where a pattern may appear when a liked pattern crosses over into another
// style. Missing = tops, joggers and beanies.
export const PATTERN_GARMENTS: Partial<Record<Pattern, Garment[]>> = {
  ringer: ["tshirt"],
  seitenstreifen: ["jogger", "schuhe"],
  grafik: ["hoodie", "tshirt"],
  colorblock: ["hoodie", "tshirt", "schuhe"],
  breton: ["tshirt", "muetze"],
  nadelstreifen: ["jogger", "tshirt"],
  "siebziger-streifen": ["hoodie", "tshirt", "muetze"],
};

// Words that map to pattern preferences in the link analyzer.
export const PATTERN_KEYWORDS: Record<Pattern, string[]> = {
  uni: ["minimal", "clean", "unifarben", "solid", "plain"],
  nadelstreifen: ["pinstripe", "nadelstreifen"],
  breton: ["breton", "marinière", "mariniere", "matrosen"],
  hahnentritt: ["houndstooth", "hahnentritt", "pied de poule"],
  glencheck: ["glencheck", "glen plaid", "plaid", "karo", "tartan", "check"],
  argyle: ["argyle", "rautenmuster"],
  zopfstrick: ["cable knit", "zopfstrick", "strick", "knit", "knitwear"],
  colorblock: ["colorblock", "color block", "colour block", "blocking"],
  camo: ["camo", "camouflage", "military", "tarn"],
  schachbrett: ["checkerboard", "schachbrett", "checker"],
  seitenstreifen: ["side stripe", "track", "tracksuit", "seitenstreifen"],
  grafik: ["graphic", "grafik", "logo", "print", "graffiti"],
  "siebziger-streifen": ["70s stripe", "rainbow stripe", "multistripe"],
  wellen: ["wave", "wellen", "psychedelic", "groovy"],
  punkte: ["polka", "dots", "punkte", "gepunktet"],
  ringer: ["ringer"],
};
