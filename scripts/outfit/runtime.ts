// File-system side of the outfit agent: profile storage, the message queue,
// the link inbox and the output gallery. Pure logic lives in lib/outfit.

import {
  appendFile,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { GARMENTS, STYLES, type Style } from "../../lib/outfit/catalog";
import { generateOutfit, type Outfit } from "../../lib/outfit/generator";
import { withExtras } from "../../lib/outfit/extras";
import { renderGallery } from "../../lib/outfit/gallery";
import {
  extractPageText,
  extractSignals,
} from "../../lib/outfit/link-analyzer";
import {
  applySignals,
  describePreferences,
  hasSignals,
  normalizePreferences,
  type Preferences,
} from "../../lib/outfit/preferences";
import {
  agentMessageSchema,
  type AgentMessage,
  type LinkRequest,
  type OutfitRequest,
} from "../../lib/outfit/request";
import { renderOutfitSvg } from "../../lib/outfit/render-svg";
import { createPhotographer } from "./photo";

export const ROOT = resolve(process.env.OUTFIT_AGENT_DIR ?? "outfit-agent");
export const PATHS = {
  prefs: join(ROOT, "preferences.json"),
  queue: join(ROOT, "queue"),
  failed: join(ROOT, "queue", "failed"),
  inbox: join(ROOT, "inbox", "links.txt"),
  inboxDone: join(ROOT, "inbox", "links.done.txt"),
  output: join(ROOT, "output"),
  images: join(ROOT, "output", "images"),
  log: join(ROOT, "output", "outfits.jsonl"),
  gallery: join(ROOT, "output", "index.html"),
};
const MAX_GALLERY = 120;
const SAMPLES_AFTER_LINK = 3;

const INBOX_HEADER = `# Einen Link pro Zeile einfügen. Optional nach einem " | " eine Notiz:
# https://www.pinterest.com/pin/123 | mehr Navy und Beige, keine Neonfarben
`;

export const log = (...args: unknown[]) =>
  console.log(`[${new Date().toLocaleTimeString("de-DE")}]`, ...args);

export const ensureDirs = async () => {
  for (const d of [
    PATHS.queue,
    PATHS.failed,
    PATHS.images,
    join(ROOT, "inbox"),
  ])
    await mkdir(d, { recursive: true });
  if (!existsSync(PATHS.inbox)) await writeFile(PATHS.inbox, INBOX_HEADER);
};

export const loadPrefs = async (): Promise<Preferences> => {
  try {
    return normalizePreferences(
      JSON.parse(await readFile(PATHS.prefs, "utf8"))
    );
  } catch {
    return normalizePreferences(undefined);
  }
};

const savePrefs = async (p: Preferences) => {
  const tmp = `${PATHS.prefs}.tmp`;
  await writeFile(tmp, JSON.stringify(p, null, 2) + "\n");
  await rename(tmp, PATHS.prefs);
};

// --- outfits ---------------------------------------------------------------

const readLog = async (): Promise<Outfit[]> => {
  try {
    return (await readFile(PATHS.log, "utf8"))
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l) as Outfit);
  } catch {
    return [];
  }
};

const rebuildGallery = async (prefs: Preferences) => {
  const all = await readLog();
  const keep = all.slice(-MAX_GALLERY);
  if (keep.length < all.length) {
    const keepIds = new Set(keep.map((o) => o.id));
    for (const o of all)
      if (!keepIds.has(o.id))
        await rm(join(PATHS.images, `${o.id}.svg`), { force: true });
    await writeFile(
      PATHS.log,
      keep.map((o) => JSON.stringify(o)).join("\n") + "\n"
    );
  }
  const photos = await photographer().photoIndex();
  await writeFile(
    PATHS.gallery,
    renderGallery([...keep].reverse(), prefs, photos)
  );
};

// --- photos ----------------------------------------------------------------

let photographerInstance: ReturnType<typeof createPhotographer> | undefined;
export const photographer = () =>
  (photographerInstance ??= createPhotographer(PATHS.output));

// Photos take a while; they run one after another in the background so the
// 30s rhythm of drawn outfits never waits for them.
let photoChain: Promise<unknown> = Promise.resolve();
export const pendingPhotos = () => photoChain;

