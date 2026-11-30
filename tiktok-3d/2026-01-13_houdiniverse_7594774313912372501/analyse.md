# houdiniverse – 2026-01-13 [3d]

- Übersicht: `sheet.jpg` · Einzelbilder: `frames/NN.jpg`
- Link: https://www.tiktok.com/@houdiniverse/video/7594774313912372501
- Veröffentlicht: 13.01.2026 · 1,3 Mio. Aufrufe · 25.900 Likes · 2.316-mal gespeichert (0,18 %) · Gewicht 0.7
- Werkzeug: laut Hashtags **Blender** (Fakt laut Beschreibung)
- Art: 3D, Vergleich „1 Face vs 16000 Face 3D Cloth Simulation“: Dasselbe Tuch fällt mit 1, 16, 256, 4.096 und 16.000 Flächen auf einen Ring, danach drückt ein Zylinder von unten hoch (20 s)

| Bereich | Beobachtung | Bild-Nr. | Fakt/Vermutung |
|---|---|---|---|
| Netzauflösung | 1 und 16 Flächen: Tuch bleibt steif wie eine Platte. 256: grobe, eckige Falten. 4.096: weiche, runde Falten. 16.000: feine, viele kleine Falten, Tuch legt sich eng um die Form | 1–16 | Fakt |
| Stoffverhalten | Je feiner das Netz, desto weicher fällt das Tuch und desto kleiner werden die Falten | 8, 9, 12, 13, 15, 16 | Fakt (sichtbar) |
| Render | Karomuster macht die Verformung gut sichtbar; Gold/Beton-Studio | alle | Fakt |
| Bewegungsquelle | ungeeignet | – | – |

**Für Stoffspiegel**
- [mittel] **Bestätigt die bekannte Schwäche „Faltenbild bei lockerer Kleidung grob (Netz ~1,5 cm)“:** Das Video zeigt anschaulich, dass grobe Netze steif und eckig wirken. Ein feineres Netz nur an den lockeren Stellen (Saum, Ärmel, Hosenbein unten) wäre ein Ansatz; Rechenzeit beachten.
- [niedrig] **Karomuster als Prüftextur:** macht Dehnung und Faltenrichtung auf einen Blick sichtbar.
