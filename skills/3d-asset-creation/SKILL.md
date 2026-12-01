---
name: 3d-asset-creation
description: Erstellt, optimiert und veröffentlicht 3D-Inhalte – 3D-Modelle, Produktvisualisierungen, Szenen, Renderings, Animationen, interaktive 3D-Ansichten im Web (three.js, React Three Fiber, model-viewer, AR) sowie Druckvorlagen für 3D-Druck. Verwenden bei 3D-Erstellung, 3D-Modellierung, Blender-Skripten (bpy), GLB/glTF/USDZ/STL-Export, 3D-Produktansicht im Shop, Rendering von Produktbildern, Turntable-Videos oder 3D-Druck. Use for 3D modeling, Blender automation, web 3D, AR product views and 3D printing.
metadata:
  version: "1.0"
  language: de
---

# 3D-Erstellung

Ziel: 3D-Inhalte, die **zum Einsatzzweck passen** – ein Modell für den 3D-Druck
hat andere Anforderungen als eines für eine Shop-Produktansicht oder ein Renderbild.

## 1. Einsatzzweck klären (zuerst!)

| Zweck | Wichtig | Zielformat |
| --- | --- | --- |
| **Web/Shop-Ansicht, AR** | Kleine Dateien, schnelle Ladezeit, PBR-Materialien | GLB (glTF 2.0); USDZ für iOS-AR (Quick Look) |
| **Renderbilder / Produktfotos** | Licht, Materialien, Kamera; Polygonzahl egal | PNG/EXR, Video MP4 |
| **Animation / Social-Video** | Timing, Kamerafahrt, 9:16 oder 1:1 | MP4 (H.264), ggf. PNG-Sequenz |
| **3D-Druck** | Geschlossenes Mesh (wasserdicht), Wandstärken, Maßhaltigkeit in mm | STL, 3MF |
| **Spiel/Echtzeit** | LODs, Texture Atlas, Kollisionen | GLB, FBX |

Frage außerdem nach: vorhandenen Daten (CAD, Fotos, Skizzen, Maße), Stil
(fotorealistisch / stilisiert / Low-Poly), Software beim Nutzer, Deadline.

## 2. Weg zum Modell wählen

| Ausgangslage | Weg |
| --- | --- |
| Einfache, geometrische Objekte | **Prozedural per Code** (Blender Python `bpy`, OpenSCAD für Druckteile, three.js) |
| CAD-Daten vorhanden (STEP) | In Blender/FreeCAD importieren → retopologisieren/vereinfachen → Materialien |
| Reales Objekt vorhanden | **Photogrammetrie/3D-Scan** (Smartphone-Apps mit LiDAR/Photogrammetrie, z. B. RealityScan, Polycam) → aufräumen |
| Organische/komplexe Formen | Manuelle Modellierung in Blender oder **KI-Bild-zu-3D-Generatoren** als Rohentwurf → nachbearbeiten |
| Standard-Assets (Möbel, Pflanzen) | Bibliotheken mit klarer Lizenz (z. B. Poly Haven – CC0, Sketchfab – Lizenz je Modell prüfen) |

Der Agent kann direkt **Code** erzeugen (Blender-Skripte, three.js-Szenen, OpenSCAD);
das Ausführen von Blender erfordert eine lokale Installation beim Nutzer oder in der Umgebung.
Vorlagen: `references/blender-scripting.md`.

## 3. Qualitätsregeln

- **Maßstab:** 1 Blender-Einheit = 1 m; reale Maße verwenden. Für Druck in mm denken.
- **Saubere Geometrie:** keine doppelten Vertices, Normalen nach außen, Transformationen anwenden (Apply Scale/Rotation).
- **PBR-Materialien:** Base Color, Metallic, Roughness, Normal, (AO). Texturen in Zweierpotenzen (1024/2048 px).
- **Ursprung (Origin)** sinnvoll setzen: unten mittig für Produkte.
- **Benennung:** Objekte und Materialien sprechend benennen (`Flasche_Glas`, nicht `Cylinder.003`).

## 4. Für Web/Shop optimieren

Details: `references/web-3d.md`. Richtwerte für eine Produktansicht:
- Dateigröße GLB möglichst **< 5 MB** (ideal < 2 MB)
- Texturen komprimieren (KTX2/WebP), Geometrie mit Draco/Meshopt komprimieren
- Werkzeug: `gltf-transform` (CLI, npm) – siehe Referenz
- Einbindung am einfachsten mit `<model-viewer>` (inkl. AR auf Android/iOS)

## 5. Rendering & Content

- Studio-Licht: Drei-Punkt-Licht oder HDRI (Poly Haven), weicher Schatten auf Boden
- Kamera: Brennweite 50–85 mm für Produkte (wenig Verzerrung)
- Turntable (360°-Drehung) als Video für Social Media – Formate siehe Skill `social-media-growth`
- Serienbilder per Skript rendern, um Varianten (Farben) konsistent zu erzeugen

## 6. 3D-Druck

Checkliste: `references/3d-printing.md` (Wandstärke, Überhänge, wasserdicht, Toleranzen).

## Hinweise

- **Lizenzen prüfen** bei fremden Modellen, Texturen und KI-Generatoren (kommerzielle Nutzung erlaubt?).
- Ehrlich bleiben: Was der Agent ohne 3D-Software nicht prüfen kann (Renderergebnis, Druckbarkeit), als ungeprüft kennzeichnen und dem Nutzer einen Prüfschritt nennen.
- Marken/Designs Dritter nicht nachbauen (Marken- und Designrecht).
