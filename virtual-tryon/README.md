# Stoffspiegel: virtuelle Anprobe mit Stoffphysik

Eine einzelne HTML-Datei (`index.html`). Sie legt Kleidungsstücke live auf deinen Körper, entweder über die Kamera oder über ein Video. Die Stoffphysik richtet sich nach deinen Körpermaßen. Alles läuft lokal im Browser, es werden keine Bilder hochgeladen.

## Starten

| Gerät | So geht's |
|---|---|
| **Computer (Chrome, Edge, Firefox)** | `index.html` herunterladen und per Doppelklick öffnen. Danach auf „Kamera“ klicken und den Zugriff erlauben. |
| **Computer, lokaler Server** | Im Ordner `python3 -m http.server 8000` ausführen und `http://localhost:8000` öffnen. |
| **Handy / Tablet** | Die Kamera funktioniert im Browser nur über **HTTPS**. Am einfachsten: [Netlify Drop](https://app.netlify.com/drop) öffnen, den Ordner `virtual-tryon` hineinziehen und den angezeigten `https://…netlify.app`-Link am Handy öffnen. Kostenloses Konto nötig; die Seite ist dann öffentlich erreichbar, aber sie enthält keine persönlichen Daten. |
| **Ohne Kamera** | „Demo-Puppe“ funktioniert sofort. „Video-Datei“ nimmt ein aufgenommenes Video von dir entgegen, z. B. vom Handy gefilmt. |

Beim ersten Start mit Kamera oder Video werden ca. 6 MB für die Pose-Erkennung geladen (MediaPipe von `cdn.jsdelivr.net` und `storage.googleapis.com`). Dafür braucht es Internet.

**Tipps für gute Ergebnisse:** 2–3 m Abstand halten, sodass der ganze Körper von Kopf bis Fuß im Bild ist. Für eine genaue Kalibrierung gutes Licht und eher eng anliegende Kleidung tragen.

## Eigene Kleidungsstücke

1. Das Teil **flach von vorne** fotografieren, auf hellem, einfarbigem Untergrund. Am besten ist ein PNG mit transparentem Hintergrund (z. B. über die Freistellen-Funktion am iPhone oder remove.bg).
2. Unter „Eigenes Kleidungsstück hochladen“ die Datei wählen.
3. **Breite flach an der breitesten Stelle** in cm eingeben, gemessen von Naht zu Naht über die Vorderseite. Daraus berechnet das Programm den Maßstab und das Umfangsprofil jeder Höhe (Umfang = 2 × flache Breite).
4. Die Art wählen: **Oberteil/Kleid** hängt an den Schultern, **Rock** an der Taille. Danach den passenden Stoff auswählen.

Hosen und Ärmel werden noch nicht unterstützt (siehe Grenzen).

## So funktioniert die Physik

**Fakten aus dem Code**

- **Pose:** MediaPipe Pose Landmarker (lite) liefert 33 Körperpunkte pro Bild. Genutzt werden Schultern, Ellbogen, Handgelenke, Hüften, Knie, Knöchel und Nase.
- **Maßstab:** Pixel pro cm = Abstand Nase–Knöchel ÷ (0,88 × Körpergröße). Sind die Füße nicht im Bild, wird ersatzweise der Abstand Schulter–Hüfte ÷ (0,29 × Körpergröße) genutzt; dieser Wert ist ungenauer. Das Maßband am linken Bildrand zeigt den aktuellen Maßstab.
- **Stoff:** Ein Netz aus Massepunkten und Federn mit **Verlet-Integration**, 60 Schritte pro Sekunde. Es gibt Quer-, Längs-, Diagonal- (Scherung) und Biegefedern. Die obere Reihe ist an Schultern bzw. Taille fixiert; der Rest fällt durch die Schwerkraft (981 cm/s² × Maßstab).
- **Körper:** Aus Brust-, Taillen- und Hüftumfang entsteht eine Körpersilhouette. Die Stoffkanten dürfen nicht in den Körper hinein. Ist das Teil enger als der Körper, werden die Querfedern gedehnt, und das ergibt die **Spannung**.
- **Stoffarten:** Sie unterscheiden sich in Dehngrenze (bis dahin weich, danach starr), Steifigkeit, Biegesteifigkeit, Luftwiderstand und Lösungsdurchläufen. Leichte Stoffe wie Seide werden stärker gebremst und schwingen weich; schwere wie Jeans behalten mehr Schwung und bleiben formstabil.
- **Passform-Tabelle:** Zugabe = Umfang des Teils − Körperumfang, für Brust, Taille und Hüfte. Negative Zugabe wird mit der Dehngrenze des Stoffs verglichen.

**Annahmen (vereinfacht, bewusst so gewählt)**

- Der Rumpfquerschnitt ist eine Ellipse im Verhältnis 1,4 : 1. Daraus folgt: sichtbare Körperbreite ≈ 0,36 × Umfang, und ein Kleidungsstück wirkt getragen ≈ 0,72 × so breit wie flach gemessen.
- Brust liegt bei 30 %, Taille bei 65 % und Hüfte bei 110 % der Strecke Schultergelenk → Hüftgelenk.
- Fehlende Umfänge werden grob aus Größe und Gewicht (über den BMI) geschätzt. Das Gewicht hat **keinen** direkten Einfluss auf die Stoffphysik.
- Wird der Körper zur Seite gedreht, wird das aus der schmaler werdenden Schulterbreite geschätzt.

## Grenzen (ehrlich)

- **2D:** Die Tiefe fehlt. Seitliche Ansichten, Rückenansicht und Bauch- oder Brusttiefe sind nur angenähert.
- **Keine Ärmel und Hosen:** Dafür bräuchte es eigene Stoffnetze an Armen und Beinen. Das ist der nächste sinnvolle Ausbauschritt.
- **Verdeckung:** Arme werden vor den Stoff gezeichnet (abschaltbar). Hände hinter dem Rücken werden dadurch falsch dargestellt.
- **Genauigkeit:** Selbst gemessene Umfänge weichen oft 2–4 cm ab. Die Größenempfehlung ist eine Orientierung, keine Garantie.
- **Leistung:** Auf älteren Handys kann es ruckeln (Pose-Erkennung und ~2000 Federn pro Schritt).

## Datenschutz

Kamerabilder verlassen das Gerät nicht. Körpermaße werden nur im `localStorage` dieses Browsers gespeichert.
