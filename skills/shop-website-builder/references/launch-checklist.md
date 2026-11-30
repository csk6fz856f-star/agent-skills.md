# Launch-Checkliste

Jeden Punkt mit ✅ / ❌ / ➖ (nicht relevant) bewerten und offene Punkte melden.

## Performance
- [ ] Lighthouse/PageSpeed mobil geprüft; Core Web Vitals im grünen Bereich (LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1)
- [ ] Bilder in AVIF/WebP, responsive, mit festen Seitenverhältnissen
- [ ] Keine unnötigen Apps/Plugins/Third-Party-Skripte
- [ ] Fonts selbst gehostet, `font-display: swap`

## SEO
- [ ] Eindeutige Title/Meta-Description pro Seite
- [ ] JSON-LD: Product, Offer, BreadcrumbList, Organization
- [ ] XML-Sitemap, robots.txt, Canonical-Tags (Filterseiten!)
- [ ] Sprechende URLs, Weiterleitungen alter URLs (301) bei Relaunch

## Barrierefreiheit
- [ ] Tastaturbedienung komplett inkl. Checkout
- [ ] Kontraste WCAG AA, Alt-Texte, Formular-Labels
- [ ] Erklärung zur Barrierefreiheit (BFSG) vorhanden, falls Pflicht

## Recht (DE/EU) – von Fachleuten prüfen lassen
- [ ] Impressum, Datenschutz, AGB, Widerrufsbelehrung + Muster-Widerrufsformular
- [ ] Cookie-Einwilligung vor dem Laden von Tracking
- [ ] Preise inkl. MwSt., Versandkosten, ggf. Grundpreis
- [ ] Bestellbutton „zahlungspflichtig bestellen“
- [ ] Streitbeilegungs-Hinweise aktuell (Rechtslage prüfen)

## Funktion
- [ ] Testbestellungen mit jeder Zahlungsart (inkl. Storno/Erstattung)
- [ ] Bestätigungs-E-Mails, Rechnungen korrekt
- [ ] Mobil auf echten Geräten (iOS Safari, Android Chrome) getestet
- [ ] 404-Seite, Suche ohne Treffer, ausverkaufte Produkte

## Messung
- [ ] Analytics (einwilligungskonform) + E-Commerce-Events (view_item, add_to_cart, begin_checkout, purchase)
- [ ] Google Search Console / Bing Webmaster eingerichtet
- [ ] Backup- und Update-Plan festgelegt
