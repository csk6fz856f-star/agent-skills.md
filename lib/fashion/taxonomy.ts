// Fashion lexicon: the essential garments, bags and accessories, and the
// form features that describe them (silhouette, length, collar, closure,
// hems, pockets, material, construction, details). Every entry carries
// German/English synonyms for text analysis, a style affinity, and for
// features a short explanation of what they do to a look.

export type StyleKey = "oldMoney" | "streetwear" | "retro";
export type Affinity = Partial<Record<StyleKey, number>>; // 0..1

export const CATEGORIES = [
  "oberteil",
  "jacke",
  "hose",
  "schuhe",
  "kopf",
  "tasche",
  "accessoire",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABEL: Record<Category, string> = {
  oberteil: "Oberteil",
  jacke: "Jacke",
  hose: "Hose",
  schuhe: "Schuhe",
  kopf: "Kopfbedeckung",
  tasche: "Tasche",
  accessoire: "Accessoire",
};

export type ItemDef = {
  id: string;
  label: string;
  category: Category;
  synonyms: string[];
  styles: Affinity;
  formality: 1 | 2 | 3 | 4 | 5; // 1 = Sport/Freizeit … 5 = formell
  volume?: number; // typical silhouette volume, -2 (eng) … +2 (weit)
  warmth?: 0 | 1 | 2; // 0 leicht, 2 warm
};

const i = (
  id: string,
  label: string,
  category: Category,
  synonyms: string[],
  styles: Affinity,
  formality: ItemDef["formality"],
  extra: Partial<ItemDef> = {}
): ItemDef => ({ id, label, category, synonyms, styles, formality, ...extra });

export const ITEMS: ItemDef[] = [
  // Oberteile
  i(
    "tshirt",
    "T-Shirt",
    "oberteil",
    ["t-shirt", "tshirt", "tee", "shirt"],
    { streetwear: 0.7, retro: 0.5, oldMoney: 0.3 },
    1
  ),
  i(
    "langarmshirt",
    "Langarmshirt",
    "oberteil",
    ["langarmshirt", "longsleeve", "long sleeve"],
    { streetwear: 0.6, retro: 0.4 },
    1
  ),
  i(
    "henley",
    "Henley",
    "oberteil",
    ["henley"],
    { oldMoney: 0.5, retro: 0.5 },
    2
  ),
  i(
    "polo",
    "Polo",
    "oberteil",
    ["polo", "poloshirt", "strickpolo", "knit polo"],
    { oldMoney: 0.9, retro: 0.5 },
    3
  ),
  i(
    "hemd",
    "Hemd",
    "oberteil",
    ["hemd", "button down", "oxford", "oxfordhemd"],
    { oldMoney: 0.9 },
    4
  ),
  i(
    "hoodie",
    "Hoodie",
    "oberteil",
    ["hoodie", "hoody", "kapuzenpulli", "kapuzenpullover"],
    { streetwear: 0.9, retro: 0.4 },
    1,
    { volume: 1, warmth: 1 }
  ),
  i(
    "sweatshirt",
    "Sweatshirt",
    "oberteil",
    ["sweatshirt", "crewneck", "sweater"],
    { streetwear: 0.6, retro: 0.6 },
    1,
    { warmth: 1 }
  ),
  i(
    "halfzip",
    "Half-Zip",
    "oberteil",
    ["half-zip", "halfzip", "half zip", "quarter zip", "troyer"],
    { oldMoney: 0.9, streetwear: 0.4 },
    3,
    { warmth: 1 }
  ),
  i(
    "pullover",
    "Strickpullover",
    "oberteil",
    ["pullover", "strickpullover", "knit", "jumper", "kaschmirpullover"],
    { oldMoney: 0.9, retro: 0.3 },
    3,
    { warmth: 2 }
  ),
  i(
    "cardigan",
    "Cardigan",
    "oberteil",
    ["cardigan", "strickjacke"],
    { oldMoney: 0.7, retro: 0.6 },
    3,
    { warmth: 1 }
  ),
  i(
    "rollkragen",
    "Rollkragenpullover",
    "oberteil",
    ["rollkragen", "rollkragenpullover", "turtleneck"],
    { oldMoney: 0.9, retro: 0.4 },
    4,
    { warmth: 2 }
  ),
  i(
    "trikot",
    "Trikot",
    "oberteil",
    ["trikot", "jersey", "fussballtrikot", "football shirt"],
    { retro: 0.9, streetwear: 0.7 },
    1
  ),
  i(
    "overshirt",
    "Overshirt / Hemdjacke",
    "oberteil",
    ["overshirt", "hemdjacke", "shacket", "shirt jacket"],
    { oldMoney: 0.5, streetwear: 0.6, retro: 0.3 },
    2,
    { warmth: 1 }
  ),
  // Jacken & Mäntel
  i(
    "lederjacke",
    "Lederjacke",
    "jacke",
    ["lederjacke", "leather jacket", "biker"],
    { streetwear: 0.6, retro: 0.6, oldMoney: 0.4 },
    3,
    { warmth: 1 }
  ),
  i(
    "bomber",
    "Bomberjacke",
    "jacke",
    ["bomber", "bomberjacke", "flight jacket", "ma-1"],
    { streetwear: 0.9, retro: 0.4 },
    2,
    { warmth: 1 }
  ),
  i(
    "trackjacke",
    "Trainingsjacke",
    "jacke",
    ["track jacke", "trackjacke", "track jacket", "trainingsjacke"],
    { retro: 0.9, streetwear: 0.7 },
    1
  ),
  i(
    "varsity",
    "College-/Varsity-Jacke",
    "jacke",
    ["varsity", "collegejacke", "college jacke", "letterman"],
    { retro: 0.9, streetwear: 0.6 },
    2,
    { warmth: 1 }
  ),
  i(
    "blouson",
    "Blouson",
    "jacke",
    ["blouson", "harrington"],
    { oldMoney: 0.7, retro: 0.5 },
    3
  ),
  i(
    "trench",
    "Trenchcoat",
    "jacke",
    ["trench", "trenchcoat"],
    { oldMoney: 0.9 },
    4,
    { warmth: 1 }
  ),
  i(
    "mantel",
    "Mantel",
    "jacke",
    ["mantel", "coat", "wollmantel", "overcoat", "caban"],
    { oldMoney: 0.9 },
    4,
    { warmth: 2 }
  ),
  i(
    "steppjacke",
    "Steppjacke",
    "jacke",
    ["steppjacke", "quilted jacket", "barbour"],
    { oldMoney: 0.8, streetwear: 0.3 },
    3,
    { warmth: 1 }
  ),
  i(
    "puffer",
    "Pufferjacke",
    "jacke",
    ["puffer", "pufferjacke", "daunenjacke", "down jacket"],
    { streetwear: 0.9 },
    1,
    { warmth: 2, volume: 2 }
  ),
  i(
    "denimjacke",
    "Jeansjacke",
    "jacke",
    ["jeansjacke", "denim jacket", "trucker"],
    { retro: 0.8, streetwear: 0.6 },
    2
  ),
  i(
    "workjacke",
    "Workwear-Jacke",
    "jacke",
    ["workwear jacke", "chore jacket", "arbeitsjacke", "carhartt"],
    { streetwear: 0.8, retro: 0.4 },
    2
  ),
  i(
    "kunstfelljacke",
    "Kunstfelljacke",
    "jacke",
    [
      "kunstfell jacke",
      "kunstfelljacke",
      "faux fur",
      "fell jacke",
      "felljacke",
    ],
    { oldMoney: 0.6, retro: 0.6 },
    3,
    { warmth: 2 }
  ),
  i(
    "sakko",
    "Sakko / Blazer",
    "jacke",
    ["sakko", "blazer", "jackett"],
    { oldMoney: 1 },
    5
  ),
  i(
    "windbreaker",
    "Windbreaker",
    "jacke",
    ["windbreaker", "windjacke", "anorak", "shell jacket"],
    { streetwear: 0.8, retro: 0.7 },
    1
  ),
  // Hosen
  i(
    "jeans",
    "Jeans",
    "hose",
    ["jeans", "denim"],
    { streetwear: 0.7, retro: 0.7, oldMoney: 0.4 },
    2
  ),
  i(
    "jogger",
    "Jogger",
    "hose",
    ["jogger", "jogginghose", "sweatpants"],
    { streetwear: 0.9 },
    1
  ),
  i(
    "trackpant",
    "Trainingshose",
    "hose",
    ["track pant", "trackpant", "trainingshose", "track hose"],
    { retro: 0.9, streetwear: 0.7 },
    1
  ),
  i(
    "stoffhose",
    "Stoffhose",
    "hose",
    ["stoffhose", "anzughose", "trousers", "tailored hose", "hose tailored"],
    { oldMoney: 1 },
    4
  ),
  i(
    "chino",
    "Chino",
    "hose",
    ["chino", "chinos"],
    { oldMoney: 0.8, retro: 0.4 },
    3
  ),
  i(
    "cargo",
    "Cargohose",
    "hose",
    ["cargo", "cargohose", "cargo pants"],
    { streetwear: 0.9 },
    1,
    { volume: 1 }
  ),
  i(
    "cordhose",
    "Cordhose",
    "hose",
    ["cordhose", "corduroy", "cord hose"],
    { retro: 0.8, oldMoney: 0.5 },
    3
  ),
  i(
    "shorts",
    "Shorts",
    "hose",
    ["shorts", "kurze hose", "bermuda"],
    { streetwear: 0.6, oldMoney: 0.4, retro: 0.4 },
    1
  ),
  // Schuhe
  i(
    "sneaker",
    "Sneaker",
    "schuhe",
    ["sneaker", "sneakers", "turnschuhe"],
    { streetwear: 0.9, retro: 0.5 },
    1
  ),
  i(
    "runner",
    "Runner",
    "schuhe",
    ["runner", "laufschuh", "running"],
    { streetwear: 0.7, retro: 0.8 },
    1
  ),
  i(
    "loafer",
    "Loafer",
    "schuhe",
    ["loafer", "loafers", "penny loafer", "mokassin"],
    { oldMoney: 1 },
    4
  ),
  i(
    "derby",
    "Derby / Schnürschuh",
    "schuhe",
    ["derby", "schnuerschuh", "oxford schuh", "budapester"],
    { oldMoney: 0.9 },
    4
  ),
  i(
    "stiefel",
    "Stiefel / Boots",
    "schuhe",
    ["stiefel", "boots", "chelsea", "arbeitsstiefel", "work boots"],
    { oldMoney: 0.5, streetwear: 0.5, retro: 0.5 },
    3,
    { warmth: 2 }
  ),
  i(
    "bootsschuh",
    "Bootsschuh",
    "schuhe",
    ["bootsschuh", "boat shoe", "boat shoes", "deck shoe"],
    { oldMoney: 0.9 },
    3
  ),
  // Kopf
  i(
    "beanie",
    "Mütze / Beanie",
    "kopf",
    ["muetze", "beanie", "strickmuetze"],
    { streetwear: 0.7, retro: 0.5 },
    1,
    { warmth: 2 }
  ),
  i(
    "cap",
    "Cap",
    "kopf",
    ["cap", "baseball cap", "basecap", "kappe"],
    { streetwear: 0.9, retro: 0.5 },
    1
  ),
  i(
    "bucket",
    "Bucket Hat",
    "kopf",
    ["bucket hat", "fischerhut", "bucket"],
    { streetwear: 0.7, retro: 0.6 },
    1
  ),
  i(
    "flatcap",
    "Schiebermütze",
    "kopf",
    ["schiebermuetze", "flat cap", "flatcap"],
    { oldMoney: 0.8, retro: 0.6 },
    3
  ),
  // Taschen
  i(
    "tote",
    "Tote Bag / Shopper",
    "tasche",
    ["tote", "tote bag", "shopper", "stoffbeutel"],
    { oldMoney: 0.5, streetwear: 0.5 },
    2
  ),
  i(
    "crossbody",
    "Crossbody / Sling Bag",
    "tasche",
    ["crossbody", "sling", "sling bag", "umhaengetasche", "schultertasche"],
    { streetwear: 0.9 },
    1
  ),
  i(
    "guerteltasche",
    "Gürteltasche",
    "tasche",
    ["guerteltasche", "bauchtasche", "belt bag", "fanny pack", "hip bag"],
    { streetwear: 0.8, retro: 0.6 },
    1
  ),
  i(
    "rucksack",
    "Rucksack",
    "tasche",
    ["rucksack", "backpack"],
    { streetwear: 0.7, retro: 0.4 },
    1
  ),
  i(
    "weekender",
    "Weekender / Reisetasche",
    "tasche",
    ["weekender", "duffle", "reisetasche", "holdall"],
    { oldMoney: 0.9 },
    3
  ),
  i(
    "aktentasche",
    "Aktentasche / Messenger",
    "tasche",
    ["aktentasche", "messenger", "briefcase", "laptoptasche"],
    { oldMoney: 0.9 },
    4
  ),
  // Accessoires
  i(
    "guertel",
    "Gürtel",
    "accessoire",
    ["guertel", "belt", "ledergurt"],
    { oldMoney: 0.8, retro: 0.5, streetwear: 0.4 },
    3
  ),
  i(
    "kette",
    "Kette",
    "accessoire",
    ["kette", "halskette", "chain", "perlenkette", "pearls", "necklace"],
    { streetwear: 0.8, retro: 0.4 },
    2
  ),
  i(
    "ring",
    "Ring",
    "accessoire",
    ["ring", "siegelring", "signet ring"],
    { oldMoney: 0.7, streetwear: 0.5 },
    3
  ),
  i(
    "uhr",
    "Uhr",
    "accessoire",
    ["uhr", "armbanduhr", "watch"],
    { oldMoney: 0.9 },
    4
  ),
  i(
    "sonnenbrille",
    "Sonnenbrille",
    "accessoire",
    ["sonnenbrille", "sunglasses", "shades"],
    { oldMoney: 0.6, streetwear: 0.6, retro: 0.6 },
    2
  ),
  i(
    "schal",
    "Schal",
    "accessoire",
    ["schal", "scarf", "karo schal"],
    { oldMoney: 0.8, retro: 0.4 },
    3,
    { warmth: 2 }
  ),
  i(
    "krawatte",
    "Krawatte",
    "accessoire",
    ["krawatte", "tie", "schlips"],
    { oldMoney: 1 },
    5
  ),
  i(
    "handschuhe",
    "Handschuhe",
    "accessoire",
    ["handschuhe", "gloves", "lederhandschuhe"],
    { oldMoney: 0.8 },
    3,
    { warmth: 2 }
  ),
  i(
    "socken",
    "Socken (sichtbar)",
    "accessoire",
    ["socken", "socks", "tennissocken"],
    { retro: 0.7, streetwear: 0.5 },
    1
  ),
  i(
    "armband",
    "Armband",
    "accessoire",
    ["armband", "bracelet"],
    { streetwear: 0.6, retro: 0.4 },
    2
  ),
];

export const DIMENSIONS = [
  "silhouette",
  "laenge",
  "kragen",
  "verschluss",
  "abschluss",
  "taschenform",
  "material",
  "konstruktion",
  "detail",
] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export const DIMENSION_LABEL: Record<Dimension, string> = {
  silhouette: "Silhouette",
  laenge: "Länge",
  kragen: "Kragen / Ausschnitt",
  verschluss: "Verschluss",
  abschluss: "Bündchen & Saum",
  taschenform: "Taschen",
  material: "Material",
  konstruktion: "Konstruktion",
  detail: "Details",
};

export type FeatureDef = {
  id: string;
  label: string;
  dim: Dimension;
  synonyms: string[];
  styles: Affinity;
  applies: Category[];
  explain: string;
  volume?: number; // silhouette effect: -2 eng … +2 weit
  texture?: "glatt" | "struktur" | "flauschig" | "glaenzend";
};

const f = (
  id: string,
  label: string,
  dim: Dimension,
  synonyms: string[],
  styles: Affinity,
  applies: Category[],
  explain: string,
  extra: Partial<FeatureDef> = {}
): FeatureDef => ({
  id,
  label,
  dim,
  synonyms,
  styles,
  applies,
  explain,
  ...extra,
});

const TOP: Category[] = ["oberteil", "jacke"];
const ALL_WEAR: Category[] = ["oberteil", "jacke", "hose"];

export const FEATURES: FeatureDef[] = [
  // Silhouette
  f(
    "slim",
    "Slim",
    "silhouette",
    ["slim", "schmal", "eng", "fitted", "tailliert"],
    { oldMoney: 0.6 },
    ALL_WEAR,
    "Liegt nah am Körper, wirkt aufgeräumt und streckt.",
    { volume: -1 }
  ),
  f(
    "skinny",
    "Skinny",
    "silhouette",
    ["skinny", "hauteng"],
    { retro: 0.4 },
    ["hose"],
    "Sehr eng; braucht oben Volumen als Gegengewicht.",
    { volume: -2 }
  ),
  f(
    "regular",
    "Regular",
    "silhouette",
    ["regular", "normal geschnitten", "klassisch geschnitten"],
    { oldMoney: 0.5 },
    ALL_WEAR,
    "Neutrale Weite, lässt sich mit allem kombinieren.",
    { volume: 0 }
  ),
  f(
    "straight",
    "Straight",
    "silhouette",
    ["straight", "gerade", "gerader schnitt"],
    { oldMoney: 0.6, retro: 0.5 },
    ["hose"],
    "Gerade Linie von Hüfte bis Saum: zeitlos, weder eng noch weit.",
    { volume: 0 }
  ),
  f(
    "tapered",
    "Tapered",
    "silhouette",
    ["tapered", "zulaufend"],
    { streetwear: 0.5 },
    ["hose"],
    "Oben bequem, unten schmal: betont Schuhe und wirkt sportlich.",
    { volume: 0 }
  ),
  f(
    "relaxed",
    "Relaxed",
    "silhouette",
    ["relaxed", "locker", "loose"],
    { streetwear: 0.5, retro: 0.5 },
    ALL_WEAR,
    "Bequeme Mehrweite ohne Übergröße.",
    { volume: 1 }
  ),
  f(
    "boxy",
    "Boxy",
    "silhouette",
    ["boxy", "kastig"],
    { streetwear: 0.9 },
    TOP,
    "Breit und gerade, oft kürzer: moderne, kastige Streetwear-Form.",
    { volume: 1.5 }
  ),
  f(
    "oversized",
    "Oversized",
    "silhouette",
    ["oversized", "oversize", "uebergroesse"],
    { streetwear: 0.9 },
    ALL_WEAR,
    "Bewusst zu groß: lässig, braucht ein schmaleres Gegenstück.",
    { volume: 2 }
  ),
  f(
    "wide",
    "Weit / Wide Leg",
    "silhouette",
    ["wide leg", "weit", "baggy", "wide"],
    { streetwear: 0.8, retro: 0.4 },
    ["hose"],
    "Viel Stoff am Bein: entspannt, Skater- und 90er-Anmutung.",
    { volume: 2 }
  ),
  f(
    "flared",
    "Ausgestellt",
    "silhouette",
    ["flared", "ausgestellt", "bootcut", "schlag"],
    { retro: 0.9 },
    ["hose"],
    "Unten weiter: typisch 70er, verlängert optisch das Bein.",
    { volume: 1 }
  ),
  // Länge
  f(
    "cropped",
    "Cropped",
    "laenge",
    ["cropped", "kurz geschnitten", "crop"],
    { streetwear: 0.8, retro: 0.3 },
    TOP,
    "Endet über der Hüfte: zeigt den Bund und lässt die Beine länger wirken."
  ),
  f(
    "hueftlang",
    "Hüftlang",
    "laenge",
    ["hueftlang", "regulaere laenge"],
    { oldMoney: 0.4 },
    TOP,
    "Klassische Länge, deckt den Bund."
  ),
  f(
    "longline",
    "Longline / lang",
    "laenge",
    ["longline", "lang geschnitten", "knielang", "lang"],
    { streetwear: 0.5, oldMoney: 0.4 },
    TOP,
    "Über die Hüfte hinaus: streckt den Oberkörper, gut im Lagenlook."
  ),
  f(
    "ankle",
    "Knöchellang",
    "laenge",
    ["knoechellang", "ankle", "7/8"],
    { oldMoney: 0.5 },
    ["hose"],
    "Zeigt Knöchel oder Socke, setzt Schuhe in Szene."
  ),
  // Kragen
  f(
    "rundhals",
    "Rundhals",
    "kragen",
    ["rundhals", "crew neck", "crewneck"],
    { streetwear: 0.5, retro: 0.4 },
    TOP,
    "Schlicht und sportlich; ideal unter Jacken."
  ),
  f(
    "vneck",
    "V-Ausschnitt",
    "kragen",
    ["v-ausschnitt", "v neck", "v-neck"],
    { oldMoney: 0.6 },
    TOP,
    "Öffnet das Gesicht, lässt einen Hemdkragen darunter zu."
  ),
  f(
    "stehkragen",
    "Stehkragen",
    "kragen",
    ["stehkragen", "stand collar", "mock neck", "funnel neck", "funnel-neck"],
    { streetwear: 0.5, oldMoney: 0.5 },
    TOP,
    "Steht am Hals: clean und modern, schützt vor Wind."
  ),
  f(
    "hemdkragen",
    "Hemdkragen",
    "kragen",
    ["hemdkragen", "spread collar", "button-down kragen"],
    { oldMoney: 0.8 },
    TOP,
    "Klassisch; macht jedes Teil formeller."
  ),
  f(
    "polokragen",
    "Polokragen",
    "kragen",
    ["polokragen", "polo collar"],
    { oldMoney: 0.8, retro: 0.4 },
    TOP,
    "Sportlich-elegant, Tennis- und Clubanmutung."
  ),
  f(
    "rollkragen_f",
    "Rollkragen",
    "kragen",
    ["rollkragen", "turtleneck"],
    { oldMoney: 0.8 },
    TOP,
    "Umschließt den Hals: ruhig, warm, intellektuell-elegant."
  ),
  f(
    "kapuze",
    "Kapuze",
    "kragen",
    ["kapuze", "hood", "hooded"],
    { streetwear: 0.9 },
    TOP,
    "Sportlich und lässig; bringt Volumen an Hals und Schultern."
  ),
  f(
    "reverskragen",
    "Reverskragen",
    "kragen",
    ["revers", "reverskragen", "lapel"],
    { oldMoney: 0.9 },
    ["jacke"],
    "Sakko- und Mantelkragen: rahmt das Gesicht, sehr formell."
  ),
  f(
    "fellkragen",
    "Fellkragen",
    "kragen",
    ["fellkragen", "fur collar", "shearling kragen"],
    { oldMoney: 0.5, retro: 0.6 },
    ["jacke"],
    "Weicher, voluminöser Kragen: Winterluxus und 70er-Flair."
  ),
  f(
    "college_kragen",
    "Strickkragen (College)",
    "kragen",
    ["strickkragen", "ripp kragen", "college kragen"],
    { retro: 0.9 },
    ["jacke"],
    "Gerippter Kragen der Varsity- und Bomberjacke."
  ),
  // Verschluss
  f(
    "zip",
    "Reißverschluss",
    "verschluss",
    ["zip", "reissverschluss", "zipper", "full zip"],
    { streetwear: 0.7 },
    TOP,
    "Funktional und sportlich; offen getragen wird daraus eine Lage."
  ),
  f(
    "halfzip_f",
    "Half-Zip",
    "verschluss",
    ["half-zip", "half zip", "quarter zip", "troyer"],
    { oldMoney: 0.8, streetwear: 0.3 },
    ["oberteil"],
    "Kurzer Reißverschluss am Hals: sportlich-elegant, der Old-Money-Klassiker."
  ),
  f(
    "knoepfe",
    "Knöpfe",
    "verschluss",
    ["knoepfe", "geknoepft", "buttons", "knopfleiste"],
    { oldMoney: 0.7 },
    TOP,
    "Klassischer, ruhiger Verschluss."
  ),
  f(
    "druckknoepfe",
    "Druckknöpfe",
    "verschluss",
    ["druckknoepfe", "snaps", "snap buttons"],
    { streetwear: 0.5, retro: 0.6 },
    TOP,
    "Workwear- und Varsity-Detail."
  ),
  f(
    "knebel",
    "Knebelknöpfe",
    "verschluss",
    ["knebel", "knebelknoepfe", "toggles", "frog"],
    { retro: 0.7, oldMoney: 0.4 },
    TOP,
    "Dufflecoat- oder Chinoiserie-Detail; wirkt handwerklich und besonders."
  ),
  f(
    "kordelzug",
    "Kordelzug",
    "verschluss",
    ["kordel", "kordelzug", "drawstring"],
    { streetwear: 0.7 },
    ["oberteil", "hose", "jacke"],
    "Sportlicher, verstellbarer Abschluss."
  ),
  // Bündchen & Saum
  f(
    "rippbuendchen",
    "Rippbündchen",
    "abschluss",
    ["rippbuendchen", "buendchen", "ribbed cuffs", "rib"],
    { streetwear: 0.7, retro: 0.6 },
    ALL_WEAR,
    "Fasst Saum und Ärmel: lässt Weite oben bauschen, Bomber- und Sweat-Look."
  ),
  f(
    "offener_saum",
    "Offener Saum",
    "abschluss",
    ["offener saum", "gerader saum", "raw hem", "offene kante"],
    { oldMoney: 0.5 },
    ALL_WEAR,
    "Fällt gerade: ruhiger, erwachsener."
  ),
  f(
    "gummizug",
    "Gummizug",
    "abschluss",
    ["gummizug", "elastic", "elastischer bund"],
    { streetwear: 0.7 },
    ["hose", "oberteil"],
    "Bequem und sportlich."
  ),
  // Taschen
  f(
    "brusttasche",
    "Brusttasche",
    "taschenform",
    ["brusttasche", "chest pocket", "pocket"],
    { retro: 0.5, oldMoney: 0.4 },
    TOP,
    "Kleines Detail, das Workwear- oder Hemd-Charakter gibt."
  ),
  f(
    "kaenguru",
    "Kängurutasche",
    "taschenform",
    ["kaengurutasche", "kangaroo pocket"],
    { streetwear: 0.8 },
    ["oberteil"],
    "Typisch Hoodie: sportlich und funktional."
  ),
  f(
    "pattentaschen",
    "Pattentaschen",
    "taschenform",
    ["pattentaschen", "flap pockets", "patte"],
    { oldMoney: 0.6, retro: 0.4 },
    TOP,
    "Klappe über der Tasche: Jacken- und Workwear-Detail."
  ),
  f(
    "cargotaschen",
    "Cargotaschen",
    "taschenform",
    ["cargotasche", "cargotaschen", "cargo pockets", "cargo"],
    { streetwear: 0.9 },
    ["hose", "jacke"],
    "Aufgesetzte Seitentaschen: Utility- und Military-Look."
  ),
  f(
    "aufgesetzt",
    "Aufgesetzte Taschen",
    "taschenform",
    ["aufgesetzte taschen", "patch pockets", "pocket"],
    { retro: 0.6, streetwear: 0.4 },
    TOP,
    "Locker und handwerklich: Overshirt und Chore-Jacket."
  ),
  // Material
  f(
    "jersey",
    "Jersey",
    "material",
    ["jersey stoff", "baumwolljersey", "heavyweight", "heavy cotton"],
    { streetwear: 0.7 },
    ["oberteil"],
    "Weicher Maschenstoff; schwere Qualität wirkt hochwertiger.",
    { texture: "glatt" }
  ),
  f(
    "sweat",
    "Sweat / Fleece",
    "material",
    ["sweat", "fleece", "french terry", "frottee"],
    { streetwear: 0.9 },
    ALL_WEAR,
    "Gemütlich und sportlich.",
    { texture: "flauschig" }
  ),
  f(
    "strick",
    "Strick",
    "material",
    ["strick", "knit", "gestrickt", "wolle", "merino"],
    { oldMoney: 0.8, retro: 0.4 },
    TOP,
    "Sichtbare Struktur, warm und wertig.",
    { texture: "struktur" }
  ),
  f(
    "kaschmir",
    "Kaschmir",
    "material",
    ["kaschmir", "cashmere"],
    { oldMoney: 1 },
    TOP,
    "Sehr weich, leiser Luxus.",
    { texture: "flauschig" }
  ),
  f(
    "zopfstrick_f",
    "Zopfstrick",
    "material",
    ["zopfstrick", "cable knit"],
    { oldMoney: 0.9 },
    TOP,
    "Plastisches Strickmuster: Herbst, Tradition, Country Club.",
    { texture: "struktur" }
  ),
  f(
    "leder",
    "Leder",
    "material",
    ["leder", "leather", "lack", "lackleder"],
    { oldMoney: 0.5, streetwear: 0.5, retro: 0.6 },
    ["jacke", "hose", "schuhe", "tasche", "accessoire"],
    "Glatt und kantig; bringt Härte und Wertigkeit.",
    { texture: "glaenzend" }
  ),
  f(
    "wildleder",
    "Wildleder",
    "material",
    ["wildleder", "suede", "veloursleder"],
    { oldMoney: 0.7, retro: 0.6 },
    ["jacke", "schuhe", "tasche"],
    "Matt und weich; wärmer und lässiger als Glattleder.",
    { texture: "flauschig" }
  ),
  f(
    "denim",
    "Denim",
    "material",
    ["denim stoff", "jeansstoff", "raw denim"],
    { retro: 0.7, streetwear: 0.6 },
    ["hose", "jacke"],
    "Robuster Köper, altert mit dem Träger.",
    { texture: "struktur" }
  ),
  f(
    "nylon",
    "Nylon",
    "material",
    ["nylon", "polyester", "ripstop", "tricot", "shell"],
    { streetwear: 0.8, retro: 0.6 },
    ALL_WEAR,
    "Leicht, glänzend, technisch: Track- und Gorpcore-Look.",
    { texture: "glaenzend" }
  ),
  f(
    "satin",
    "Satin",
    "material",
    ["satin", "seide", "silk"],
    { retro: 0.6, oldMoney: 0.4 },
    ALL_WEAR,
    "Glanz und Fall; Bomber- und Souvenir-Jacken.",
    { texture: "glaenzend" }
  ),
  f(
    "flanell",
    "Flanell",
    "material",
    ["flanell", "flannel"],
    { retro: 0.6, streetwear: 0.4 },
    TOP,
    "Weich angerauht, oft kariert: Holzfäller-, Grunge- und Workwear-Look.",
    { texture: "flauschig" }
  ),
  f(
    "cord",
    "Cord",
    "material",
    ["cord", "corduroy", "cordstoff"],
    { retro: 0.8, oldMoney: 0.4 },
    ALL_WEAR,
    "Rippen-Struktur: 70er und Herbst.",
    { texture: "struktur" }
  ),
  f(
    "tweed",
    "Tweed",
    "material",
    ["tweed", "fischgrat", "herringbone"],
    { oldMoney: 0.9 },
    ["jacke", "hose", "kopf"],
    "Rauer Wollstoff: britische Landhaus-Tradition.",
    { texture: "struktur" }
  ),
  f(
    "kunstfell",
    "Kunstfell / Teddy",
    "material",
    ["kunstfell", "faux fur", "teddy", "sherpa", "shearling"],
    { retro: 0.6, oldMoney: 0.4 },
    ["jacke", "kopf"],
    "Voluminös und weich: Statement und Wärme.",
    { texture: "flauschig" }
  ),
  f(
    "canvas",
    "Canvas / Segeltuch",
    "material",
    ["canvas", "segeltuch", "duck canvas"],
    { streetwear: 0.6, retro: 0.4 },
    ["jacke", "hose", "schuhe", "tasche"],
    "Fester Baumwollstoff: Workwear.",
    { texture: "struktur" }
  ),
  f(
    "wolle_tuch",
    "Wolltuch",
    "material",
    ["wolltuch", "loden", "melton", "wollstoff"],
    { oldMoney: 0.9 },
    ["jacke", "hose"],
    "Dicht und matt: Mäntel und Blousons.",
    { texture: "struktur" }
  ),
  // Konstruktion
  f(
    "wendbar",
    "Wendbar",
    "konstruktion",
    ["wendbar", "reversible", "2-in-1", "beidseitig"],
    { streetwear: 0.6 },
    TOP,
    "Zwei Seiten, zwei Looks; die Innenseite blitzt an Kragen und Bündchen."
  ),
  f(
    "hybrid",
    "Hybrid",
    "konstruktion",
    ["hybrid", "materialmix", "mixed fabric"],
    { streetwear: 0.7 },
    ALL_WEAR,
    "Zwei Materialien in einem Teil, z. B. Strick mit Nylon."
  ),
  f(
    "ueberschnitten",
    "Überschnittene Schulter",
    "konstruktion",
    ["ueberschnittene schulter", "dropped shoulder", "drop shoulder"],
    { streetwear: 0.8 },
    TOP,
    "Schulternaht sitzt auf dem Oberarm: lässig und breiter."
  ),
  f(
    "raglan",
    "Raglanärmel",
    "konstruktion",
    ["raglan"],
    { retro: 0.7, streetwear: 0.4 },
    TOP,
    "Diagonale Ärmelnaht bis zum Kragen: sportlich, 70er/80er."
  ),
  f(
    "bundfalten",
    "Bundfalten",
    "konstruktion",
    ["bundfalte", "bundfalten", "pleated", "pleats"],
    { oldMoney: 0.9, retro: 0.4 },
    ["hose"],
    "Mehr Weite an der Hüfte, fließender Fall: elegant."
  ),
  f(
    "doppelknie",
    "Doppelknie",
    "konstruktion",
    ["doppelknie", "double knee"],
    { streetwear: 0.8 },
    ["hose"],
    "Verstärkte Knie: Workwear-Detail."
  ),
  f(
    "gesteppt",
    "Gesteppt",
    "konstruktion",
    ["gesteppt", "quilted", "steppung"],
    { oldMoney: 0.7, streetwear: 0.4 },
    ["jacke", "oberteil"],
    "Steppnähte geben Struktur und Wärme."
  ),
  f(
    "distressed",
    "Distressed",
    "konstruktion",
    ["distressed", "destroyed", "ripped", "used look"],
    { streetwear: 0.8, retro: 0.4 },
    ["hose", "jacke", "oberteil"],
    "Gezielt abgenutzt: rauer, rockiger."
  ),
  f(
    "passe",
    "Passe",
    "konstruktion",
    ["passe", "yoke"],
    { retro: 0.5 },
    ALL_WEAR,
    "Quernaht an Schulter oder Gesäß: gibt Form und Western-Anklang."
  ),
  f(
    "tailored_f",
    "Tailored",
    "konstruktion",
    ["tailored", "massgeschneidert", "scharfe buegelfalte"],
    { oldMoney: 1 },
    ALL_WEAR,
    "Klare Linien und Bügelfalte: die eleganteste Wirkung."
  ),
  // Details
  f(
    "seitenstreifen_f",
    "Seitenstreifen",
    "detail",
    ["seitenstreifen", "side stripe", "piping", "paspel"],
    { retro: 0.9, streetwear: 0.6 },
    ALL_WEAR,
    "Streifen entlang Arm oder Bein: Track-Look der 70er–00er."
  ),
  f(
    "patch",
    "Patch / Aufnäher",
    "detail",
    ["patch", "aufnaeher", "racing patch", "badge"],
    { retro: 0.8, streetwear: 0.6 },
    TOP,
    "Erzählt eine Geschichte: Varsity, Racing, Military."
  ),
  f(
    "stickerei",
    "Stickerei",
    "detail",
    ["stickerei", "bestickt", "embroidered", "embroidery"],
    { oldMoney: 0.5, retro: 0.6 },
    ALL_WEAR,
    "Feines Logo oder Motiv: wertiger als ein Druck."
  ),
  f(
    "print",
    "Großer Print",
    "detail",
    ["print", "grafik", "graphic", "logo print", "bedruckt"],
    { streetwear: 0.9 },
    ["oberteil"],
    "Statement-Fläche: das Teil wird zum Mittelpunkt."
  ),
  f(
    "kontrast",
    "Kontrast-Einfassung",
    "detail",
    ["kontrast", "ringer", "einfassung", "contrast trim"],
    { retro: 0.8 },
    TOP,
    "Farbige Kanten an Kragen und Ärmeln: 70er-Ringer-Look."
  ),
  f(
    "fell_detail",
    "Fellbesatz",
    "detail",
    ["fellbesatz", "fur trim"],
    { oldMoney: 0.4, retro: 0.5 },
    ["jacke", "kopf"],
    "Weicher Rahmen an Kragen oder Kapuze."
  ),
];

export const ITEM_BY_ID = new Map(ITEMS.map((x) => [x.id, x]));
export const FEATURE_BY_ID = new Map(FEATURES.map((x) => [x.id, x]));

/** Items of one category. */
export const itemsIn = (c: Category) => ITEMS.filter((x) => x.category === c);

/** Features that make sense for a category, grouped by dimension. */
export const featuresFor = (c: Category) => {
  const out: Partial<Record<Dimension, FeatureDef[]>> = {};
  for (const fd of FEATURES)
    if (fd.applies.includes(c)) (out[fd.dim] ??= []).push(fd);
  return out;
};
