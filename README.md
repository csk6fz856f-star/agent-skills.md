# Agent Skills

![Open Graph Image](app/opengraph-image.png)

Agent Skills is a directory and explorer for AI agent skills. It indexes skill
repositories, lets you browse and preview SKILL.md instructions, and supports
downloading a complete skill folder for local use.

## Tech Stack

- Next.js (App Router)
- React
- TypeScript
- Tailwind CSS
- Drizzle ORM
- PostgreSQL
- oRPC

## Development

Install dependencies:

```bash
pnpm install
```

Start the dev server:

```bash
pnpm dev
```

Open http://localhost:3000 to view the app.

## Eigene Skills

Dieses Repository enthält eigene Skills unter `skills/` (Format: siehe `lib/spec.md`):

| Skill | Zweck |
| --- | --- |
| [`shop-website-builder`](skills/shop-website-builder/SKILL.md) | Moderne, konversionsstarke Online-Shops planen und bauen |
| [`research-intelligence`](skills/research-intelligence/SKILL.md) | Recherche, Quellenbewertung, Publizitäts- und Medienresonanzanalyse |
| [`3d-asset-creation`](skills/3d-asset-creation/SKILL.md) | 3D-Modelle, Renderings, Web-3D/AR und 3D-Druck |
| [`social-media-growth`](skills/social-media-growth/SKILL.md) | Social-Media-Strategie, Content, Wachstum und KPIs |
| [`search-sources`](skills/search-sources/SKILL.md) | Zeigt bei jeder Suche alle Quellen, Suchanfragen und verworfene Quellen an; prüft Links |

Nutzung in Claude Code: einen Skill-Ordner nach `.claude/skills/` (Projekt) oder
`~/.claude/skills/` (global) kopieren – er wird dann automatisch erkannt.
