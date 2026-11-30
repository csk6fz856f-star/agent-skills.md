# Outfit-Agent

Erzeugt laufend Farbkombinationen und Beispielbilder für **Jeans, Hoodie,
Schuhe, Mütze, Jogger und T-Shirt** in den Stilwelten **Old Money**,
**Streetwear** und **Retro**, inklusive selbst erfundener Paletten und Muster.
Aus jedem Link, den du schickst, lernt er deinen Geschmack und passt den
Bild-Generator sofort an.

## COLUP Studio (ein Programm für alles)

`web/colup-studio.html` vereint alle Generatoren in einem Programm mit Tabs:

| Tab                | Inhalt                                                                                                                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wunsch             | Freitext-Beschreibung → genaues Formular (Stil, Hose, Farbe/Muster/Schnitt pro Teil, Stimmung, Logo-Richtung, Symbol, Aufbau, Unterzeile, Logofarben). Aktiv, gilt er in allen Studios. |
| Kollektion         | realistische Outfits mit COLUP-Logo als Druck und Webetikett                                                                                                                            |
| Outfits real       | realistische Flat-Lays (Stoffe, Licht, Falten, Untergrund je Stil)                                                                                                                      |
| Outfits gezeichnet | Zeichnungen mit Farbcodes                                                                                                                                                               |
| Logos              | COLUP-Logos in fünf Richtungen, mit Merkliste und SVG-Export                                                                                                                            |
| Profil             | Geschmack aus Links und Notizen lernen, gemerkte Logos                                                                                                                                  |

- **Training pro Studio:** Jedes Studio hat ein Feld „Training für dieses
  Studio“ für Links von TikTok, Instagram, Pinterest oder anderen Seiten, mit
  optionaler Notiz und optionalem Screenshot. Die Plattformen geben ihre
  Inhalte nicht an Webseiten heraus; ausgewertet werden daher Hashtags und
  Suchwörter im Link (`linkWords`), die Notiz (doppelt) und der Screenshot
  (Claude erkennt Stil, Farben, Muster, Schnitte und Logo-Richtung,
  `signalsFromVision`). Jedes Studio rechnet mit dem gemeinsamen Profil plus
  seinem eigenen Training (zählt doppelt, `studioProfile`); die Kollektion
  lernt Outfits und Logos, das Logo-Studio Richtung und Farben (`logoBias`).
  Einträge lassen sich einzeln entfernen. Code in `lib/outfit/training.ts`.
- Ein Profil, ein Wunsch, eine Merkliste für alle Tabs. Gespeichert privat im
  Claude-Konto des Nutzers (Artifact-Datenbank, `data/users/<id>/studio`),
  ohne Anmeldung nur im Browser.
- Freitext versteht `lib/outfit/wish.ts` ohne Netz (Farbe, Muster und Schnitt
  pro Satzteil). „Mit Claude genauer verstehen“ nutzt Claude für freie
  Formulierungen; die Antwort wird vor der Übernahme geprüft (`sanitizeWish`).
- In der Claude-Desktop-App lässt sich das Studio als eigenes Programm
  installieren („Als Programm installieren“).
- Jedes Logo enthält den Schriftzug COLUP (per Test abgesichert). Die Logos
  übernehmen nur die Bildsprache bekannter Modehäuser, keine geschützten
  Zeichen; vor geschäftlicher Nutzung die Marke prüfen (TMview, DPMA).

Die realistischen Bilder werden im Browser gerendert (`lib/outfit/render-canvas.ts`)
und sind keine Fotos. Echte Fotos erzeugt der Agent mit einem KI-Bildmodell
(siehe unten).

Die einzelnen Seiten (`web/outfit-studio*.html`, `web/logo-studio.html`,
`web/colup-kollektion.html`) laufen lokal weiter; ihre veröffentlichten Links
zeigen auf das COLUP Studio (`web/moved-*.html`). Adressen in `web/links.json`,
neu bauen mit `pnpm outfit:web`.

## Schnellstart

