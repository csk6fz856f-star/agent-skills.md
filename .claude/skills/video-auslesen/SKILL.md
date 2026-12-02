---
name: video-auslesen
description: Liest ein beliebiges Video aus und zerlegt es in nummerierte Einzelbilder plus Übersicht – TikTok, Instagram Reels, YouTube Shorts, Pinterest, X, Vimeo oder eine hochgeladene Datei/Bilderordner. Verwenden, wenn der Nutzer einen Video-Link (nicht nur TikTok) oder eine Videodatei schickt und die Inhalte (Outfits, Formen, Ablauf) ausgewertet werden sollen. Für Outfit-Videos folgt danach die Auswertung und COLUP-Übergabe wie im Skill tiktok-bilder.
argument-hint: "<link-oder-datei> [weitere …]"
---

# Video auslesen

Allgemeiner Einstieg für **jede Videoquelle**. Das Skript erkennt die Plattform
selbst und liefert immer dasselbe Ergebnis wie `tiktok-bilder`, damit Auswertung
und Weitergabe gleich bleiben.

## 1. Bilder erzeugen

```bash
python3 -I .claude/skills/video-auslesen/scripts/video_frames.py "<link-oder-datei>" "<scratchpad>/vid-<n>" [--audio]
```

| Quelle                                         | Weg                             | Hinweis                                                 |
| ---------------------------------------------- | ------------------------------- | ------------------------------------------------------- |
| TikTok (Video und Foto-Karussell)              | Skript von `tiktok-bilder`      | Hosts sind freigegeben                                  |
| Instagram, YouTube/Shorts, Pinterest, X, Vimeo | `yt-dlp` (`pip install yt-dlp`) | Host + Medien-CDN der Plattform müssen freigegeben sein |
| Hochgeladene Datei (`.mp4`, `.mov`, `.webm` …) | direkt                          | geht immer, auch ohne Netz                              |
| Ordner mit Bildern / Screenshots               | direkt                          | geht immer                                              |

Ergebnis: `meta.json`, `frames/NN.jpg` (720 px, bei Videos an Szenenwechseln
geschnitten, max. 12 mit `--max`), `sheet.jpg` (nummerierte Übersicht).
`--audio` legt zusätzlich die Tonspur `audio.m4a` ab (für eine spätere Transkription).

**Fehler „Host … freigeben“:** Der Download wurde vom Netzwerk blockiert. Mit
`get_environment` prüfen und die fehlenden Hosts mit `update_environment`
vorschlagen (z. B. `www.instagram.com`, `scontent.cdninstagram.com`,
`www.youtube.com`, `rr*.googlevideo.com` sind Muster – die genauen Hosts nennt
die Fehlermeldung; Wildcards gehen nicht). **Fehler „Anmeldung“:** private oder
anmeldepflichtige Inhalte (häufig bei Instagram) lassen sich nicht laden – den
Nutzer bitten, das Video als Datei oder Screenshots hochzuladen.

## 2. Auswerten und weitergeben

Für **Outfit-Videos** exakt wie im Skill `tiktok-bilder`, Schritte 2–5:
**Form vor Farbe**, Vorlieben des Nutzers aus `trends/social-signale.md`
beachten, Ablage, COLUP-Zeile `Link | Formnotiz | Gewicht`, Nachricht an den
COLUP-Agenten. Abweichungen:

- Ablageordner: TikTok weiter `tiktok-bilder/…`, andere Quellen
  `video-bilder/<datum>_<plattform>_<ersteller>_<id>/` (bei Dateien: `<datum>_datei_<dateiname>/`).
- Fehlt die Speicherquote (yt-dlp liefert sie selten, Dateien nie), Gewicht `1.0`.
- Bei Dateien gibt es keinen Link: als Link in der COLUP-Zeile den Repo-Pfad des
  Ordners eintragen, z. B. `repo:video-bilder/2026-12-02_datei_look1/`.

Für **andere Videos** (z. B. Tutorials, Abläufe): Bilder ansehen, Inhalt Schritt
für Schritt zusammenfassen und dem Nutzer berichten; nichts an COLUP schicken.

## 3. Antwort an den Nutzer

Kurz: Quelle, Anzahl Bilder, Auswertung als Tabelle (Teil, Form/Details,
Bild-Nr., Vorliebe-Check), was weitergegeben wurde. Blockierte Hosts oder
Anmeldepflicht klar benennen und die Alternative (Datei hochladen) anbieten.
