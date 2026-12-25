# Al Leith Racing API

**In plain words:** this is our own server. The phone app and the website ask it for data (horses, races, updates), and it decides who may see or change what. It is the only part that talks to the database. It runs on this computer with a practice database, and on AWS for Preview; production is not created yet ([decision 0035](../mobile/docs/decisions/0035-aws-only.md)).

**State (2026-12-23):** settings checked at start, health checks, the database tables, the public content and its admin addresses, Arabic translation, photo and video uploads, push messages (iPhone), and the members' addresses: horses, a trainer's record of a horse's wins, race entries, updates (likes, comments, "Seen by", removing), wins, the race calendar, notifications, phones for push messages, the team, the trainer accounts list (owners and the admin), each member's account, and the admin's tools and record. The full list is in [docs/architecture.md](./docs/architecture.md#the-addresses). Every members' address needs a Cognito sign-in pass, checked by the server since 2026-12-15 (the health checks and the public content, `GET /content`, need none; registering a phone works with or without one). The system admin can invite members through Cognito since 2026-12-15 ([decision 0060](../mobile/docs/decisions/0060-invite-members-through-our-server.md)).

## Run it on this computer

Needs Node.js 26 and Docker Desktop.

1. `cp .env.example .env` (once): local settings for the practice database.
2. `npm install` (once, and after each pull).
3. `npm run db:up`: starts PostgreSQL 18 in Docker, with fake data only.
4. `npm run db:migrate` (once, and after each pull that adds a file in `drizzle/`): builds the tables.
5. `npm run start:dev`: starts the server and restarts it on every save.
6. Open http://localhost:3000/health (the server is alive) and http://localhost:3000/ready (it can reach the database). Every address, with what it accepts, is listed at http://localhost:3000/docs (never shown in production).

`npm run db:down` stops the database; its data stays for next time.

### Inviting on this computer

Inviting a member makes a real account in the development Cognito pool and emails a real invite, so the server needs AWS access. It borrows a one-hour role, never a stored key:

1. The `alr-dev-api` profile in `~/.aws/config` (once; the four lines are in [aws-setup.md](../mobile/docs/aws-setup.md), IAM, step 3).
2. `AWS_PROFILE=alr-dev-api` in `.env` (an older `.env` copied before 2026-12-15 lacks it; add the line).
3. `aws login --profile al-leith-racing-dev` when the login has run out, then restart the server.

Without these, every invite answers 503 "Inviting is not available right now" and the server log says `CredentialsProviderError`. Nothing else needs AWS: the tests use a stand-in.

## Commands

| Command | What it does |
|---|---|
| `npm run check` | Types, code rules, formatting and the fast tests. Run before every commit. |
| `npm run test:e2e` | Starts the whole server on a throwaway test database and calls every address, and checks that the database refuses bad data. Needs `npm run db:up`. |
| `TEST_AS_APP_ROLE=1 npm run test:e2e` | The same, with the database built as AWS builds it and every file run as the restricted server user (decision 0101). Run it before a change to the database. |
| `npm run build` then `npm run start:prod` | Builds and runs the server the way AWS will. |
| `docker build -t alr-api backend` (from the repository root) | Packs the server as the container image AWS will run. The deploy workflow pushes it to that place's image store; see [docs/deploy.md](./docs/deploy.md). |
| `npm run db:generate -- --name=<what changed>` | Writes a new SQL migration file in `drizzle/` from the tables in `src/database/schema/`. |
| `npm run db:migrate` | Applies new migration files to the practice database. |
| `npm run build` then `npm run db:migrate:built` | Applies the new migration files the way AWS does: from the built server, with `drizzle-orm` instead of Drizzle Kit. Safe to run again; says "The database is up to date." and exits 0, or says why not and exits 1. See [docs/deploy.md](./docs/deploy.md). |
| `npm run db:studio` | Opens Drizzle Studio, a page to look at the practice data. |
| `npm run build` then `npm run cleanup` | The nightly clean-up ([decision 0122](../mobile/docs/decisions/0122-nightly-clean-up.md)): counts the files, read notifications and unused phones nobody needs any more, in one line. It deletes them only with `CLEAN_UP_DELETES=true`. Needs `MEDIA_BUCKET`. |
| `npm run build` then `npm run db:seed:dev` | Development only: adds 6 fake trainer updates with sample videos, likes, comments and views to the practice database, so the feed has something to show. Safe to run again; refuses any database that is not on this computer ([testing.md](./docs/testing.md#test-updates-for-development)). |
| `npm run build` then `npm run seed:preview` | Not run in any deployed place since decision 0108; it can only run when `APP_ENV=preview`: adds sample members (on `example.test`), horses, races, wins and updates so testers see every screen; makes no sign-in account. Refuses unless `APP_ENV=preview`, so it never runs on this computer or in production ([docs/deploy.md](./docs/deploy.md#the-sample-data-command-not-run-in-any-deployed-place)). Safe to run again. |
| `npm run build` then `npm run db:seed:content` | Adds the first public content (14 trainers, their horses, 22 wins, the stable numbers) from the app's own lists. Safe to run again: it adds only what is missing and never touches photos. `-- --overwrite` sets the listed words and figures back to the seed's. |
| `npm run build` then `npm run admin:first -- --email <email> --name "<full name>" --cognito-id <sub>` | Creates the first system admin profile, linked to their Cognito account (the "sub" from the Cognito console). Run once per database: it refuses while a system admin exists, so every later member is invited from the app. |

## Where things are

| Path | What it holds |
|---|---|
| `src/main.ts` | Starts the server: JSON logs, clean shutdown. |
| `src/app.module.ts` | Joins the parts together. |
| `src/config/env.ts` | The settings the server needs, checked at start. |
| `src/database/` | The link to PostgreSQL (Drizzle) and the tables (`schema/`, one file per group: people, stable, content, updates, messages). |
| `src/health/` | `/health` and `/ready`, which AWS uses to keep the server running and to send it requests. |
| `src/auth/` | Who is asking: the Cognito pass check and the member it belongs to. |
| `src/horses/`, `src/horse-wins/`, `src/race-entries/`, `src/updates/`, `src/race-days/`, `src/notifications/`, `src/devices/`, `src/profiles/` | One folder per feature: address, rules, queries, input checks, permissions. |
| `src/content/` | The public content and the admin's addresses that write it. |
| `src/photos/`, `src/reports/`, `src/push/`, `src/translation/` | Photo files, member reports, push messages, and Arabic translation. |
| `src/audit/`, `src/common/` | The admin record, and small helpers two features share. |
| `drizzle/` | The database change files, oldest first. Never edited after they have run. |
| `test/` | Tests of the whole server. |
| `docs/` | How the server is built, its security and its tests, in plain words. |
| `compose.yaml` | The practice database in Docker. |
| `Dockerfile`, `.dockerignore` | The container image for AWS (ECS Fargate). |

How it is built: [docs/architecture.md](./docs/architecture.md). Security: [docs/security.md](./docs/security.md). Deploying: [docs/deploy.md](./docs/deploy.md). Testing: [docs/testing.md](./docs/testing.md). Cutting off an account, copying the database, changing a secret: [docs/runbook.md](./docs/runbook.md).

Rules for working here: [CLAUDE.md](./CLAUDE.md). NestJS notes: [AGENTS.md](./AGENTS.md). Why these tools: [decision 0049](../mobile/docs/decisions/0049-nestjs-api-setup.md).
