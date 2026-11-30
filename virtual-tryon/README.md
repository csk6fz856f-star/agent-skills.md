# Stoffspiegel: virtuelle Anprobe mit Stoffphysik

Eine einzelne HTML-Datei (`index.html`). Du gibst deine Körpermaße ein und lädst ein Video von dir hoch. Das Programm bestimmt für jedes Kleidungsstück **die beste Größe** und zieht sie dir **im Video an**, mit Stoffphysik, flüssiger Animation und Export als Video. Alles läuft lokal im Browser, Bilder und Maße verlassen das Gerät nicht.

## Ablauf

1. **Körpermaße eingeben:** Größe, Gewicht, Brust, Taille, Hüfte; optional Oberarm und Oberschenkel. Leere Felder werden aus Größe und Gewicht geschätzt.
2. **Video hochladen:** 5–30 s, von Kopf bis Fuß, frontal, 2–3 m Abstand (max. 60 s werden verwendet). Die Bewegung wird einmal Bild für Bild analysiert.
3. **Outfit wählen:** Oberteil und Unterteil, z. B. Strickpulli + Jeans, oder eigene Kleidungsstücke hochladen.
4. **Ergebnis:** Die Karte „Beste Passform“ nennt die Größe je Teil mit Begründung. Das Video läuft danach mit genau diesen Größen. Mit **„Als Video speichern“** lädst du das Ergebnis als MP4 bzw. WebM herunter (ohne Ton).

Die Größe lässt sich je Teil auch manuell wählen. **„Auto“** springt zurück zur Empfehlung.

## Starten

