# How the API is built

**In plain words:** this page shows how a request travels through our server, which folder does which job, and the rule for adding a new feature. The whole system (app, website, AWS) is in [system-overview.md](../../mobile/docs/system-overview.md); this page is only the inside of the server.

**State (2026-12-08):** the skeleton is built (settings, database link, health checks), and the members' tables are in the database with their rules. The addresses that use them (controllers, services, repositories) come next, following this page.

## The path of one request

Each request goes down through these layers in order. A layer only calls the one below it, never one above.

```mermaid
flowchart TD
  App["Phone app or website"] -->|"HTTPS"| Door["Front door on AWS<br/>CloudFront, WAF, API Gateway<br/>(planned)"]
  Door --> Guard["Sign-in check<br/>(planned, with Cognito)"]
  Guard --> Controller["Controller<br/>reads the address and checks the input (Zod)"]
  Controller --> Service["Service<br/>the business rules: who may do what"]
  Service --> Repository["Repository<br/>the only place that writes database queries"]
  Repository --> Drizzle["Drizzle ORM"]
  Drizzle --> DB[("PostgreSQL 18")]

  Health["/health and /ready<br/>(built)"] -.->|"/ready only"| DB
```

| Layer | Its one job | Must never |
|---|---|---|
| **Controller** | Match the address (for example `GET /horses/:id`), check the input with a Zod schema, pass it on, shape the answer. | Hold business rules or call the database. |
| **Service** | Apply the rules from [spec.md](../../mobile/docs/spec.md) and [database.md](../../mobile/docs/database.md), section 4: who may see or change what. | Know about HTTP addresses or write SQL. |
| **Repository** | Run the database queries, always limited to the caller's own rows where the rules say so. | Decide who is allowed (the service does). |
| **Drizzle and PostgreSQL** | Store the data. The tables' own limits (lengths, one like per person) live in `src/database/schema/`. | Be reached from anywhere but a repository. |

**Why layers:** each part can be tested alone, a rule lives in one place, and changing the database tool later touches only the repositories ([decision 0049](../../mobile/docs/decisions/0049-nestjs-api-setup.md)).

## Folders: where to find anything

**The rule:** one place for each kind of thing, named after what it holds, so anyone can guess the path before searching.

| Looking for | It is always in | Example |
|---|---|---|
| A table and its limits | `src/database/schema/<group>.ts`, the same four groups as [database.md](../../mobile/docs/database.md), section 2 | `profiles` is in `people.ts`; `race_entries` in `stable.ts` |
| A change to the database | `drizzle/<date>_<what changed>/migration.sql`, written by Drizzle Kit | `drizzle/20261208082949_members_tables/` |
| The code behind an address | `src/<feature>/`, named after its main table, in the plural | `GET /horses/:id` is in `src/horses/` |
| A rule about who may do what | The feature's `*.service.ts` | `src/horses/horses.service.ts` |
| A database query | The feature's `*.repository.ts`, never anywhere else | `src/horses/horses.repository.ts` |
| An input check | The feature's `*.schemas.ts` (Zod) | `src/horses/horses.schemas.ts` |
| A test of one piece | Beside it, ending in `.spec.ts` | `horses.service.spec.ts` |
| A test of the whole server or of the database's own rules | `test/`, ending in `.e2e-spec.ts` | `test/database.e2e-spec.ts` |

**The table groups:**

| File | Tables | State |
|---|---|---|
| `people.ts` | `trainers`, `profiles` | Built |
| `stable.ts` | `horses`, `horse_trainers`, `race_entries`; later `wins`, `win_trainers`, `race_days`, `race_day_races` | Members' part built |
| `updates.ts` | `updates`, `update_videos`, `update_likes`, `update_comments`, `update_views` | Built |
| `messages.ts` | `audit_log`; later `notifications`, `devices` | `audit_log` built |
| `columns.ts` | The columns every table shares: id, created and removed times | Built |
| `index.ts` | Lists the four group files for Drizzle Kit | Built |

**Each feature folder** holds the same kinds of file (`.controller.ts`, `.service.ts`, `.repository.ts`, `.schemas.ts`, `.module.ts`) and their tests, so a new one looks like every other one.

**All folders:**

| Folder | What it holds | State |
|---|---|---|
| `src/main.ts` | Starts the server: JSON logs with passwords masked, clean shutdown. | Built |
| `src/app.module.ts` | Joins the feature folders together. | Built |
| `src/config/` | The settings the server needs, checked when it starts. A wrong setting stops it at once. | Built |
| `src/database/` | The database link (`database.module.ts`) and the tables (`schema/`). | Built: 11 tables |
| `src/health/` | `/health` (the server is alive) and `/ready` (it can reach the database). | Built |
| `src/<feature>/` | For example `src/horses/`: `horses.controller.ts`, `horses.service.ts`, `horses.repository.ts`, `horses.schemas.ts` (Zod), and their `*.spec.ts` tests. | Planned |
| `drizzle/` | The SQL change files, written by `npm run db:generate`. | Built: 2 changes |
| `test/` | Tests of the whole server and of the database's own rules, against the practice database. | Built |

## Adding a feature

1. Read the rule in [spec.md](../../mobile/docs/spec.md) and the table in [database.md](../../mobile/docs/database.md). If a rule is missing, ask the owner first.
2. Add the tables to the right group file in `src/database/schema/`, run `npm run db:generate -- --name=<what changed>`, read the SQL file it writes, and run `npm run db:migrate`.
3. Make the feature folder: schemas, repository, service, controller, module. Add the module to `app.module.ts`.
4. Write the tests in the same change ([testing.md](./testing.md)), including "someone else's row is not found".
5. Check the [security list](./security.md) and update the docs the feature touches.

## Settings

The server reads its settings from environment variables (the Twelve-Factor rule: settings outside the code). On this computer they come from `backend/.env`; on AWS from SSM Parameter Store. Every setting is listed and checked in `src/config/env.ts`, and `backend/.env.example` shows the safe practice values.

| Setting | What it is |
|---|---|
| `NODE_ENV` | `development`, `test` or `production` |
| `PORT` | The port the server listens on (3000) |
| `DATABASE_URL` | Where the database is, with its user and password |