```bash
pnpm install
pnpm outfit:start            # Agent + Feeder (alle 30 s ein neues Outfit)
```

Dann `outfit-agent/output/index.html` im Browser öffnen. Die Galerie lädt sich
alle 30 Sekunden neu.

## Wie es aufgebaut ist

```
Feeder-Agent ──(alle 30 s JSON)──▶ queue/ ──▶ Outfit-Agent ──▶ output/images/*.svg
                                                  ▲               output/index.html
Du ──(Links)──▶ inbox/links.txt ──────────────────┘
                                   └─▶ preferences.json (Geschmacksprofil)
```

| Teil        | Datei                         | Aufgabe                                                                                   |
| ----------- | ----------------------------- | ----------------------------------------------------------------------------------------- |
| Katalog     | `lib/outfit/catalog.ts`       | Paletten, Muster, Schnitte, Stichwörter je Stil                                           |
| Generator   | `lib/outfit/generator.ts`     | Stellt aus Profil + Auftrag ein komplettes Outfit zusammen                                |
| Bilder      | `lib/outfit/render-svg.ts`    | Zeichnet das Outfit als Flat-Lay-Illustration (SVG)                                       |
| Link-Lernen | `lib/outfit/link-analyzer.ts` | Liest Titel/Beschreibung/Bildtexte einer Seite und erkennt Stil, Farben, Muster, Schnitte |
| Profil      | `lib/outfit/preferences.ts`   | Gewichtet deine Vorlieben; ältere Links verblassen langsam (Faktor 0,9 pro neuem Link)    |
| Laufzeit    | `scripts/outfit/runtime.ts`   | Queue, Inbox, Galerie, Feeder                                                             |

## Links schicken (3 Wege)

1. **Inbox-Datei** (am einfachsten, während der Agent läuft): eine Zeile in
   `outfit-agent/inbox/links.txt` einfügen und speichern.
   ```
   https://www.pinterest.com/pin/123456 | mehr Navy und Beige, Zopfstrick, keine Neonfarben
   ```
2. **Befehl**: `pnpm outfit link "<url>" --note "baggy, olive, camo"`
3. **Über einen anderen Agenten**: eine JSON-Datei in `outfit-agent/queue/` legen
   (siehe Schnittstelle unten).

Nach jedem Link wird das Profil aktualisiert (`preferences.json`, Version +1)
und es entstehen sofort 3 Beispiel-Outfits in der neuen Richtung. Alle
folgenden Outfits nutzen das neue Profil automatisch.

Einzelne Links lassen sich schwächer oder stärker gewichten, z. B. Werbung: `pnpm outfit link <url> --note "…" --weight 0.5`.

**Wichtig:** Pinterest, Instagram und viele Shops liefern ihre Inhalte nur per
JavaScript oder blocken automatische Abrufe. Dann wertet der Agent nur die URL
und deine Notiz aus. Die Notiz zählt doppelt und ist deshalb der zuverlässigste
Hebel. Wörter wie „kein“, „keine“, „ohne“ oder „no“ werden als Abneigung
gewertet („keine Neonfarben“ senkt Neon).

## Schnittstelle für den Input-Agenten

Der mitgelieferte Feeder (`pnpm outfit:feeder --interval 30`) ist austauschbar.
Jeder andere Agent kann stattdessen Dateien `*.json` in `outfit-agent/queue/`
schreiben (am besten erst als `.name.tmp` schreiben und dann umbenennen).
Ungültige Nachrichten landen in `queue/failed/`.

```jsonc
// Outfit-Auftrag: alle Felder optional außer "type"
{
  "type": "outfit",
  "style": "oldMoney",      // oldMoney | streetwear | retro | mix (Fusion aus zwei Stilen)
  "bottom": "jeans",        // jeans | jogger
  "focus": "hoodie",        // Statement-Teil: jeans | hoodie | schuhe | muetze | jogger | tshirt
  "colorHint": "navy",      // Farbe, die diesmal bevorzugt wird
  "mood": "herbstlich",     // fließt in den KI-Bild-Prompt ein
  "seed": 1234,             // gleicher Seed = gleiches Outfit
  "count": 1                // 1–6
}

// Link zum Lernen
{ "type": "link", "url": "https://…", "note": "mehr Retro, Senfgelb" }
```

