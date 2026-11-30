# cg.slacker – 2026-06-03 [3d]

- Übersicht: `sheet.jpg` · Einzelbilder: `frames/NN.jpg` (8 Bilder, gleichmäßig über 7,4 s, ca. 0,9 s Abstand)
- Link: https://www.tiktok.com/@cg.slacker/video/7647148010337586454
- Veröffentlicht: 03.06.2026 · 813.500 Aufrufe · 64.600 Likes · 13.130-mal gespeichert (1,61 %) · Gewicht 1.2
- Werkzeug laut Beschreibung: **Blender + Substance Painter** (Fakt); Stoffsimulation vermutlich Blender (Vermutung)
- Art: 3D, Figur kickt ein Bein nach vorne, danach Nahaufnahme des Rocksaums beim Ausschwingen

| Bereich | Beobachtung | Bild-Nr. | Fakt/Vermutung |
|---|---|---|---|
| Kleidungsstück + Stoff | Langes, ärmelloses Kleid aus **zwei Lagen**: halbtransparenter Oberstoff mit Längsrippen und Spitzenbordüren, darunter ein blickdichter weißer Unterrock, der etwas kürzer ist | 1–8 | Fakt (Material: Vermutung Viskose/Baumwoll-Voile) |
| Stoffverhalten | Beim Kick spannt sich der Oberstoff übers Bein, danach schwingt er nach. Die beiden Lagen schwingen **zeitversetzt** gegeneinander, die Bordüren wellen sich | 2–8 | Fakt |
| Nachschwingen | sichtbar ca. 3–4 s nach dem Kick, in Bild 8 fast in Ruhe | 3–8 | ca., Vermutung (grobe Bildabstände) |
| Kamera | Zuerst Seitenansicht ganze Figur, dann Nahaufnahme Saum | 1–3 | Fakt |
| Render | Hochwertig: Transparenz, Licht von hinten durch den Stoff, Spitzenmuster als Textur (Substance), weiche Studiobeleuchtung | alle | Fakt |
| Fehler | Keine sichtbare Durchdringung zwischen den Lagen | – | Vermutung |
| Bewegungsquelle | ungeeignet (3D, keine echte Person) | – | – |

**Für Stoffspiegel**
- [mittel] **Zwei Stofflagen übereinander** (Oberstoff + Futter): Stoff–Stoff-Kontakt und zeitversetztes Schwingen. Testfall für die Selbstkollision (9 mm) und später für Kleider/Röcke in 3D.
- [mittel] **Nachschwingen messen:** einfache Referenz „Kick → Saum kommt nach ca. 3–4 s zur Ruhe“. Ist der Wert in Stoffspiegel deutlich kürzer, ist die Dämpfung oder der Luftwiderstand vermutlich zu hoch.
- [niedrig] Durchscheinender Stoff mit Gegenlicht als Render-Vorbild.
