---
name: search-sources
description: Zeigt bei jeder Websuche, Recherche oder Faktenfrage transparent alle Quellen an – nummerierte Belege im Text, ein Quellenverzeichnis mit Titel, Herausgeber, Datum, URL und Bewertung, die verwendeten Suchanfragen sowie geprüfte, aber verworfene Quellen. Verwenden, wenn im Web gesucht, recherchiert, Fakten geprüft oder Zahlen genannt werden, oder wenn der Nutzer nach Quellen, Belegen, Nachweisen, Links oder „woher weißt du das“ fragt. Use whenever web search results are reported, to cite and list all sources.
metadata:
  version: "1.0"
  language: de
---

# Quellen der Suche anzeigen

Ziel: Der Nutzer sieht bei jeder Antwort, **woher** jede Aussage stammt, und kann
sie selbst nachprüfen.

## Regeln (immer)

1. **Nur echte Quellen.** Eine Quelle erscheint nur, wenn sie in dieser Sitzung tatsächlich per Suche oder Abruf gefunden wurde. URLs **nie** erraten oder aus dem Gedächtnis ergänzen.
2. **Jede Tatsachenbehauptung bekommt einen Beleg** `[1]`, `[2]` … direkt hinter dem Satz.
3. **Ohne Quelle = kennzeichnen.** Aussagen aus allgemeinem Modellwissen mit `[ohne Quelle]` markieren, Schlussfolgerungen mit `[Annahme]`.
4. **Nur gelesene Inhalte belegen.** Wurde nur das Suchergebnis-Snippet gesehen, nicht die Seite selbst, steht in der Quelle `(nur Suchergebnis gesehen)`.
5. **Widersprüche zeigen.** Widersprechen sich Quellen, beide nennen und den Unterschied erklären.

## Ablauf

1. Suchen und abrufen wie gewohnt. Dabei für jede Quelle sofort notieren: Titel, Herausgeber, Datum, URL, Kernaussage, ob die ganze Seite gelesen wurde.
2. Antwort schreiben, Belege `[n]` im Text setzen.
3. Am Ende die drei Blöcke aus dem Ausgabeformat anhängen.
4. Optional, bei wichtigen Recherchen: Links mit dem Prüfskript auf Erreichbarkeit testen (siehe unten) und tote Links kennzeichnen.

## Ausgabeformat

Hänge an jede Antwort, die auf einer Suche beruht, diese Abschnitte an:

```markdown
---
### Quellen
| # | Titel | Herausgeber | Datum | Bewertung | Link |
|---|---|---|---|---|---|
| 1 | Onlinehandel 2026 | Statistisches Bundesamt | 12.03.2026 | A | https://… |
| 2 | … | … | unbekannt | B (nur Suchergebnis gesehen) | https://… |

**Bewertung:** A = Primärquelle/belastbar · B = seriös, aber einzeln/unvollständig belegt · C = unsicher (Meinung, Werbung, alt)

### Suchanfragen
- `onlinehandel umsatz deutschland 2026`
- `e-commerce germany revenue 2026 statistics`

### Geprüft, aber nicht verwendet
- https://… – Grund: veraltet (2019) / Werbeseite / kein Beleg für die Zahl
```

Für kurze Antworten mit nur 1–2 Quellen reicht eine Liste statt Tabelle:
`[1] Herausgeber: Titel (Datum) – URL`

## Links prüfen (Skript)

Prüft, ob die genannten URLs erreichbar sind (HTTP-Status). Benötigt `bash` und `curl`.
Pfad relativ zum Skill-Ordner:

```bash
bash scripts/check-sources.sh https://registry.npmjs.org/ https://registry.npmjs.org/gibt-es-nicht-xyz-123
# oder zeilenweise über stdin:
printf 'https://registry.npmjs.org/\n' | bash scripts/check-sources.sh
```

Ausgabe je Zeile:

| Ausgabe | Bedeutung | Im Quellenverzeichnis |
|---|---|---|
| `OK 200 <url>` | erreichbar | nichts vermerken |
| `FEHLER 404 <url>` | Seite existiert nicht (mehr) | „Link nicht erreichbar (404)“; Archivversion suchen (web.archive.org) |
| `FEHLER 403 <url>` | oft Bot-Schutz der Website | „nicht automatisch prüfbar“ – **nicht** als falsch werten |
| `NICHT_PRUEFBAR 000 <url>` | keine Antwort: Netzsperre der Umgebung, DNS, Zeitüberschreitung | „nicht automatisch prüfbar“ |
| `UNGUELTIG --- <eingabe>` | keine http(s)-URL (z. B. Tippfehler, `file://`, Text) | Eingabe korrigieren |

Leerzeilen, Zeilen mit `#` am Anfang, Leerzeichen am Rand und Windows-Zeilenenden werden toleriert.

Exit-Code `0` = alle OK, `1` = mindestens ein Link nicht OK, `2` = keine URLs / curl fehlt.

**Bekannte Einschränkung:** In Cloud-Umgebungen mit eingeschränktem Netzwerk
(z. B. Claude Code im Web) liefert fast jede Website `NICHT_PRUEFBAR 000`, weil
der Proxy nur Paketquellen wie npm durchlässt. Dann die Prüfung lokal ausführen
oder die Links als ungeprüft kennzeichnen.

## Zusammenspiel

- Für ausführliche Recherchen mit Quellenbewertung und Bericht: Skill `research-intelligence` (gleiches A/B/C-Schema).
