---
name: shop-website-builder
description: Plant und baut moderne, schnelle und konversionsstarke Online-Shops (E-Commerce-Websites) mit zeitgemäßem Design. Verwenden, wenn ein Shop, Webshop, Onlineshop, Produktseite, Warenkorb, Checkout, Storefront oder eine E-Commerce-Landingpage erstellt, neu gestaltet oder verbessert werden soll – inkl. Plattformwahl (Shopify, WooCommerce, Shopware, Headless/Next.js), Designsystem, SEO, Performance, Barrierefreiheit und rechtlichen Pflichtangaben (DE/EU). Use for building or redesigning an online shop, e-commerce store, product page or checkout.
metadata:
  version: "1.0"
  language: de
---

# Shop-Website erstellen (modernes Design)

Ziel: Ein Shop, der **verkauft**, nicht nur gut aussieht. Design, Geschwindigkeit,
Vertrauen und ein reibungsloser Checkout zählen mehr als Effekte.

## Arbeitsablauf

Arbeite die Phasen der Reihe nach ab. Bestätige nach Phase 1 und Phase 2 kurz mit
dem Nutzer, bevor du Code in größerem Umfang schreibst.

### Phase 1 – Ziel und Rahmen klären (Briefing)

Frage nach, wenn diese Punkte fehlen (nicht raten):

1. **Was wird verkauft?** Physisch, digital, Dienstleistung, Abo? Anzahl Produkte/Varianten?
2. **Zielgruppe & Markt:** Wer kauft, in welchen Ländern, welche Sprachen/Währungen?
3. **Marke:** Gibt es Logo, Farben, Schriften, Bildmaterial? Tonalität (premium, verspielt, technisch …)?
4. **Betrieb:** Wer pflegt den Shop später? (Bestimmt die Plattformwahl!)
5. **Budget & Zeitrahmen**, vorhandene Systeme (ERP, Warenwirtschaft, Versanddienstleister).
6. **Zahlungsarten** (PayPal, Kreditkarte, Klarna, Rechnung, Apple/Google Pay).

Ergebnis: ein kurzes Briefing (Vorlage: `references/briefing-template.md`).

### Phase 2 – Plattform wählen

Nutze die Entscheidungsmatrix in `references/platform-decision.md`. Faustregel:

| Situation | Empfehlung |
| --- | --- |
| Kein Entwicklerteam, schnell live, Standard-Shop | **Shopify** (gehostet) |
| WordPress vorhanden, Content-lastig, volle Kontrolle | **WooCommerce** |
| DACH-B2B/B2C, komplexe Prozesse | **Shopware** |
| Eigenes Entwicklerteam, maximale Design-/Performance-Freiheit | **Headless** (Next.js + Shopify Storefront API / Medusa / Saleor) |
| Sehr wenige Produkte, Landingpage-Charakter | Statische Seite + Stripe Payment Links / Shopify Buy Button |

Begründe die Empfehlung in 2–3 Sätzen und nenne Nachteile/Risiken (z. B. laufende
Gebühren, Wartungsaufwand, Lock-in).

### Phase 3 – Informationsarchitektur

Lege Seitenstruktur und Navigation fest, bevor du gestaltest:

- Startseite → Kategorien → Produktliste (PLP) → Produktdetail (PDP) → Warenkorb → Checkout → Bestätigung
- Pflichtseiten: Impressum, Datenschutz, AGB, Widerruf, Versand & Zahlung, Kontakt
- Hauptnavigation max. ~7 Punkte; Suche immer sichtbar ab ca. 50 Produkten
- URL-Schema sprechend: `/kategorie/produktname`

### Phase 4 – Design (modern & konversionsstark)

Details und Checklisten: `references/design-system.md`. Kernprinzipien:

- **Designsystem zuerst:** Farb-Tokens, Typografie-Skala, Abstände (4/8-px-Raster), Radius, Schatten – als CSS-Variablen/Tailwind-Theme.
- **Mobile first:** Der Großteil des Traffics ist in der Regel mobil. Daumenfreundliche Buttons (≥ 44 × 44 px), Sticky „In den Warenkorb“ auf der PDP.
- **Produktbilder sind das Design:** einheitlicher Hintergrund, gleiche Seitenverhältnisse, Zoom, mehrere Ansichten, optional 3D/AR (siehe Skill `3d-asset-creation`).
- **Ruhe statt Effekte:** viel Weißraum, klare Hierarchie, ein Akzentfarbe für Kauf-Aktionen.
- **Vertrauen sichtbar machen:** Bewertungen, Versand-/Rückgabeinfo nahe am Kaufbutton, Zahlungslogos, echte Kontaktdaten.
- **Dark Mode** nur, wenn er sauber umgesetzt wird (Produktfotos prüfen).

Wenn eine UI gebaut wird und der Skill `frontend-design` verfügbar ist, nutze ihn zusätzlich.

### Phase 5 – Umsetzung

- Komponenten modular bauen: `ProductCard`, `PriceTag`, `VariantPicker`, `CartDrawer`, `TrustBadges`, `Breadcrumbs`.
- Preise immer inkl. MwSt. anzeigen, Grundpreis bei Bedarf (PAngV), Versandkosten-Hinweis.
- Bilder: modernes Format (AVIF/WebP), `srcset`, Lazy Loading unterhalb des sichtbaren Bereichs, feste Seitenverhältnisse gegen Layout-Sprünge.
- Checkout: Gastbestellung erlauben, so wenige Felder wie möglich, Adress-Autovervollständigung, Express-Zahlungen oben.
- Strukturierte Daten (`Product`, `Offer`, `AggregateRating`, `BreadcrumbList`) als JSON-LD.

### Phase 6 – Qualitätsprüfung vor Livegang

Arbeite `references/launch-checklist.md` vollständig ab (Performance, SEO,
Barrierefreiheit, Recht, Tracking, Testbestellungen). Melde offene Punkte
ausdrücklich, statt sie zu verschweigen.

## Wichtige Hinweise

- **Recht (DE/EU):** Impressum, Datenschutzerklärung, Cookie-Einwilligung, Widerrufsbelehrung, „zahlungspflichtig bestellen“-Button, Barrierefreiheitsstärkungsgesetz (BFSG, gilt seit 28.06.2025 für viele B2C-Shops). Rechtstexte **nicht selbst erfinden** – auf Generatoren von Händlerbund, IT-Recht-Kanzlei, Trusted Shops o. ä. oder anwaltliche Prüfung verweisen.
- **Keine erfundenen Bewertungen, Siegel oder Knappheitsangaben** – das ist irreführend und abmahnfähig.
- Trenne in deinen Antworten **Fakten** (z. B. Plattform-Features) von **Annahmen** (z. B. erwartete Konversionsrate).
- Gebühren und Features von Plattformen ändern sich – vor einer Empfehlung aktuelle Preise auf der offiziellen Seite prüfen.

## Ergebnis-Format

Liefere am Ende jeder Phase:
1. Kurze Zusammenfassung der Entscheidungen (mit Begründung)
2. Konkrete nächste Schritte
3. Offene Fragen/Risiken
