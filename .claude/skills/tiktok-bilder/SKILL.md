---
name: tiktok-bilder
description: Zerlegt TikTok-Links (Videos und Foto-Karussells) in einzelne, nummerierte Bilder, wertet die Outfits aus (Kleidungsstücke, Farben, Muster, Schnitte, Stil) und gibt Bilder plus Lern-Notiz an den COLUP-Studio-Agenten weiter. Verwenden, sobald der Nutzer einen TikTok-Link (vm.tiktok.com/…, tiktok.com/@…/video|photo/…) schickt, auch ohne weiteren Text.
argument-hint: "<tiktok-link> [weitere Links …]"
---

# TikTok → Bilder → COLUP Studio

> Für Videos von anderen Plattformen (Instagram, YouTube, Pinterest …) oder hochgeladene
> Dateien: Skill `video-auslesen` verwenden; er liefert dasselbe Bildformat.

Der Nutzer schickt TikToks. Du machst daraus Bilder, wertest sie aus und gibst
sie an den Agenten weiter, der das **COLUP Studio** baut. Arbeite mehrere Links
nacheinander ab, ohne nachzufragen.

## 1. Bilder erzeugen

```bash
SKILL=.claude/skills/tiktok-bilder
python3 -I $SKILL/scripts/tiktok_frames.py "<link>" "<scratchpad>/tt-<n>"
```

- Videos werden an **Szenenwechseln** geschnitten (jeder neue Look ein Bild),
  bei durchgehenden Videos gleichmäßig verteilt; maximal 12 Bilder (`--max`).
- Foto-Karussells: alle Bilder, Platzhalter (Musik-Cover u. ä.) werden übersprungen.
- Ergebnis: `meta.json`, `frames/NN.jpg` (720 px), `sheet.jpg` (nummerierter Kontaktabzug).
- `WARNUNG … CDN-Host`: Der Bild-/Video-Server ist im Netzwerk nicht freigegeben.
  Host mit `get_environment` + `update_environment` freigeben lassen, dann erneut laufen lassen.

## 2. Ansehen und auswerten

Lies `sheet.jpg` mit dem Read-Tool. Für Details (Logos, Nähte, Muster) einzelne
`frames/NN.jpg` öffnen. **Form vor Farbe** (Wunsch des Nutzers): Erfasse je Teil
vor allem die **Form**: Silhouette (kastig, cropped, oversized, schmal, gerade),
Länge, Kragen (Stehkragen, Hemdkragen, Kapuze, Funnel-Neck), Verschluss (Zip,
Half-Zip, Knöpfe, Knebel), Ärmel und Bündchen, Taschen, Material/Struktur
(Strick, Leder, Fleece, Tricot) und Konstruktion (wendbar, Hybrid, Doppelknie).
Farben nur am Rand nennen, und prüfe die Vorlieben des Nutzers im Abschnitt
„Vorlieben des Nutzers“ in `trends/social-signale.md` (z. B. „Hosen nicht so breit“).

Nichts erfinden: Was man nicht erkennt, als „unklar“ markieren; Marken nur
nennen, wenn Logo oder Beschreibung sie zeigen, sonst „im Stil von …“. Werbung
(Marken-Accounts, „Clothes from @…“) kennzeichnen.

## 3. Ablegen (Branch `claude/fashion-trends-germany-analysis-ora1fh`)

1. Ordner `tiktok-bilder/<datum>_<author>_<id>/` anlegen (Datum = Veröffentlichung
   aus `meta.json`) und `sheet.jpg`, `frames/`, `meta.json` hineinkopieren.
2. Dort `analyse.md` schreiben: Kopf mit Link, Datum, Aufrufe, Likes,
   Speicherungen, Speicherquote, Bereich (Old Money / Streetwear / Retro), dann die
   Tabelle `| # | Kleidungsstück | Design/Details | Bild-Nr. | Passt zur Vorliebe? |`
   und eine Zeile **Erkenntnis**.
3. Denselben Abschnitt an `trends/social-signale.md` anhängen (Format der
   bestehenden Einträge).
