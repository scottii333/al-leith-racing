# 0049 — How our API is built: NestJS 12, Drizzle, Zod, PostgreSQL 18

**State:** Accepted (approved by the project owner, 2026-12-08). Skeleton built in `backend/`.   **Date:** 2026-12-08

**In plain words:** our server (the API that the app and the website talk to) is written with NestJS, the framework chosen in [0012](./0012-nestjs-api-on-aws.md) and [0035](./0035-aws-only.md). This record says which version and which helper tools it uses, checked against NestJS's own website and skills on 2026-12-08, so everyone builds it the same way.

## What we decided

| Piece | Choice | Why |
|---|---|---|
| Framework | **NestJS 12.6** (newest), ESM, TypeScript strict, Node.js 26 | What `nest new` makes today ([first steps](https://docs.nestjs.com/first-steps)). Node 26 matches the app's checks. |
| Database tool | **Drizzle ORM** (v1, release candidate, exact version pinned) with NestJS's own `@nestjs/drizzle` | The database's own limits (lengths, distances, one like per person) are written in the table code and land in the SQL change files by themselves ([database.md](../database.md), section 7). Made by the NestJS team ([Drizzle chapter](https://docs.nestjs.com/data/drizzle)). |
| Database changes | **SQL migration files** written by Drizzle Kit into `backend/drizzle/` | Readable, reviewed in pull requests, applied the same way everywhere (root `CLAUDE.md`, DevOps). |
| Input checks | **Zod** | NestJS recommends it for settings; with request bodies it avoids a known class-validator gap where `null` slips through. |
| Database on this computer | **PostgreSQL 18** in Docker (port 5433) | Makes UUIDv7 ids itself, as planned in database.md. RDS must offer version 18 in the UAE region; checked when `infra/` is built. |
| Health | **`@nestjs/terminus`**: `/health` (alive) and `/ready` (can reach the database) | What AWS uses to keep the server running and to send it requests. Answers say only up or down. |
| Tests, code rules | **Vitest**, **oxlint**, Prettier | The NestJS 12 defaults. |
| AI help | The official **NestJS skills** ([0019](./0019-ai-tools.md)) | Written by the NestJS team for version 12. |

**Not added now:** NestJS Observe (NestJS's own monitoring service, outside AWS; monitoring is decided with the owner), sign-in checks (they come with Cognito in `infra/`), rate limits and the API description page (OpenAPI), which come with the first real endpoints.

## Pros
- Newest versions, checked against the makers' own pages, so fewer surprises later.
- One language (TypeScript) for the app, the server and the tables.
- Database limits live next to the tables and cannot be forgotten in a later change.
- The readiness check never shows database details to the public.

## Cons and risks
- **Drizzle v1 is a release candidate** and `@nestjs/drizzle` is new (0.0.2). Exact versions are pinned, and all database code stays in `src/database/` and the repositories, so a switch would touch few files.
- NestJS 12 is ESM-only: imports end in `.js`, and some older Node examples online no longer apply.
- Development needs Docker Desktop running for the database.

## Other options we turned down, and why
- **Prisma:** the most popular, with a fine data viewer, but its schema cannot hold the database's limit checks yet ([Prisma: check constraints](https://www.prisma.io/docs/orm/v7/more/troubleshooting/check-constraints)), and NestJS has no package of its own for it.
- **TypeORM:** stable and supported by NestJS, but older, and its `save()` can bring back a row that someone just deleted, as NestJS's own skill warns.
- **class-validator for inputs:** still supported, but lets `null` through optional fields.
- **NestJS Observe now:** a separate company service outside AWS and the UAE; CloudWatch is already planned.

## Reconsider when
Drizzle v1 is final (move to it), Prisma's schema learns limit checks, RDS does not offer PostgreSQL 18 in the UAE, or NestJS 13 arrives.
