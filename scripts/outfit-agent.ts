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
//   pnpm outfit pattern --garment hoodie [--fit boxy] [--size M] [--length cropped]
//                       [--zip full|half] [--sleeve long] [--pocket] [--no-cuffs] [--short]
//                                             sewing pattern as 1:1 SVG and A4 PDF
//   pnpm outfit prefs                         show the learned taste profile
//
// Photos need OPENAI_API_KEY (e.g. in .env); see outfit-agent/README.md.

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  draftPattern,
  FITS_FOR,
  type BodyLength,
  type Fit,
} from "../lib/pattern/draft";
import {
  buildSheet,
  fabricEstimate,
  pdfPages,
  sheetToPdf,
  sheetToSvg,
} from "../lib/pattern/sheet";
import { measurementsFor, SIZES } from "../lib/pattern/sizes";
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
    garment: { type: "string" },
    fit: { type: "string" },
    size: { type: "string", default: "M" },
    length: { type: "string" },
    zip: { type: "string" },
    sleeve: { type: "string" },
    pocket: { type: "boolean" },
    "no-cuffs": { type: "boolean" },
    short: { type: "boolean" },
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
    case "pattern": {
      const garments = [
        "tshirt",
        "hoodie",
        "jogger",
        "jeans",
        "muetze",
      ] as const;
      const garment = garments.find((g) => g === values.garment);
      if (!garment)
        throw new Error(
          `--garment muss eines davon sein: ${garments.join(", ")}`
        );
      const size = SIZES.find((s) => s === values.size?.toUpperCase());
      if (!size)
        throw new Error(`--size muss eines davon sein: ${SIZES.join(", ")}`);
      const pattern = draftPattern(measurementsFor(size), {
        garment,
        fit: (values.fit ?? FITS_FOR[garment][0]) as Fit,
        length: values.length as BodyLength | undefined,
        zip: values.zip as "full" | "half" | undefined,
        sleeve: values.sleeve as "short" | "long" | undefined,
        pocket: values.pocket,
        cuffs: !values["no-cuffs"],
        short: values.short,
      });
      const sheet = buildSheet(pattern, size);
      const dir = join(PATHS.output, "patterns");
      await mkdir(dir, { recursive: true });
      const base = join(dir, `colup-${garment}-${pattern.options.fit}-${size}`);
      await writeFile(`${base}.svg`, sheetToSvg(sheet));
      await writeFile(`${base}.pdf`, sheetToPdf(sheet));
      log(
        `${pattern.title}, Größe ${size}: ${pattern.pieces.length} Teile, ca. ${fabricEstimate(pattern)} m Stoff`
      );
      for (const s of pattern.seams)
        log(`  ${s.name}: ${s.a.toFixed(1)} / ${s.b.toFixed(1)} cm`);
      log(`SVG (1:1): ${base}.svg`);
      log(`PDF (A4, ${pdfPages(sheet)} Seiten): ${base}.pdf`);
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
        "Befehle: start | agent | feeder [--interval 30] | link <url> [--note ...] | generate [--count n ...] | pattern --garment hoodie [--fit boxy] [--size M] | prefs"
      );
  }
};

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