| Gerät | So geht's |
|---|---|
| **Computer (Chrome, Edge, Firefox)** | `index.html` herunterladen und per Doppelklick öffnen. |
| **Handy / Tablet** | Für Video-Upload reicht oft schon das Öffnen der Datei. Für die Live-Kamera braucht es **HTTPS**: [Netlify Drop](https://app.netlify.com/drop) öffnen, den Ordner `virtual-tryon` hineinziehen, den `https://…netlify.app`-Link am Handy öffnen (kostenloses Konto, Seite ist dann öffentlich, enthält aber keine persönlichen Daten). |

Beim ersten Start mit Video oder Kamera werden ca. 6 MB für die Pose-Erkennung geladen (MediaPipe von `cdn.jsdelivr.net` und `storage.googleapis.com`).

Die Analyse dauert je nach Gerät etwa 1–3 × die Videolänge. Die anschließende Physikberechnung braucht nur wenige Sekunden.

## Eigene Kleidungsstücke

| Art | Was du angibst | Wie es verarbeitet wird |
|---|---|---|
| **Pulli / Langarm** | Brustbreite flach, Länge, Ärmellänge, Schulterbreite | Die Form entsteht aus einer Schnittvorlage mit deinen Maßen. Farbe und Muster stammen aus der **Bildmitte** deines Fotos. |
| **Jeans / Hose** | Bundweite flach, Hüftbreite flach, Innenbeinlänge, Saumweite flach | wie oben |
| **Top / Kleid (ärmellos), Rock** | breiteste Stelle flach | Das Foto wird freigestellt und direkt als Stoff verwendet. |

„Flach“ heißt: Das Teil liegt glatt auf dem Tisch, gemessen wird von Kante zu Kante (Umfang = 2 × flach). Bei eigenen Teilen ist die Größe fest. Das Programm sagt dann, ob es passt und wo es spannt.

## So funktioniert es

**Pose und Glättung**

- MediaPipe Pose Landmarker (lite) erkennt 13 relevante Körperpunkte pro Bild.
- **Video:** Erkennungslücken werden überbrückt (bis 10 Bilder). Danach wird mit einem Gauß-Filter vorwärts und rückwärts geglättet; das gibt glatte Bewegung **ohne Verzögerung**. Die Stärke ist mit „Bewegungsglättung“ einstellbar.
- **Live-Kamera:** One-Euro-Filter (glättet Zittern, folgt schnellen Bewegungen) plus Interpolation zwischen den Posen.
- **Maßstab:** Pixel pro cm = Abstand Nase–Knöchel ÷ (0,88 × Körpergröße). Ohne sichtbare Füße wird die Rumpflänge verwendet, das ist ungenauer.

**Physik:** Verlet-Integration mit festem Zeitschritt. Im Video werden 120 Schritte pro Sekunde vorab berechnet, die Wiedergabe interpoliert zwischen den Bildern.

- **Skinned Cloth** (Pulli, Jeans), wie in Videospielen: Jede Stoffbahn hängt an einer Knochenkette (Rumpf; Schulternaht → Ellbogen → Handgelenk; Hüfte → Knie → Knöchel). Federn ziehen den Stoff zum Körper.
  - Eng sitzende Stellen werden stark gehalten.
  - Lose Stellen werden schwach gehalten und schwingen nach (Secondary Motion).
  - Dazu kommen Schwerkraft, Längs- und Querfedern und Kollision der Kanten mit dem Körper.
  - Zu lange Ärmel und Hosenbeine stauchen sich am Ende (Stapeln).
- **Hängender Stoff** (Top, Kleid, Rock): Masse-Feder-Netz, oben fixiert, mit Scher- und Biegefedern.
- **Passform:** Ist ein Teil enger als der Körper, wird der Stoff gedehnt. Überschreitet die Dehnung die Dehngrenze des Stoffs, gilt das Teil als „zu eng“. Bündchen (Rippstrick) dürfen 50 % dehnen.
- **Darstellung:** zylindrische Beleuchtung mit weichen Verläufen, Glanzlicht, Faltenschatten bei Stauchung, weiche Schatten zwischen den Kleidungsschichten.

**Beste Größe:** Für jede Größe XS–XXL wird die Zugabe (Umfang Kleidungsstück − Körperumfang) je Zone berechnet. Größen, die irgendwo spannen, scheiden aus. Unter den übrigen gewinnt die, deren Zugabe dem beabsichtigten Schnitt am nächsten kommt: Pulli Brust ≈ +14 cm (locker), Jeans Bund ≈ +1 cm, Hüfte ≈ +3 cm (körpernah).

**Annahmen (vereinfacht)**

- Rumpfquerschnitt = Ellipse 1,4 : 1, Arme und Beine = Kreis.
- Körperproportionen nach Durchschnittswerten (Oberarm 18,6 %, Unterarm 14,6 %, Oberschenkel 24,5 %, Unterschenkel 24,6 % der Größe).
- Knie, Wade, Knöchel und Handgelenk werden aus Hüfte, Oberarm und Größe abgeleitet.
- Die Beispiel-Maßtabellen (XS–XXL) sind plausible Richtwerte, keine echten Herstellertabellen.

## 3D-Version (`3d.html`)

Erstellt aus einem Video ein **3D-Video**: Eine Figur mit deinen Maßen trägt Pulli und Jeans in der besten Größe, die Kamera kreist einmal um die Szene, und das Originalvideo ist oben rechts eingeblendet. Beispiel: `examples/stoffspiegel-3d-beispiel.mp4`.

Ablauf: `3d.html` öffnen → Video hochladen → warten (Analyse + Physik) → **„Als Video speichern“**. Die Körpermaße werden mit der 2D-Anprobe geteilt.

**Erdphysik in SI-Einheiten**

| Größe | Wert |
|---|---|
| Schwerkraft | g = 9,81 m/s² |
| Luftwiderstand | ½ · ρ · c_w · A · v², mit ρ = 1,225 kg/m³ und c_w = 1,2, senkrecht zur Stofffläche |
| Masse | Flächengewicht × Fläche je Stoffpunkt (Strick 300 g/m², Jeans 380 g/m²) |
| Zugsteifigkeit, richtungsabhängig | Strick quer 250 / längs 600 N/m; Bündchen quer 60 N/m; Jeans 9000 N/m. Oberhalb der Dehngrenze (30 % / 60 % / 4 %) blockiert der Stoff |
| Schubsteifigkeit | Strick 40 N/m, Jeans 250 N/m: Gewebe gibt schräg nach, deshalb fällt es weich |
| Biegesteifigkeit | Strick B = 6·10⁻⁶ N·m, Jeans 6·10⁻⁵ N·m: kleine Knicke sind fast frei, so entstehen natürliche Falten |
| Reibung | Haft- und Gleitreibung Stoff auf Körper (µ Strick 0,55, Jeans 0,45) |
| Kontakt | Körper (mit geneigter Flächennormale, z. B. trägt die Hüfte den Hosenbund), Boden, Stoff–Stoff (Selbstkollision, 9 mm) |
| Verfahren | XPBD, 600 Schritte pro Sekunde, ~9000 Stoffpunkte (~1,5 cm Netz) |

Die Kleidung ist **nirgends festgeklebt**. Der Pulli hängt auf Schultern und Nacken, die Jeans hält, weil die Hüfte breiter ist als der Bund. Reibung tut den Rest.

**Anziehen wie in Film- und Spiel-Pipelines**

1. Die Kleidung startet exakt in ihrer Schnittform.
2. Der Körper startet in der T-Pose bei 70 % Umfang und wächst ohne Schwerkraft in einer kurzen, unsichtbaren Vorbereitung in die Kleidung hinein. Eng sitzender Stoff wird dabei physikalisch korrekt gedehnt.
3. Danach schaltet sich die Schwerkraft ein: Der Stoff setzt sich (Phase 1 im Video).
4. Der Körper dreht sich Knochen für Knochen in die Pose aus dem Video (Phase 2). Die Kleidung folgt.
5. Die Bewegung aus dem Video läuft, die Kamera kreist (Phase 3).

**Schnitt in 3D:** Der Pulli ist ein Schlauch mit zwei Armlöchern, die Ärmel sind am Lochrand angesetzt (gemeinsame Punkte = Naht). Die Jeans ist ein Hüftschlauch mit Schrittnaht und zwei angesetzten Hosenbeinen. Die Maße kommen aus derselben Maßtabelle wie in der 2D-Anprobe.

**Grenzen**

- Die 3D-Haltung ist aus **einer** Kamera geschätzt (MediaPipe-Weltkoordinaten). Die Tiefe ist eine Rekonstruktion, keine Messung.
- Der Körper ist aus Kapseln und einem elliptischen Rumpf zusammengesetzt (Schaufensterpuppe), kein gescannter Körper.
- Die Selbstkollision arbeitet punktbasiert (9 mm Mindestabstand). Sehr enge Falten können sich vereinzelt durchdringen.
- Die Stoffkennwerte sind typische Größenordnungen aus der Literatur, keine Labormessungen deiner Kleidung.
- Kurze Videos (unter 8 s) werden hin und zurück abgespielt, damit die Kamerafahrt Zeit hat.

## Grenzen (2D)

- **2D:** Seitliche Ansicht und Rückenansicht sind nur angenähert. Frontal gefilmt funktioniert es am besten.
- Die Größenempfehlung gilt für die **Beispiel-Maßtabellen**. Für echte Produkte müssten deren Maßtabellen hinterlegt werden.
- Der Export enthält keinen Ton.
- Auf älteren Handys kann die Live-Kamera ruckeln. Der Video-Modus bleibt flüssig, weil vorab gerechnet wird.

## Datenschutz

Videos, Kamerabilder und Maße bleiben auf dem Gerät. Maße werden nur im `localStorage` dieses Browsers gespeichert.
