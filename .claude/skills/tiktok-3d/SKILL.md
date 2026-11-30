---
name: tiktok-3d
description: Zerlegt TikTok-Links mit 3D-Kleidungsanimationen (CLO3D, Marvelous Designer, Blender u. ä.), echten Bewegungsvideos oder Outfit-Switches in einzelne Bilder, wertet Stoffverhalten, Falten, Bewegung, Kamera und Render aus und gibt Bilder plus Auswertung an die Session „Virtuelle Kleidungsanprobe mit Physik“ (Stoffspiegel) weiter. Verwenden, sobald der Nutzer TikTok-Links zu 3D-Animationen schickt.
argument-hint: "<tiktok-link> [weitere Links …]"
---

# TikTok (3D-Animation) → Bilder → Stoffspiegel

Schwester-Skill von `tiktok-bilder` (Video-filter-Agent). Dort geht es um Outfits
für das COLUP Studio, hier um **3D-Animationen von Kleidung** als Vorlage für die
virtuelle Anprobe mit Stoffphysik (`virtual-tryon/`, Branch
`claude/virtual-clothing-physics-eq5b0o`). Mehrere Links nacheinander abarbeiten,
ohne nachzufragen.

## 1. Bilder erzeugen

```bash
SKILL=.claude/skills/tiktok-3d
python3 -I $SKILL/scripts/tiktok_frames.py "<link>" "<scratchpad>/t3d-<n>" --max 16
```

- 3D-Clips sind oft durchgehende Kamerafahrten ohne Schnitt. Das Skript verteilt
  die Bilder dann gleichmäßig. Für Bewegungsabläufe (Nachschwingen, Faltenwurf)
  `--max 16` nutzen.
- Ergebnis: `meta.json`, `frames/NN.jpg`, `sheet.jpg` (nummerierter Kontaktabzug).
- `WARNUNG … CDN-Host`: Host per `get_environment` + `update_environment` freigeben lassen.

## 2. Ansehen und auswerten

`sheet.jpg` lesen, für Details einzelne `frames/NN.jpg`. Erst die **Art** bestimmen
und im Kopf von `analyse.md` angeben (KI-Video = generiert, keine Simulation, immer
als solches kennzeichnen):

| Art | Was es ist | Wofür Stoffspiegel es nutzt |
|---|---|---|
| `3d` | 3D-Render/Simulation | Vorbild für Look, Kamera, Render |
| `bewegung` | Echte Person in Bewegung (Laufen, Drehen, Hinsetzen, Arme heben) | **Echte Stoffphysik als Vergleich** (Fall, Nachschwingen, Falten) und mögliche **Bewegungsquelle** für die Pose-Erkennung |
| `switch` | Outfit-Wechsel (Schnitt/Übergang auf den Beat, Anziehen im Bild) | Vorbild für **Übergänge** zwischen Outfits und für die Anzieh-Phasen |

Bei `bewegung` und `switch` zusätzlich erfassen: Bewegungsart und Tempo, Ganzkörper
sichtbar ja/nein, Kamera ruhig/bewegt, Schnitte (Zeitpunkte aus den Bild-Nr.),
Art des Übergangs (harter Schnitt, Wischer, Sprung, Drehung, Hand vor Kamera).
**Als Bewegungsquelle geeignet** (Anforderung der Stoffspiegel-Session, Stand 30.11.2026)
nur, wenn alles zutrifft, sonst „ungeeignet (Grund)“:
Ganzkörper inkl. Füße durchgehend im Bild · Kamera fest, etwa Hüfthöhe, nicht gekippt ·
2–3 m Abstand · 10–30 s ohne Schnitt · gleichmäßiges Licht · nur eine Person ·
möglichst eng anliegende Kleidung. TikTok-Videos erfüllen das selten; das ist normal.

**Videos des Nutzers** (Uploads, keine TikToks) nie committen und nie weitergeben:
Das Repo ist öffentlich. Nur als Text auswerten; der Nutzer lädt sie selbst in der
Stoffspiegel-Session hoch. TikTok-Rohvideos (`--keep-work`) bleiben im Scratchpad.

**Vorrangig gesuchte Inhalte:** Hoodie, Jogginghose, Jeans, Strick. Bewegungen: Gehen
auf die Kamera zu und weg, langsame 360°-Drehung, Arme über den Kopf (Saum rutscht),
Hinsetzen/Aufstehen (Stau an Knie und Bund), Kapuze auf/ab.

**Messgrößen pro Video** (geschätzt, als „ca.“ kennzeichnen, „nicht erkennbar“ erlaubt):
Saum-Hochrutschen beim Armeheben (cm, Maßstab über Körpergröße/Kopfhöhe) ·
Stoffstau an Handgelenk und Knöchel (Anzahl Falten, Höhe) · Nachschwingen nach
Stopp (s, aus Bildabstand) · Sitz des Halsausschnitts · verrutschen Bündchen/Bund? ·
Faltenrichtung bei Drehung. Bei echten Produkten zusätzlich: Material (%), g/m²,
flach gemessene Maßtabelle je Größe (Brust, Länge, Ärmel, Bund, Hüfte, Innenbein, Saum),
nur wenn Beschreibung oder Shop sie nennt.

