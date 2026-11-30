// Static HTML gallery for the generated outfits. Reloads itself every 30s so
// it keeps up with the feeder.

import { STYLE_DEFS } from "./catalog";
import type { Outfit } from "./generator";
import { describePreferences, type Preferences } from "./preferences";

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export type PhotoIndex = Record<string, { file: string; model: string }>;

export const renderGallery = (
  outfits: Outfit[],
  prefs: Preferences,
  photos: PhotoIndex = {}
) => {
  const d = describePreferences(prefs);
  const lastLinks = prefs.links
    .slice(-5)
    .reverse()
    .map(
      (l) =>
        `<li><a href="${esc(l.url)}" rel="noreferrer">${esc(l.title ?? l.url)}</a></li>`
    )
    .join("");
  const cards = outfits
    .map((o) => {
      const style = o.fusionWith
        ? `${STYLE_DEFS[o.style].label} × ${STYLE_DEFS[o.fusionWith].label}`
        : STYLE_DEFS[o.style].label;
      return `<article>
  ${
    photos[o.id]
      ? `<img src="${esc(photos[o.id].file)}" alt="${esc(style)} Outfit, Foto" loading="lazy"><details class="sketch"><summary>Zeichnung mit Farbcodes</summary><img src="images/${esc(o.id)}.svg" alt="" loading="lazy"></details>`
      : `<img src="images/${esc(o.id)}.svg" alt="${esc(style)} Outfit" loading="lazy">`
  }
  <div class="meta">
    <span class="tag">${esc(style)}</span><span class="tag">${esc(o.harmony)}</span><span class="tag">Profil v${o.prefsVersion}</span>${photos[o.id] ? `<span class="tag">Foto · ${esc(photos[o.id].model)}</span>` : ""}
    <p>${esc(o.description)}</p>
    <details><summary>Prompt für KI-Bildgenerator</summary><textarea readonly rows="5">${esc(o.imagePrompt)}</textarea></details>
    <time>${esc(o.createdAt.replace("T", " ").slice(0, 19))}</time>
  </div>
</article>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="refresh" content="30">
<title>Outfit-Generator</title>
<style>
:root{--bg:#f6f4ef;--fg:#1d1d1f;--muted:#66666b;--card:#fff;--line:#e3dfd6}
@media (prefers-color-scheme:dark){:root{--bg:#151516;--fg:#f2f2f2;--muted:#a3a3a8;--card:#202022;--line:#333}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,sans-serif}
header{padding:24px 16px 8px;max-width:1200px;margin:auto}h1{margin:0 0 4px;font-size:26px}
.prefs{color:var(--muted);font-size:14px}.prefs b{color:var(--fg)}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;padding:16px;max-width:1200px;margin:auto}
article{background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden}
article img{width:100%;display:block}.meta{padding:12px 14px}.meta p{margin:8px 0;font-size:13px}
.tag{display:inline-block;font-size:11px;border:1px solid var(--line);border-radius:99px;padding:1px 8px;margin-right:4px}
textarea{width:100%;font:12px ui-monospace,monospace;background:transparent;color:var(--fg);border:1px solid var(--line);border-radius:8px}
.sketch summary{font-size:12px;padding:6px 14px;cursor:pointer;color:var(--muted)}
time{font-size:11px;color:var(--muted)}ul{margin:4px 0;padding-left:18px}
</style></head><body>
<header>
<h1>Outfit-Generator</h1>
<div class="prefs">Geschmacksprofil v${d.version} aus ${d.links} Link(s) · Stile: <b>${esc(d.styleShare)}</b><br>
Lieblingsfarben: <b>${esc(d.topColors.join(", ") || "–")}</b> · Muster: <b>${esc(d.topPatterns.join(", ") || "–")}</b> · Schnitte: <b>${esc(d.topCuts.join(", ") || "–")}</b>
${lastLinks ? `<br>Letzte Links:<ul>${lastLinks}</ul>` : ""}</div>
</header>
<main>
${cards || "<p>Noch keine Outfits. Starte den Agenten mit <code>pnpm outfit:start</code>.</p>"}
</main>
</body></html>`;
};
