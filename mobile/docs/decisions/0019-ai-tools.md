# 0019 — AI tools (skills and MCP servers) for the project

**State:** Accepted (approved by the project owner, 2026-11-06). **The Supabase skills and docs MCP are removed when Supabase leaves the code** ([0035](./0035-aws-only.md), step 6); `postgres-best-practices` stays useful for RDS PostgreSQL. AWS tools are asked for separately.   **Date:** 2026-11-06

**In plain words:** "skills" are instruction packs written by the makers of our tools (Expo, Supabase) that tell an AI assistant the current, correct way to use them. "MCP servers" let the assistant use a tool directly, such as searching official docs or tapping through the app in the simulator. We add only official ones that this project uses, and share them with the team through the repository.

## What we decided

| Tool | What it gives | Where it is set |
|---|---|---|
| Expo plugin (official) | About 30 skills: routing, native UI, animation, data, EAS build, update and workflows, plus the Expo docs | `.claude/settings.json` |
| Supabase skills (official): `supabase`, `postgres-best-practices` | Correct use of the database, sign-in, RLS, storage, realtime; schema and query performance | `.claude/settings.json` |
| Supabase docs MCP (comes with the skills) | Searches Supabase's docs. Set to `features=docs`: **no access to any database** | Comes with the plugin |
| Maestro MCP (official) | Lets the assistant tap through the app in the simulator while writing screen tests | `.mcp.json` |

## Pros
- The assistant follows each maker's current rules instead of old memory, so fewer mistakes.
- Shared through the repository: every team member gets the same tools when they open the project.
- Screen tests are written against the real app, so they are right the first time more often.

## Cons and risks
- Each team member approves the MCP servers once, and the Supabase docs MCP asks for a Supabase sign-in.
- Skills update from their makers' repositories. A bad update could give poor advice. Reviews and our own rules still apply.
- Maestro MCP needs Java 17 or newer on the computer.

## Other options we turned down
- **The full Supabase MCP with database access:** it can read and change a deployed database, which breaks our rule that deployed data is never changed by hand.
- **Community NestJS, Maestro or Supabase skills:** not official, quality and upkeep unknown, and official ones exist for Maestro and Supabase.
- **Next.js and Lighthouse skills:** the website is reference-only for now.

## Reconsider when
`backend/` is created (look again for an official NestJS skill), the website becomes active again, or the app ships to a store.