Bekannte Schwächen des Stoffspiegels, für die Belege besonders zählen: Tiefe aus einer
Kamera bei Seiten-/Rückansicht, Haftreibung von Gummizügen, Faltenbild sehr lockerer
Kleidung.

Erfassen (bei echten Videos sinngemäß, „Werkzeug“ entfällt):

| Bereich | Was |
|---|---|
| Werkzeug | CLO3D, Marvelous Designer, Blender, Unreal/MetaHuman, KI-Video … nur bei Wasserzeichen, Oberfläche oder Beschreibung, sonst „unklar“ bzw. „im Stil von …“ |
| Kleidungsstück + Stoff | Teil, vermutete Stoffart (Strick, Denim, Seide, Leder …), Dicke, Schnitt |
| Stoffverhalten | Fall, Faltenbild (fein/grob, wo), Nachschwingen, Dehnung, Stapeln an Saum/Ärmel, Reibung am Körper, Wind |
| Animation | Was passiert (Anziehen, Drehen, Laufen, Pose-Wechsel, Morph), Tempo, Loop |
| Kamera | Orbit, statisch, Schnitte, Zoom, Blickwinkel |
| Render | Material (Glanz, Faserstruktur, Normalmaps), Licht, Schatten, Hintergrund |
| Fehler | Durchdringung, Zittern, Gummi-Effekt, unnatürliche Steifheit |
| Für Stoffspiegel | Was sich konkret übertragen lässt, mit Bezug zu Stoffspiegel-Größen (Biegesteifigkeit B, Schubsteifigkeit, Dehngrenze, Reibung µ, Luftwiderstand c_w, Kamerafahrt, Anzieh-Phasen) |

**Fakten vs. Vermutung trennen:** Was man im Bild sieht = Fakt. Stoffart,
Werkzeug und Parameter sind Schätzungen und als „Vermutung“ zu kennzeichnen.
Keine Zahlenwerte erfinden: nur Richtung angeben („weicher als Strick-Standard“),
außer die Beschreibung nennt Werte. Werbung kennzeichnen.

## 3. Ablegen (Branch `claude/fervent-wozniak-kgy99l`)

1. Ordner `tiktok-3d/<datum>_<author>_<id>/` (Datum aus `meta.json`), dorthin
   `sheet.jpg`, `frames/`, `meta.json` kopieren.
2. `analyse.md` schreiben: Kopf (Link, Datum, Aufrufe, Likes, Speicherungen,
   Speicherquote, Werkzeug), dann die Tabelle aus Schritt 2 als
   `| Bereich | Beobachtung | Bild-Nr. | Fakt/Vermutung |`, danach
   **Für Stoffspiegel** (1–3 konkrete Vorschläge mit Priorität hoch/mittel/niedrig).
3. Kurzeintrag an `tiktok-3d/anprobe-inbox.md` anhängen:
   ```
   ## <datum> @<author> – <kurztitel> [<art>]
   - Ordner: tiktok-3d/<ordner>/ · Gewicht: <gewicht>
   - Stoff/Teil: …
   - Vorschläge: [hoch] … / [mittel] …
   ```
   Gewicht nach Speicherquote: ≥ 2,5 % → `1.5`, ≥ 1,5 % → `1.2`, ≥ 0,8 % → `1.0`,
   darunter `0.7`. Sagt der Nutzer, dass ihm ein Clip gefällt: `2.0`.
4. Commit (`chore: add 3d tiktok <author>`), Push auf denselben Branch.

## 4. An die Anprobe-Session weitergeben

Mit `mcp__claude-code-remote__send_message` an **`session_018qGWupwGcWVVYanz7ogzwq`**
(„Virtuelle Kleidungsanprobe mit Physik“, Branch `claude/virtual-clothing-physics-eq5b0o`):

```
Neue 3D-Animations-Vorlage aus TikTok (vom Nutzer geschickt):
- Bilder: Repo csk6fz856f-star/agent-skills.md, Branch claude/fervent-wozniak-kgy99l,
  Ordner tiktok-3d/<ordner>/ (sheet.jpg, frames/NN.jpg, analyse.md)
  Abrufen: git fetch origin claude/fervent-wozniak-kgy99l &&
  git show FETCH_HEAD:tiktok-3d/<ordner>/sheet.jpg > /tmp/sheet.jpg
- Kurzfassung: <Stoff, Verhalten, Kamera in 2–3 Zeilen>
- Vorschläge für Stoffspiegel: <[Priorität] Vorschlag>
Bitte als Referenz nutzen. Werte sind geschätzt, nicht gemessen. Rückfragen oder
Entscheidungen bitte an den Nutzer, nicht an mich.
```

Mehrere Links → eine Sammelnachricht am Ende. Ist die Session nicht erreichbar:
nichts erzwingen, dem Nutzer sagen, dass alles in `tiktok-3d/anprobe-inbox.md` liegt.

## 5. Antwort an den Nutzer

Kurz: pro Link eine Tabelle (Stoff, Verhalten, Übertragbar?), was neu ist und dass
Bilder und Auswertung an die Anprobe-Session gingen (oder warum nicht).