const queuePhoto = (outfit: Outfit, requested: boolean) => {
  photoChain = photoChain.then(async () => {
    try {
      const r = await photographer().maybe(outfit, requested);
      if (!r.made) {
        if (requested) log(`Kein Foto für ${outfit.id}: ${r.reason}.`);
        return;
      }
      log(`Foto für ${outfit.id} erstellt (${r.model}, ${r.reason}).`);
      await rebuildGallery(await loadPrefs());
    } catch (e) {
      log(
        `Foto für ${outfit.id} fehlgeschlagen: ${e instanceof Error ? e.message : e}`
      );
    }
  });
};

export const produceOutfits = async (
  req: Partial<OutfitRequest>,
  prefs?: Preferences
) => {
  await ensureDirs();
  const p = prefs ?? (await loadPrefs()); // re-read every time: links update it live
  const count = req.count ?? 1;
  const made: Outfit[] = [];
  for (let i = 0; i < count; i++) {
    const outfit = withExtras(
      generateOutfit(
        {
          ...req,
          id: req.id && count > 1 ? `${req.id}-${i + 1}` : req.id,
          seed: req.seed !== undefined ? req.seed + i : undefined,
        },
        p
      ),
      p,
      req.mood
    );
    await writeFile(
      join(PATHS.images, `${outfit.id}.svg`),
      renderOutfitSvg(outfit)
    );
    await appendFile(PATHS.log, JSON.stringify(outfit) + "\n");
    made.push(outfit);
    log(`Outfit ${outfit.id}: ${outfit.description}`);
    queuePhoto(outfit, !!req.photo && i === 0);
  }
  await rebuildGallery(p);
  return made;
};

// --- links -----------------------------------------------------------------

const fetchPage = async (url: string) => {
  try {
    const res = await fetch(url, {
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; outfit-agent/1.0)",
        "accept-language": "de,en;q=0.8",
      },
      signal: AbortSignal.timeout(12000),
      redirect: "follow",
    });
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const html = (await res.text()).slice(0, 2_000_000);
    return extractPageText(html);
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
};

export const learnFromLink = async (
  req: LinkRequest,
  // weight < 1: count this link less (e.g. ads), > 1: more
  opts: { fetch?: boolean; weight?: number } = {}
) => {
  await ensureDirs();
  const page =
    opts.fetch === false ? { error: "übersprungen" } : await fetchPage(req.url);
  if ("error" in page)
    log(`Seite nicht lesbar (${page.error}) – nutze nur URL und Notiz.`);
  const pageText = "text" in page ? page.text : undefined;
  const w = Math.max(0, Math.min(3, opts.weight ?? 1));
  const raw = extractSignals({ url: req.url, pageText, note: req.note });
  const scale = <T extends Record<string, number | undefined>>(m: T) =>
    Object.fromEntries(
      Object.entries(m).map(([k, v]) => [
        k,
        Math.round((v ?? 0) * w * 100) / 100,
      ])
    ) as T;
  const signals = {
    styles: scale(raw.styles),
    colors: scale(raw.colors),
    patterns: scale(raw.patterns),
    cuts: scale(raw.cuts),
    items: scale(raw.items ?? {}),
    features: scale(raw.features ?? {}),
  };
  if (!hasSignals(signals)) {
    log(
      `Keine Stil-Hinweise in ${req.url} gefunden. Tipp: eine Notiz mitschicken, z. B. "| old money, navy, zopfstrick".`
    );
    return { updated: false as const, signals };
  }
  const prefs = applySignals(await loadPrefs(), {
    url: req.url,
    note: req.note,
    title: "title" in page ? page.title : undefined,
    addedAt: new Date().toISOString(),
    signals,
  });
  await savePrefs(prefs);
  const d = describePreferences(prefs);
  log(
    `Profil v${d.version} aktualisiert. Stile: ${d.styleShare}. Farben: ${d.topColors.join(", ") || "–"}.`
  );
  // show the new direction right away, led by the link's strongest style
  const lead = (Object.entries(signals.styles) as [Style, number][])
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])[0]?.[0];
  for (let i = 0; i < SAMPLES_AFTER_LINK; i++)
    await produceOutfits(
      {
        style: i < SAMPLES_AFTER_LINK - 1 ? lead : undefined,
        mood: req.note,
        photo: i === 0, // one photo per link shows the new direction
      },
      prefs
    );
  return { updated: true as const, signals, prefs };
};

