# Modernes Shop-Design – Designsystem & Seitenmuster

## 1. Design-Tokens (Basis)

Definiere Tokens als CSS-Variablen (oder Tailwind-Theme), nie Werte hart im Code:

```css
:root {
  /* Farben */
  --color-bg: #ffffff;
  --color-surface: #f6f6f4;
  --color-text: #141414;
  --color-muted: #6b6b6b;
  --color-accent: #1f5eff;      /* NUR für Kauf-Aktionen & Links */
  --color-success: #1a7f4b;
  --color-danger: #c62828;
  /* Typografie */
  --font-sans: "Inter", system-ui, sans-serif;
  --font-display: "Fraunces", Georgia, serif; /* optional für Headlines */
  --step-0: 1rem; --step-1: 1.25rem; --step-2: 1.563rem; --step-3: 1.953rem; --step-4: 2.441rem;
  /* Abstände (8er-Raster) */
  --space-1: .5rem; --space-2: 1rem; --space-3: 1.5rem; --space-4: 2rem; --space-6: 3rem; --space-8: 4rem;
  --radius: 12px;
}
```

- **Kontrast:** Fließtext mindestens 4.5:1 (WCAG AA), große Schrift mindestens 3:1.
- **Max. 2 Schriftfamilien**, Fonts selbst hosten (DSGVO + Performance).
- Eine Akzentfarbe ausschließlich für primäre Aktionen → das Auge findet den Kaufbutton.

## 2. Aktuelle Gestaltungsmuster (modern, nicht verspielt)

- Große, ruhige Hero-Sektion mit **einem** klaren Nutzenversprechen + einer CTA
- Bento-Grid für Kategorien/Kollektionen
- Großzügige Produktfotos, gleiche Seitenverhältnisse (z. B. 4:5)
- Dezente Micro-Interactions (Hover-Bildwechsel, Button-Feedback); `prefers-reduced-motion` respektieren
- Sticky Header, der beim Scrollen schrumpft; Warenkorb als Seiten-Drawer statt Seitenwechsel
- Echte Fotos/UGC statt Stockbilder

## 3. Seitenmuster

### Startseite
1. Hero (Nutzenversprechen, CTA)
2. Vertrauensleiste (Versand, Rückgabe, Bewertungen)
3. Bestseller / Kategorien
4. Markengeschichte kurz
5. Social Proof (Bewertungen, UGC)
6. Newsletter mit klarem Vorteil

### Produktliste (PLP)
- Filter (mobil als Bottom-Sheet), Sortierung, Anzahl Treffer
- ProductCard: Bild, Name, Preis (inkl. MwSt.), Bewertung, ggf. Farbvarianten-Punkte

### Produktdetail (PDP) – wichtigste Seite
- Links Galerie (Zoom, Video, 3D), rechts: Name, Preis, Bewertung, Varianten, Menge, **CTA**
- Direkt unter CTA: Lieferzeit, Versandkosten, Rückgabe
- Darunter: Nutzen > Merkmale, Größentabelle, FAQ, Bewertungen, Cross-Selling
- Mobil: sticky CTA-Leiste

### Warenkorb & Checkout
- Fortschrittsanzeige, Gastbestellung, Express-Zahlung oben
- Gutscheinfeld eingeklappt (sonst verlassen Nutzer den Shop zur Codesuche)
- Gesamtkosten früh und transparent

## 4. Barrierefreiheit (BFSG / WCAG 2.2 AA)

- Alle Funktionen per Tastatur, sichtbarer Fokus
- Alt-Texte für Produktbilder, Labels für Formularfelder
- Fehlermeldungen in Textform, nicht nur farblich
- Semantisches HTML (`button`, `nav`, `main`, Überschriften-Hierarchie)
