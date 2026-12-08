# Backend (our NestJS API) — Rules

Rules for `backend/`. The root `CLAUDE.md` applies too; security rules only ever get stricter here. Read `AGENTS.md` (NestJS notes from the NestJS team) and use the official `nestjs` skills before writing code: NestJS changes faster than memory. Why it is built this way: `mobile/docs/decisions/0049-nestjs-api-setup.md`.

**Docs:** `docs/architecture.md` (layers, folders, adding a feature), `docs/security.md` (OWASP API Top 10 status), `docs/testing.md` (what to test and when). Keep them current in the same pull request as the code.

## What this is

Our own API, shared by the phone app and the website. It is the only part that reaches the database, the files and the push service. It runs on this computer for daily work and on AWS (ECS Fargate behind API Gateway) when deployed (`mobile/docs/decisions/0035-aws-only.md`).

## The stack (do not swap a piece without asking the owner)

| Piece | Tool | Rule |
|---|---|---|
| Framework | NestJS 12, ESM | Relative imports end in `.js`. Never `import type` a class that is injected. |
| Database | PostgreSQL 18, Drizzle ORM | Tables live in `src/database/schema.ts`. Load the `postgres-best-practices` and `nestjs-data` skills before changing them. |
| Database changes | Drizzle Kit migration files in `drizzle/` | Only `npm run db:generate`, then read the SQL before committing. Never edit a migration that has run anywhere; add a new one. Never change a deployed database by hand. |
| Input checks | Zod (`@Body({ schema })`) | Every input from outside is checked. Settings are checked at start (`src/config/env.ts`). |
| Health | `@nestjs/terminus` | `/health` never touches the database; `/ready` does. Answers say only up or down. |
| Tests | Vitest | Unit tests beside the code (`*.spec.ts`); full-server tests in `test/` against the practice database. |
| Code checks | oxlint, Prettier, TypeScript strict | `npm run check` must pass before every commit. |

Not used, on purpose: NestJS Observe (monitoring is decided with the owner, root `CLAUDE.md`, DevOps), Prisma and TypeORM (decision 0049), `nest deploy`.

## Security (on top of the root rules)

- **Who may do what is decided here**, from the rules in `mobile/docs/spec.md` and the table in `mobile/docs/database.md`, section 4. The app's choice of what to show is never trusted.
- **Scope every query by its owner** (`where id = ? and trainer_id = ?`), so a row that is not the caller's is simply not found (OWASP API1).
- **Insert, then catch the unique error** (answer 409), never "check first, then insert".
- **No secret in code or in a committed file.** `.env` is only for this computer; deployed settings come from SSM Parameter Store. Logs mask passwords and sign-in passes.
- **Sign-in, data and key changes** are tested in the same change and pass `/security-review` before merge.

## Daily work

`README.md` has the commands. In short: `npm run db:up`, `npm run start:dev`, `npm run check`, and `npm run test:e2e` before a pull request.

## Comments and docs

- A code comment is at most 2 sentences, says why, in plain words. No commented-out code.
- When a feature is finished, update `README.md`, `docs/` (its rows in `security.md` and the folder table in `architecture.md`), the docs in `mobile/docs/` it touches (`database.md`, `spec.md`, `system-overview.md`) and any decision record, in the same pull request.