Agent und Feeder getrennt starten: `pnpm outfit:agent` und
`pnpm outfit:feeder`.

## Weitere Befehle

```bash
pnpm outfit generate --count 4 --style mix --color olive
pnpm outfit prefs            # aktuelles Geschmacksprofil anzeigen
```

## Was die Bilder sind und was nicht

Die Beispielbilder sind **gezeichnete Illustrationen** (SVG) mit echten Farben
(Hex-Codes) und Mustern, keine Fotos. Dafür braucht es weder API-Schlüssel noch
Kosten. Zu jedem Outfit steht in der Galerie ein fertiger englischer
**Prompt für einen KI-Bildgenerator** (z. B. ChatGPT, Midjourney), wenn du ein
fotorealistisches Bild willst.

## Mode-Lexikon und Analyse

`lib/fashion/` beschreibt Mode nach Form statt Farbe:

- **Lexikon** (`taxonomy.ts`): rund 60 Teile in 7 Kategorien (Oberteile,
  Jacken & Mäntel, Hosen, Schuhe, Kopfbedeckungen, Taschen, Accessoires) und rund
  70 Formmerkmale in 9 Dimensionen (Silhouette, Länge, Kragen, Verschluss,
  Bündchen & Saum, Taschen, Material, Konstruktion, Details), jeweils mit
  deutschen/englischen Begriffen, Stil-Zuordnung und einer Erklärung.
- **Analyse** (`analyze.ts`): erkennt Teile und Merkmale (Verneinung „keine
  baggy“ zählt als Abneigung) und erklärt Stil, Proportionen (V-/A-Form),
  Formalität und High-Low-Mix, Lagenlook, Materialkontrast und Saison;
  `trendReport` fasst viele Looks zusammen.
- **Lernen:** Profil und Studio-Training lernen Teile und Formmerkmale; Claude
  liefert sie bei Screenshots mit.
- **Generator:** Outfits bekommen Jacke, Tasche und Accessoires
  (`lib/outfit/extras.ts`) sowie Formmerkmale pro Teil. Jacken folgen
  realen Regeln (z. B. Pufferjacke aus Nylon, Sakko mit Reverskragen),
  Krawatte nur zum Sakko; Ausgeschlossenes wird gemieden. Zeichnung und
  realistisches Bild zeigen die Jacke offen über dem Oberteil, Tasche und
  Accessoires daneben (`lib/outfit/extras-shapes.ts`).
- **App:** Tab „Analyse“ mit Look-Analyse und Formprofil.

## Schnittmuster zum Nähen

Tab „Schnittmuster“ im COLUP Studio, Knopf „Schnittmuster“ an jedem Teil eines
Outfits (außer Schuhen) oder im Agenten:

```bash
pnpm outfit pattern --garment hoodie --fit boxy --length cropped --size M
pnpm outfit pattern --garment jeans --fit straight --size L
```

- Kleidungsstücke: T-Shirt (kurz/lang, Brusttasche), Hoodie (ohne/Zip/Half-Zip,
  Kapuze, Kängurutasche, Bündchen), Jogger (Bündchen oder gerader Saum,
  Cargotasche), Jeans (Slim, Straight, Tapered, Relaxed, Flared, Wide; Passe,
  Schlitzbeleg, Bund, Taschen), Mütze (mit Umschlag oder Watch Cap).
- Größen XS–XXL (Richtwerte in `lib/pattern/sizes.ts`) oder eigene Körpermaße.
- Jedes Teil mit Nahtzugabe, Nählinie, Fadenlauf, Stoffbruch und Zuschnitt-Angabe.
  Lange Streifen (Bündchen, Bund) werden als Zuschnitt nach Maß angegeben.
- Zusammengehörige Nähte werden auf gleiche Länge konstruiert und geprüft
  (Armkugel/Armloch, Kapuze/Halsausschnitt, Innenbeinnähte); Tests in
  `lib/pattern/pattern.test.ts`.