4. Die **COLUP-Zeile** bauen und an `tiktok-bilder/colup-inbox.txt` anhängen:
   ```
   <tiktok-url> | <stil>, <farben>, <muster>, <schnitte>, <teile>, keine <abneigungen> | <gewicht>
   ```
   Nur Wörter verwenden, die der COLUP-Lerner kennt:
   - Stile: `old money`, `streetwear`, `retro`
   - Muster: `zopfstrick`, `nadelstreifen`, `karo`, `camo`, `seitenstreifen`, `grafik`,
     `colorblock`, `argyle`, `breton`, `hahnentritt`, `punkte`, `uni`
   - Schnitte: `straight`, `slim`, `relaxed`, `pleated`, `tailored`, `boxy`, `cropped`,
     `oversized`, `baggy`, `wide leg`, `flared`, `cargo`, `zip`, `half-zip`, `track`,
     `loafer`, `derby`, `runner`, `suede`, `kaschmir`, `merino`
   - **Formwörter aus dem COLUP-Lexikon** (`lib/fashion/taxonomy.ts` auf dem COLUP-Branch), bevorzugt:
     - Kragen/Verschluss: `stehkragen`, `hemdkragen`, `revers`, `fellkragen`, `kapuze`, `zip`, `half-zip`,
       `knoepfe`, `druckknoepfe`, `knebel`
     - Bündchen/Taschen/Schnitt: `rippbuendchen`, `brusttasche`, `pattentaschen`, `ueberschnittene schulter`,
       `raglan`, `bundfalten`, `doppelknie`
     - Material/Konstruktion/Details: `leder`, `wildleder`, `nylon`, `satin`, `flanell`, `cord`, `tweed`,
       `kunstfell`, `strick`, `wendbar`, `hybrid`, `gesteppt`, `distressed`, `seitenstreifen`, `patch`, `stickerei`
     - Teile: `lederjacke`, `bomber`, `track jacke`, `varsity`, `blouson`, `trench`, `mantel`, `steppjacke`,
       `puffer`, `jeansjacke`, `overshirt`, `kunstfelljacke`, `sakko`, `windbreaker`; Taschen `tote`,
       `crossbody`, `guerteltasche`, `rucksack`, `weekender`, `messenger`; Accessoires `guertel`, `kette`,
       `ring`, `uhr`, `sonnenbrille`, `schal`, `krawatte`, `handschuhe`, `socken`, `armband`
   - **Keine Farben** in die Notiz schreiben (Wunsch des Nutzers: Form statt Farbe).
     Stattdessen Formwörter: Silhouette, Länge, Kragen, Verschluss, Taschen, Material,
     Konstruktion (z. B. `wendbar`, `hybrid`, `stehkragen`, `hemdkragen`, `rippbund`).
   - Gewicht (3. Spalte) nach Speicherquote aus `meta.json`: ≥ 2,5 % → `1.5`, ≥ 1,5 % → `1.2`,
     ≥ 0,8 % → `1.0`, darunter `0.7`. Sagt der Nutzer, dass ihm ein Post gefällt: neue Zeile mit
     `#nutzer-gefaellt` am Link, Notiz `mehr davon: …` und Gewicht `2.0`.
   - Abneigungen mit `keine`/`kein` davor, z. B. `keine baggy, keine wide leg`
     (aus den Vorlieben des Nutzers).
5. Commit (`chore: add tiktok images <author>`), Push auf denselben Branch.

## 4. An den COLUP-Agenten weitergeben

Schicke mit `mcp__claude-code-remote__send_message` an die Sitzung
**`session_018qGWupjF4D1c3cp4nzApeX`** („Kleidungs-Kombinationen Agent“, baut das
COLUP Studio auf Branch `claude/clothing-combinations-agent-e62plw`) eine
Nachricht nach diesem Muster:

```
Neue TikTok-Auswertung für das COLUP Studio (vom Nutzer geschickt):
- Bilder: Repo csk6fz856f-star/agent-skills.md, Branch claude/fashion-trends-germany-analysis-ora1fh,
  Ordner tiktok-bilder/<ordner>/ (sheet.jpg = Übersicht, frames/NN.jpg = Einzelbilder, analyse.md)
  Abrufen: git fetch origin claude/fashion-trends-germany-analysis-ora1fh &&
  git show FETCH_HEAD:tiktok-bilder/<ordner>/sheet.jpg > /tmp/sheet.jpg
- Zeile für outfit-agent/inbox/links.txt:
  <colup-zeile>
- Kurzfassung: <2–3 Zeilen Erkenntnis>
Bitte die Zeile ins Training übernehmen und die Bilder als Screenshot-Signal
(signalsFromVision) für die passenden Studios nutzen.
```

Mehrere Links → eine Sammelnachricht am Ende. Wenn die Sitzung nicht erreichbar
ist (archiviert, Fehler): nichts erzwingen, dem Nutzer sagen, dass die Zeilen in
`tiktok-bilder/colup-inbox.txt` bereitliegen.

## 5. Antwort an den Nutzer

Kurz: pro Link eine Tabelle der Teile (mit Vorliebe-Check), was neu ist, und
dass Bilder und Notiz an den COLUP-Agenten gingen (oder warum nicht).
