// Outfit agent CLI. Generates colour combinations + example images for
// Jeans, Hoodie, Schuhe, Mütze, Jogger and T-Shirt, and learns from links.
//
//   pnpm outfit:start                         agent + built-in 30s feeder
//   pnpm outfit:agent                         agent only (waits for queue/inbox)
//   pnpm outfit:feeder [--interval 30]        feeder only (another process)
//   pnpm outfit link <url> [--note "..."] [--weight 0.5]
//                                             learn from a link (weight <1 = counts less), then show 3 looks
//   pnpm outfit generate [--count 4] [--style oldMoney|streetwear|retro|mix]
//                        [--bottom jeans|jogger] [--focus hoodie] [--color navy]
//                        [--photo]  also order a photorealistic image
//   pnpm outfit photo [--style retro ...]     one outfit + photo right away
//   pnpm outfit prefs                         show the learned taste profile
//
// Photos need OPENAI_API_KEY (e.g. in .env); see outfit-agent/README.md.

import { parseArgs } from "node:util";
import { describePreferences } from "../lib/outfit/preferences";
import { linkRequestSchema, outfitRequestSchema } from "../lib/outfit/request";
import {
  PATHS,
  ensureDirs,
  learnFromLink,
  loadPrefs,
  log,
  pendingPhotos,
  photographer,
  produceOutfits,
  startFeeder,
  startWatcher,
} from "./outfit/runtime";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    note: { type: "string" },
    "no-fetch": { type: "boolean" },
    weight: { type: "string" },
    count: { type: "string" },
    style: { type: "string" },
    bottom: { type: "string" },
    focus: { type: "string" },
    color: { type: "string" },
    mood: { type: "string" },
    seed: { type: "string" },
    photo: { type: "boolean" },
    interval: { type: "string", default: "30" },
  },
});

const [command = "help", arg] = positionals;
const num = (v?: string) => (v === undefined ? undefined : Number(v));

const describePhotos = () => {
  const c = photographer().config;
  return c.enabled
    ? `Fotos an: ${c.models.join(" → ")}, ${c.quality}, ${c.size}, jedes ${c.every || "–"}. Outfit, max. ${c.dailyLimit}/Tag`
    : "Fotos aus (OPENAI_API_KEY fehlt oder OUTFIT_PHOTOS=off)";
};

const main = async () => {
  await ensureDirs();
  if (["start", "agent", "photo"].includes(command) || values.photo)
    log(describePhotos());
  switch (command) {
    case "photo":
    case "generate": {
      const req = outfitRequestSchema.parse({
        type: "outfit",
        count: num(values.count) ?? 1,
        style: values.style,
        bottom: values.bottom,
        focus: values.focus,
        colorHint: values.color,
        mood: values.mood,
        seed: num(values.seed),
        photo: command === "photo" || values.photo,
      });
      await produceOutfits(req);
      await pendingPhotos();
      log(`Galerie: ${PATHS.gallery}`);
      return;
    }
    case "link": {
      const req = linkRequestSchema.parse({
        type: "link",
        url: arg,
        note: values.note,
      });
      await learnFromLink(req, {
        fetch: !values["no-fetch"],
        weight: num(values.weight),
      });
      await pendingPhotos();
      log(`Galerie: ${PATHS.gallery}`);
      return;
    }
    case "prefs": {
      console.log(describePreferences(await loadPrefs()));
      return;
    }
    case "agent": {
      log(`Agent läuft. Queue: ${PATHS.queue} · Link-Inbox: ${PATHS.inbox}`);
      startWatcher();
      return; // interval keeps the process alive
    }
    case "feeder": {
      const sec = Number(values.interval);
      log(`Feeder läuft, alle ${sec}s ein Auftrag → ${PATHS.queue}`);
      startFeeder(sec);
      return;
    }
    case "start": {
      const sec = Number(values.interval);
      log(
        `Agent + Feeder (${sec}s). Galerie: ${PATHS.gallery} · Links in: ${PATHS.inbox}`
      );
      startWatcher();
      startFeeder(sec);
      return;
    }
    default:
      console.log(
        "Befehle: start | agent | feeder [--interval 30] | link <url> [--note ...] | generate [--count n ...] | prefs"
      );
  }
};

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