- Ausgabe: PDF auf A4 (in Originalgröße drucken, 10-cm-Prüfquadrat,
  Seitenraster A1, A2 …) und SVG 1:1 für den Copyshop (A0-Plot).
- Vereinfachter Grundschnitt: vor dem Zuschnitt aus gutem Stoff ein Probeteil
  nähen und anpassen.

## Fotorealistische Bilder (KI-Bildmodell)

Zusätzlich zu den Zeichnungen kann der Agent echte Fotos über die OpenAI
Images API erzeugen. Die Galerie zeigt dann das Foto, die Zeichnung mit den
Farbcodes bleibt darunter aufklappbar.

**Einrichten:**

1. API-Schlüssel anlegen: https://platform.openai.com/api-keys (Abrechnung
   im OpenAI-Konto aktivieren, am besten mit Ausgabenlimit unter
   „Limits“).
2. Im Repo-Ordner eine Datei `.env` anlegen (wird nicht committet):
   ```
   OPENAI_API_KEY=sk-...
   ```
3. `pnpm outfit:start` wie gewohnt starten. Die erste Zeile zeigt, ob Fotos an
   sind. Sofort ein Foto testen: `pnpm outfit photo --style retro`.

**Kosten im Griff:** Ein Foto kostet je nach Modell und Qualität etwa 1 bis
20 Cent. Darum macht der Agent nicht alle 30 Sekunden ein Foto, sondern:

- jedes 10. Outfit (bei 30 s also etwa alle 5 Minuten),
- ein Foto nach jedem Link (zeigt die neue Richtung),
- auf Anfrage (`pnpm outfit photo`, `--photo` oder `"photo": true` in einem
  Queue-Auftrag),
- höchstens 40 Fotos pro Tag. Danach wird nur noch gezeichnet.

Bei den Standardwerten sind das höchstens 40 Fotos am Tag. Die aktuellen Preise
stehen auf https://openai.com/api/pricing.

**Einstellungen** (in `.env`):

| Variable                   | Standard                    | Bedeutung                                                                                         |
| -------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------- |
| `OUTFIT_PHOTOS`            | an, wenn Schlüssel da       | `off` schaltet Fotos ab                                                                           |
| `OUTFIT_PHOTO_EVERY`       | `10`                        | jedes n-te Outfit fotografieren, `0` = nur auf Anfrage                                            |
| `OUTFIT_PHOTO_DAILY_LIMIT` | `40`                        | maximale Fotos pro Tag                                                                            |
| `OUTFIT_PHOTO_QUALITY`     | `medium`                    | `low` (günstig), `medium`, `high` (teuer)                                                         |
| `OUTFIT_PHOTO_SIZE`        | `1024x1536`                 | Bildgröße (Hochformat)                                                                            |
| `OUTFIT_IMAGE_MODELS`      | `gpt-image-2,gpt-image-1.5` | Modelle in dieser Reihenfolge; ist eines unbekannt oder abgeschaltet, nimmt der Agent das nächste |
| `OPENAI_BASE_URL`          | `https://api.openai.com/v1` | für OpenAI-kompatible Anbieter                                                                    |

OpenAI schaltet ältere GPT-Image-Modelle laut seiner Abkündigungsseite am

1. Dezember 2026 ab. Falls dein Konto ein neueres Modell anbietet, trag es
   vorne in `OUTFIT_IMAGE_MODELS` ein.

Die Live-Seite im Browser (`outfit-studio.html`) erzeugt keine Fotos. Der
Browser darf von dort aus keine fremden Dienste aufrufen, und der
API-Schlüssel gehört nicht in eine Webseite.

## Dauerhaft laufen lassen

Der Agent läuft, solange der Prozess läuft. Für Dauerbetrieb auf einem Rechner
oder Server z. B. mit pm2:

```bash
npm i -g pm2
pm2 start "pnpm outfit:start" --name outfit-agent
pm2 save
```
