// Builds outfit-agent/web/outfit-studio.html: one self-contained page that
// runs the generator in the browser and shows a new look every 30 seconds.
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
  const template = await readFile(join(webDir, "template.html"), "utf8");
  const out = template.replace("/*__OUTFIT_LIB__*/", () => lib);
  await writeFile(join(webDir, "outfit-studio.html"), out);
  console.log(
    `outfit-studio.html geschrieben (${Math.round(out.length / 1024)} KB)`
  );
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
