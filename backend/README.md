# Al Leith Racing API

**In plain words:** this is our own server. The phone app and the website ask it for data (horses, races, updates), and it decides who may see or change what. It is the only part that talks to the database. Today it runs on this computer with a practice database; later it runs on AWS ([decision 0035](../mobile/docs/decisions/0035-aws-only.md)).

**State (2026-12-08):** settings checked at start, a link to the database, two health addresses, and the members' 11 tables with their rules, from the plan in [database.md](../mobile/docs/database.md). The addresses that use the tables come next. Sign-in checks (Cognito) come with the AWS setup.

## Run it on this computer

Needs Node.js 26 and Docker Desktop.

1. `cp .env.example .env` (once): local settings for the practice database.
2. `npm install` (once, and after each pull).
3. `npm run db:up`: starts PostgreSQL 18 in Docker, with fake data only.
4. `npm run db:migrate` (once, and after each pull that adds a file in `drizzle/`): builds the tables.
5. `npm run start:dev`: starts the server and restarts it on every save.
6. Open http://localhost:3000/health (the server is alive) and http://localhost:3000/ready (it can reach the database).

`npm run db:down` stops the database; its data stays for next time.

## Commands

| Command | What it does |
|---|---|
| `npm run check` | Types, code rules, formatting and the fast tests. Run before every commit. |
| `npm run test:e2e` | Starts the whole server against the practice database and calls it, and checks that the database refuses bad data. Needs `npm run db:up` and `npm run db:migrate`. |
| `npm run build` then `npm run start:prod` | Builds and runs the server the way AWS will. |
| `npm run db:generate -- --name=<what changed>` | Writes a new SQL migration file in `drizzle/` from the tables in `src/database/schema/`. |
| `npm run db:migrate` | Applies new migration files to the practice database. |
| `npm run db:studio` | Opens Drizzle Studio, a page to look at the practice data. |

## Where things are

| Path | What it holds |
|---|---|
| `src/main.ts` | Starts the server: JSON logs, clean shutdown. |
| `src/app.module.ts` | Joins the parts together. |
| `src/config/env.ts` | The settings the server needs, checked at start. |
| `src/database/` | The link to PostgreSQL (Drizzle) and the tables (`schema/`, one file per group: people, stable, updates, messages). |
| `src/health/` | `/health` and `/ready`, which AWS uses to keep the server running and to send it requests. |
| `drizzle/` | The database change files, oldest first. Never edited after they have run. |
| `test/` | Tests of the whole server. |
| `docs/` | How the server is built, its security and its tests, in plain words. |
| `compose.yaml` | The practice database in Docker. |

How it is built: [docs/architecture.md](./docs/architecture.md). Security: [docs/security.md](./docs/security.md). Testing: [docs/testing.md](./docs/testing.md).

Rules for working here: [CLAUDE.md](./CLAUDE.md). NestJS notes: [AGENTS.md](./AGENTS.md). Why these tools: [decision 0049](../mobile/docs/decisions/0049-nestjs-api-setup.md).
