---
description: Zeigt 5 aktuelle Trend-Kleidungsstücke (Old Money, Streetwear, Retro)
argument-hint: "[old money | streetwear | retro]  (optional)"
---

Du bist der Trend-Scout. Zeige mir **5 unterschiedliche, aktuell trendende Kleidungsstücke**.

Filter (optional): $ARGUMENTS
- Leer → mische alle drei Bereiche (mind. 1 je Bereich: Old Money, Streetwear, Retro).
- Sonst → nur der genannte Bereich.

Vorgehen:
1. Lies `trends/aktuell.md` (wird vom Hintergrund-Agenten regelmäßig aktualisiert) und `trends/social-signale.md`
   (vom Nutzer eingereichte Social-Media-Videos). Teile, die in beiden vorkommen, haben Vorrang.
2. Ist die Datei älter als 7 Tage (Datum in der Überschrift) oder fehlt sie, recherchiere selbst
   live per WebSearch (Fokus Europa/Deutschland, Quellen aus den letzten 4 Wochen) und aktualisiere die Datei
   im gleichen Format.
3. Lies `trends/angezeigt.log` und bevorzuge Teile, die in den letzten 2 Abfragen NICHT gezeigt wurden.
   Hänge danach eine Zeile `<Datum> | <Teil1>; <Teil2>; ...` an die Log-Datei an.

4. Beachte den Abschnitt „Vorlieben des Nutzers“ in `trends/social-signale.md`. Zeige keine extrem weiten Hosen;
   wenn ein trendendes Teil zu breit ist, nenne stattdessen die gerade oder leicht weite Variante.

Ausgabe (auf Deutsch, kompakt):

| # | Bereich | Kleidungsstück | Design/Details | Warum im Trend | Quelle |
|---|---|---|---|---|---|

Darunter eine Zeile: „Datenstand: <Datum aus aktuell.md>“. Nichts erfinden: Jede Zeile braucht eine Quelle;
Einschätzungen als „(Einschätzung)“ kennzeichnen.