// --- queue & inbox ---------------------------------------------------------

export const enqueue = async (msg: AgentMessage) => {
  await ensureDirs();
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`;
  const tmp = join(PATHS.queue, `.${name}.tmp`);
  await writeFile(tmp, JSON.stringify(msg));
  await rename(tmp, join(PATHS.queue, name)); // atomic: the agent never sees half a file
  return name;
};

export const handleMessage = async (msg: AgentMessage) =>
  msg.type === "link" ? learnFromLink(msg) : produceOutfits(msg);

export const drainQueue = async () => {
  const files = (await readdir(PATHS.queue))
    .filter((f) => f.endsWith(".json") && !f.startsWith("."))
    .sort();
  for (const f of files) {
    const path = join(PATHS.queue, f);
    try {
      const msg = agentMessageSchema.parse(
        JSON.parse(await readFile(path, "utf8"))
      );
      await handleMessage(msg);
      await rm(path);
    } catch (e) {
      log(
        `Nachricht ${f} ungültig/fehlgeschlagen: ${e instanceof Error ? e.message : e}`
      );
      await rename(path, join(PATHS.failed, f));
    }
  }
};

/** "url | note" or "url | note | 1.5" (last column = weight, e.g. 0.5 for ads). */
export const parseInboxLine = (
  line: string
): (LinkRequest & { weight?: number }) | undefined => {
  const t = line.trim();
  if (!t || t.startsWith("#")) return undefined;
  const [url, ...rest] = t.split(" | ");
  try {
    new URL(url.trim());
  } catch {
    return undefined;
  }
  const last = rest.length > 1 ? rest[rest.length - 1].trim() : "";
  const weight = /^\d+(\.\d+)?$/.test(last) ? Number(last) : undefined;
  const note = (weight === undefined ? rest : rest.slice(0, -1))
    .join(" | ")
    .trim();
  return { type: "link", url: url.trim(), note: note || undefined, weight };
};

export const drainInbox = async () => {
  const raw = await readFile(PATHS.inbox, "utf8").catch(() => "");
  const lines = raw.split("\n");
  const links = lines
    .map(parseInboxLine)
    .filter((l): l is LinkRequest & { weight?: number } => !!l);
  if (links.length === 0) return;
  // clear first, so a crash never re-learns the same link twice
  await writeFile(PATHS.inbox, INBOX_HEADER);
  await appendFile(
    PATHS.inboxDone,
    lines.filter((l) => parseInboxLine(l)).join("\n") + "\n"
  );
  for (const { weight, ...l } of links) await learnFromLink(l, { weight });
};

// --- feeder ----------------------------------------------------------------

/**
 * The input agent: every tick it builds a varied outfit request. It walks
 * through styles, garments and bottoms so the stream never repeats itself,
 * and now and then nudges with a colour the profile likes.
 */
export const buildFeederRequest = (
  tick: number,
  prefs: Preferences
): OutfitRequest => {
  const styles = [...STYLES, "mix"] as const;
  const top = describePreferences(prefs).topColors;
  return {
    type: "outfit",
    style: tick % 5 === 4 ? undefined : styles[tick % styles.length], // every 5th: pure preference
    focus: GARMENTS[tick % GARMENTS.length],
    bottom: tick % 2 === 0 ? "jeans" : "jogger",
    colorHint:
      top.length > 0 && tick % 3 === 0 ? top[tick % top.length] : undefined,
    count: 1,
  };
};

export const startFeeder = (
  intervalSec: number,
  onTick?: (n: number) => void
) => {
  let tick = 0;
  const run = async () => {
    const req = buildFeederRequest(tick, await loadPrefs());
    const name = await enqueue(req);
    log(
      `Feeder #${tick}: ${req.style ?? "nach Profil"}, Fokus ${req.focus}, ${req.bottom} → ${name}`
    );
    onTick?.(tick);
    tick++;
  };
  void run();
  return setInterval(() => void run(), intervalSec * 1000);
};

export const startWatcher = (pollMs = 1000) => {
  let busy = false;
  const loop = async () => {
    if (busy) return;
    busy = true;
    try {
      await drainInbox();
      await drainQueue();
    } catch (e) {
      log("Fehler im Agenten:", e);
    } finally {
      busy = false;
    }
  };
  void loop();
  return setInterval(() => void loop(), pollMs);
};
