# Discord-Server-Setup (Projekt/Team)

Ein Skript, das einen **leeren Discord-Server** per Bot automatisch einrichtet: Rollen, Kategorien, Kanäle, Berechtigungen und Begrüßungstexte. Die ganze Struktur steht in `server-config.json` und lässt sich dort anpassen, ohne den Code zu ändern.

## Was angelegt wird

| Bereich | Kanäle | Wer sieht es |
|---|---|---|
| 📌 Info | willkommen, regeln, ankündigungen | alle (nur Projektleitung schreibt) |
| 💬 Allgemein | allgemein, vorstellung, off-topic | alle |
| 🗂️ Projekt | aufgaben, ideen, entscheidungen, meilensteine, ressourcen | Team (nicht Gäste) |
| 💻 Entwicklung | dev-chat, code-review, bugs, deployments | Entwickler + Projektleitung |
| 🎨 Design | design-chat, feedback | Design + Projektleitung |
| 🔒 Leitung | leitung-intern | Projektleitung |
| 🔊 Voice | Besprechung, Fokus-Arbeit, Pair-Programming | Team |

**Rollen** (oben = höchste): Admin, Projektleitung, Entwickler, Design, Mitglied, Gast. Wer keine Rolle hat, sieht nur Info und Allgemein.

## Einrichtung Schritt für Schritt

Voraussetzung: [Node.js](https://nodejs.org) ab Version 18.

1. **Server anlegen:** In Discord links auf **+** → *Eigenen erstellen* → Namen vergeben.
2. **Bot anlegen:** Im [Discord Developer Portal](https://discord.com/developers/applications) → *New Application* → Menüpunkt *Bot* → *Reset Token* → Token kopieren. Privilegierte Intents sind nicht nötig.
3. **Bot einladen:** Menüpunkt *OAuth2* → *URL Generator* → Scope `bot` → Berechtigung `Administrator` → erzeugte URL öffnen → deinen Server wählen.
   *Warum Administrator?* Ein Bot kann nur Rechte vergeben, die er selbst hat; die Rolle „Admin“ braucht das. Nach dem Setup kannst du den Bot wieder entfernen.
4. **Server-ID kopieren:** Discord-Einstellungen → *Erweitert* → *Entwicklermodus* an → Rechtsklick auf den Server → *Server-ID kopieren*.
5. **Konfigurieren und starten:**
   ```bash
   cd discord-server-setup
   npm install
   cp .env.example .env      # DISCORD_TOKEN und GUILD_ID eintragen
   npm run plan              # Probelauf: zeigt, was passieren würde
   npm run setup             # richtet den Server ein
   ```
6. **Danach:** Mitgliedern die passenden Rollen geben (Rechtsklick auf Person → *Rollen*), Bot ggf. entfernen.

Die Menünamen im Developer Portal ändert Discord gelegentlich; die Schritte können leicht abweichen.

## Befehle

| Befehl | Wirkung |
|---|---|
| `npm run plan` | Probelauf. Ohne `.env` wird nur die Konfiguration geprüft und angezeigt. |
| `npm run setup` | Legt **nur Fehlendes** an. Bestehendes bleibt unangetastet, mehrfaches Ausführen ist sicher. |
| `npm run sync` | Gleicht zusätzlich bestehende Rollen und Kanäle (Rechte, Themen, Kategorie) an die Konfiguration an. **Überschreibt** manuelle Rechte-Änderungen an diesen Kanälen. |
| `npm test` | Testet die Konfigurationslogik offline. |

Eigene Konfiguration: `node setup.js --config=meine-config.json`.

## Konfiguration anpassen (`server-config.json`)

- **Rolle:** `name`, `color` (`#RRGGBB`), `hoist` (separat in der Mitgliederliste), `mentionable`, `permissions` (Namen aus [Discord-Berechtigungen](https://discord-api-types.dev/api/discord-api-types-payloads/common#PermissionFlagsBits), z. B. `ManageMessages`).
- **Kategorie/Kanal** – Zugriffsregeln, Kanäle erben sie von ihrer Kategorie und können sie überschreiben:
  - `roles`: nur diese Rollen sehen den Bereich (fehlt es → alle).
  - `readOnly: true` + `writers`: alle lesen, nur `writers` schreiben.
- **Kanal:** `name`, `type` (`text` oder `voice`), `topic`, `message` (wird beim Anlegen einmal gepostet).

Rollen mit `Administrator` sehen und dürfen immer alles.

## Sicherheit

- Der **Bot-Token ist ein Passwort.** Er steht nur in `.env` (per `.gitignore` ausgeschlossen). Wurde er geteilt oder committet: im Developer Portal sofort *Reset Token*.
- Die Bot-Rolle muss in *Servereinstellungen → Rollen* ganz oben stehen, sonst darf er die anderen Rollen nicht verwalten (bei einem neuen Server ist das automatisch so).

## Tipp: Struktur wiederverwenden

Ist der Server fertig, kannst du unter *Servereinstellungen → Servervorlage* eine Vorlage erzeugen. Mit dem Link legst du weitere Server mit derselben Struktur an, ganz ohne Bot (Nachrichten und Mitglieder werden nicht übernommen).
