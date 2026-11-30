// Builds the two self-contained studio pages in outfit-agent/web/: the drawn
// one (outfit-studio.html) and the realistic one (outfit-studio-real.html).
// Both run the generator in the browser and show a new look every 30 seconds.
//
//   pnpm outfit:web

import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// run from the repo root (pnpm does that); esbuild ships with tsx
const root = resolve(process.cwd());
const fromRoot = createRequire(join(root, "package.json"));
const esbuild = createRequire(fromRoot.resolve("tsx"))("esbuild") as {
  build: (o: object) => Promise<{ outputFiles: { text: string }[] }>;
};
const webDir = join(root, "outfit-agent", "web");

const main = async () => {
  const result = await esbuild.build({
    entryPoints: [join(root, "scripts/outfit/web-entry.ts")],
    bundle: true,
    format: "iife",
    globalName: "OutfitLib",
    minify: true,
    target: "es2019",
    write: false,
  });
  const lib = result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  // published URLs of both pages, so each can link to the other
  const links = JSON.parse(
    await readFile(join(webDir, "links.json"), "utf8")
  ) as Record<string, string>;
  const pages = [
    ["template.html", "outfit-studio.html"],
    ["template-real.html", "outfit-studio-real.html"],
    ["template-logo.html", "logo-studio.html"],
    ["template-kollektion.html", "colup-kollektion.html"],
    ["template-colup.html", "colup-studio.html"],
  ];
  for (const [src, dest] of pages) {
    const template = await readFile(join(webDir, src), "utf8");
    const out = template
      .replace("/*__OUTFIT_LIB__*/", () => lib)
      .replace("__STUDIO_URL__", links.studio)
      .replace("__REAL_URL__", links.real)
      .replace("__LOGO_URL__", links.logo ?? "")
      .replace("__KOLLEKTION_URL__", links.kollektion ?? "");
    await writeFile(join(webDir, dest), out);
    console.log(`${dest} geschrieben (${Math.round(out.length / 1024)} KB)`);
  }
  // the four single studios moved into COLUP Studio: their old links point there
  if (links.colup) {
    const moved = await readFile(join(webDir, "template-moved.html"), "utf8");
    const olds = [
      ["Outfit-Studio", "moved-outfit-studio.html", "outfits"],
      ["Outfit-Studio Real", "moved-outfit-studio-real.html", "real"],
      ["Logo-Studio", "moved-logo-studio.html", "logos"],
      ["COLUP Kollektion", "moved-colup-kollektion.html", "kollektion"],
    ];
    for (const [name, dest, tab] of olds) {
      const out = moved
        .replaceAll("__NAME__", name)
        .replace("__TARGET__", `${links.colup}#${tab}`);
      await writeFile(join(webDir, dest), out);
    }
  }
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
