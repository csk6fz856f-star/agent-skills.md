# 3D im Web / im Shop

## Option A: `<model-viewer>` (einfachster Weg, inkl. AR)

Web-Komponente von Google; funktioniert ohne Framework.

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js"></script>

<model-viewer
  src="/models/flasche.glb"
  ios-src="/models/flasche.usdz"
  alt="Grüne Glasflasche, 3D-Ansicht"
  poster="/models/flasche-poster.webp"
  camera-controls
  auto-rotate
  ar
  ar-modes="webxr scene-viewer quick-look"
  shadow-intensity="1"
  environment-image="neutral"
  loading="lazy"
  style="width:100%;aspect-ratio:1/1;">
</model-viewer>
```

- `poster` zeigt sofort ein Bild → kein leerer Bereich beim Laden.
- Versionsnummer vor Einsatz auf npm prüfen und fest angeben.
- USDZ für iOS Quick Look z. B. mit Blender-USD-Export oder Apples Reality Converter (macOS) erzeugen.

## Option B: three.js / React Three Fiber (volle Kontrolle)

Für Konfiguratoren (Farbe/Material live ändern), Scroll-Animationen, eigene Szenen.
In React: `@react-three/fiber` + `@react-three/drei` (`useGLTF`, `Stage`, `OrbitControls`).
3D-Canvas lazy laden (`dynamic import`), damit die übrige Seite schnell bleibt.

## Optimierung mit gltf-transform

```bash
npm install --global @gltf-transform/cli

gltf-transform inspect modell.glb                 # Größe, Texturen, Polygone anzeigen
gltf-transform optimize modell.glb modell-opt.glb \
  --compress meshopt --texture-compress webp       # Geometrie + Texturen komprimieren
gltf-transform resize modell-opt.glb modell-opt.glb --width 2048 --height 2048
```

Optionen ändern sich gelegentlich → `gltf-transform optimize --help` prüfen.
Vorher/Nachher-Größe und Sichtprüfung dokumentieren.

## Checkliste

- [ ] GLB < 5 MB (ideal < 2 MB), Poster-Bild vorhanden
- [ ] Modell steht auf dem Boden, zeigt mit der Vorderseite zur Kamera
- [ ] Reale Maße (wichtig für AR „in meinem Raum ansehen“)
- [ ] Alt-Text, Bedienung per Tastatur möglich
- [ ] Auf iOS (Quick Look) und Android (Scene Viewer) getestet
