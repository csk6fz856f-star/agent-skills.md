---
name: research-intelligence
description: Systematische Recherche und Publizitätsforschung – Informationen optimal zusammentragen, Quellen bewerten, Fakten prüfen und Ergebnisse als belastbaren Bericht aufbereiten. Verwenden für Markt-, Wettbewerbs-, Themen- und Zielgruppenrecherche sowie für Medien- und Resonanzanalysen (Wie wird eine Marke, Person, ein Produkt oder Thema in Presse, Web und Social Media dargestellt? Reichweite, Tonalität, Share of Voice, Meinungsführer). Use for desk research, competitive intelligence, media monitoring, publicity research, fact-checking and source evaluation.
metadata:
  version: "1.0"
  language: de
---

# Recherche & Publizitätsforschung

Ziel: Aus vielen Quellen **belastbare, nachvollziehbare** Erkenntnisse gewinnen –
mit klarer Trennung von Fakten, Annahmen und Vermutungen.

## Grundregeln (immer)

1. **Nichts erfinden.** Keine Quellen, Zahlen, Zitate oder URLs, die nicht tatsächlich gefunden und gelesen wurden.
2. **Jede Aussage belegen** – mit Quelle, Datum und (wenn möglich) Direktlink.
3. **Aktualität prüfen:** Veröffentlichungsdatum notieren; veraltete Daten kennzeichnen.
4. **Primärquellen bevorzugen** (Behörden, Studien, Geschäftsberichte, Originalpressemitteilungen) vor Sekundärquellen (Artikel über Studien).
5. **Kennzeichnen:** `[Fakt]` belegt · `[Annahme]` begründete Schlussfolgerung · `[Vermutung]` unsicher / nicht belegt.

## Arbeitsablauf

### 1. Forschungsfrage schärfen

Kläre mit dem Nutzer (nachfragen, wenn unklar):
- **Was genau** soll beantwortet werden? (1 Hauptfrage, 3–5 Teilfragen)
- **Wozu?** (Entscheidung, Präsentation, Strategie, Content)
- **Zeitraum, Region, Sprache**
- **Tiefe:** Schnellüberblick (≈ 5–10 Quellen) oder Tiefenrecherche (20+ Quellen)
- **Ausgabeformat:** Kurzbriefing, Bericht, Tabelle, Präsentation

Formuliere daraus einen Rechercheplan (Vorlage: `references/research-plan-template.md`).

### 2. Suchstrategie

- Pro Teilfrage 3–5 Suchanfragen mit Synonymen, Fachbegriffen und **mehreren Sprachen** (mind. DE + EN).
- Suchoperatoren nutzen: `"exakte Phrase"`, `site:`, `filetype:pdf`, `-ausschluss`, `after:`/`before:` (Details: `references/search-techniques.md`).
- Quellentypen bewusst mischen: offizielle Stellen, Fachpresse, Studien, Branchenverbände, Foren/Communities (für Stimmungsbild), Social Media.
- Unabhängige Suchen parallel ausführen, wenn das Werkzeug es erlaubt.

### 3. Quellen bewerten

Bewerte jede wichtige Quelle mit dem Schema in `references/source-evaluation.md`
(Autorität, Aktualität, Zweck/Interessenlage, Belegbarkeit, Übereinstimmung mit anderen Quellen).
Eine zentrale Aussage gilt erst als gesichert, wenn **mindestens zwei unabhängige** Quellen sie stützen.

### 4. Publizitäts- / Medienanalyse (wenn gefragt)

Vorgehen und Kennzahlen: `references/media-analysis.md`. Kurzfassung:
- **Sichtbarkeit:** Anzahl Erwähnungen, Kanäle, Reichweite (nur echte Daten, sonst als Schätzung markieren)
- **Tonalität:** positiv / neutral / negativ, mit Beispielzitaten
- **Themen & Narrative:** Worüber wird im Zusammenhang gesprochen?
- **Share of Voice** im Vergleich zu Wettbewerbern
- **Meinungsführer:** Welche Medien, Personen, Accounts prägen das Bild?
- **Zeitverlauf:** Spitzen und deren Auslöser

### 5. Synthese

- Erkenntnisse nach Teilfragen gliedern, nicht nach Quellen.
- Widersprüche zwischen Quellen offen benennen und erklären.
- Lücken benennen: Was konnte **nicht** belegt werden?
- Aus Erkenntnissen konkrete **Handlungsempfehlungen** ableiten.

### 6. Bericht

Struktur (Vorlage: `references/report-template.md`):
1. Kernaussagen (3–5 Punkte, je mit Belegstärke)
2. Detailergebnisse je Teilfrage
3. Handlungsempfehlungen
4. Grenzen der Recherche / offene Fragen
5. Quellenverzeichnis (Titel, Herausgeber, Datum, URL, Abrufdatum)

## Werkzeuge

- Websuche/Web-Fetch des Agenten für öffentliche Quellen.
- Für große Recherchen: Teilfragen parallel an Subagenten verteilen (z. B. Skill `deep-research`, falls verfügbar).
- Kostenlose Hilfsmittel für den Nutzer: Google Trends (Interesse im Zeitverlauf), Google Alerts (laufendes Monitoring), Statistisches Bundesamt/Eurostat (amtliche Zahlen), Google Scholar (Studien), Wayback Machine (frühere Versionen von Websites).

## Ethik & Recht

- Nur öffentlich zugängliche Informationen; keine Umgehung von Paywalls oder Logins.
- Keine Profilbildung über Privatpersonen; bei Personen des öffentlichen Lebens nur Rolle/öffentliches Wirken.
- Urheberrecht: zitieren statt kopieren, Quelle nennen.
