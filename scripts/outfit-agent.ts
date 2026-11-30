// Outfit agent CLI. Generates colour combinations + example images for
// Jeans, Hoodie, Schuhe, Mütze, Jogger and T-Shirt, and learns from links.
//
//   pnpm outfit:start                         agent + built-in 30s feeder
//   pnpm outfit:agent                         agent only (waits for queue/inbox)
//   pnpm outfit:feeder [--interval 30]        feeder only (another process)
//   pnpm outfit link <url> [--note "..."]     learn from a link, then show 3 looks
//   pnpm outfit generate [--count 4] [--style oldMoney|streetwear|retro|mix]
//                        [--bottom jeans|jogger] [--focus hoodie] [--color navy]
//   pnpm outfit prefs                         show the learned taste profile

import { parseArgs } from "node:util";
import { describePreferences } from "../lib/outfit/preferences";
import { linkRequestSchema, outfitRequestSchema } from "../lib/outfit/request";
import {
  PATHS,
  ensureDirs,
  learnFromLink,
  loadPrefs,
  log,
  produceOutfits,
  startFeeder,
  startWatcher,
} from "./outfit/runtime";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    note: { type: "string" },
    "no-fetch": { type: "boolean" },
    count: { type: "string" },
    style: { type: "string" },
    bottom: { type: "string" },
    focus: { type: "string" },
    color: { type: "string" },
    mood: { type: "string" },
    seed: { type: "string" },
    interval: { type: "string", default: "30" },
  },
});

const [command = "help", arg] = positionals;
const num = (v?: string) => (v === undefined ? undefined : Number(v));

const main = async () => {
  await ensureDirs();
  switch (command) {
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
      });
      await produceOutfits(req);
      log(`Galerie: ${PATHS.gallery}`);
      return;
    }
    case "link": {
      const req = linkRequestSchema.parse({
        type: "link",
        url: arg,
        note: values.note,
      });
      await learnFromLink(req, { fetch: !values["no-fetch"] });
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
