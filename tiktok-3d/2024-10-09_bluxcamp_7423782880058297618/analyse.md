# bluxcamp – 2024-10-09 [3d]

- Übersicht: `sheet.jpg` · Einzelbilder: `frames/NN.jpg`
- Link: https://www.tiktok.com/@bluxcamp/video/7423782880058297618
- Veröffentlicht: 09.10.2024 · 45 Mio. Aufrufe · 3,6 Mio. Likes · 226.263-mal gespeichert (0,5 %) · Gewicht 0.7
- Werkzeug: **Blender, Cycles** (laut Hashtags, Fakt)
- Art: 3D, „Cloth Simulation 16k to 4m Faces Pt.2“: Ein Tuch fällt auf einen Ring, mit 16.384 / 65.536 / 262.144 / 1.048.576 / 4.194.304 Flächen (19 s). Fortsetzung des Prinzips aus @houdiniverse, aber mit viel feineren Netzen

| Bereich | Beobachtung | Bild-Nr. | Fakt/Vermutung |
|---|---|---|---|
| Netzauflösung | Schon bei 16.384 Flächen fällt das Tuch weich mit vielen Falten am Rand. 65.536 und 262.144 sehen ähnlich aus, nur etwas feiner | 2, 3, 5, 6, 8, 9 | Fakt |
| Verhalten ändert sich | Bei 1.048.576 Flächen fällt das Tuch sichtbar anders (größere, flachere Welle) | 11, 12 | Fakt (sichtbar); Ursache Vermutung: gleiche Einstellungen wirken bei anderer Netzfeinheit anders |
| Grenze | Bei 4.194.304 Flächen fällt das Tuch nicht mehr; das Bild wird grau und ein Dialogfenster erscheint | 13–16 | Fakt (sichtbar); vermutlich Programm überlastet |
| Bewegungsquelle | ungeeignet | – | – |

**Für Stoffspiegel**
- [mittel] **Ab einer gewissen Feinheit bringt mehr Netz kaum noch etwas:** Zwischen 16k und 262k Flächen ist der Unterschied klein. Stoffspiegel liegt mit ~9.000 Punkten (grob geschätzt ~18.000 Dreiecke) im Bereich der ersten Stufe. Zusammen mit @houdiniverse: Feiner lohnt sich vor allem an lockeren Stellen, nicht überall.
- [mittel] **Einstellungen unabhängig von der Netzfeinheit halten:** Bei 1 Mio. Flächen verhält sich das Tuch anders. Wird das Netz in Stoffspiegel verfeinert, sollten Steifigkeiten so umgerechnet werden, dass der Stoff gleich fällt (prüfen, nicht angenommen).
