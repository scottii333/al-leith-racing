# 0051 — How our API protects itself: rate limits, security headers, CORS and the address list

**State:** Accepted (the owner asked for "the standard way nowadays", 2026-12-08). Built in `backend/src/common/rate-limit.ts` and `backend/src/app.setup.ts`. **Date:** 2026-12-08

**In plain words:** four protections every public API is expected to have. A person who sends too many requests too fast is asked to wait. Every answer carries the browser safety labels. Only our own websites may call the API from a browser. Developers get one page listing every address, and production never shows it.

## What we decided

| Piece | Choice | Why |
|---|---|---|
| Rate limits (OWASP API4, API6) | **`@nestjs/throttler`** (the NestJS team's package) | 120 requests a minute per person on any address, and 20 a minute on posting (comments, horses, races, phones). Members are counted by account, visitors by internet address, so people on one phone network never block each other. Health checks are never limited. Too fast answers 429 with "try again after". |
| Horses and races in a day (OWASP API6) | A trainer adds at most **30 horses and 100 races** in 24 hours, removed ones included. Full answers 429 with the code `daily_add_limit` (since 2026-12-24), so the app can say "tomorrow" instead of "a few minutes" | Every new horse or race tells all owners. An app that does not know the code still reads the 429 as "try again in a few minutes". The numbers are in `backend/src/notifications/flood-limit.ts`. Reports have no daily limit, only the 20 a minute above. |
| Files in a day (OWASP API4, since 2026-12-24) | At most **200 files and 5 GB** for each member, counted in our database (`daily_uploads`) when the server gives an upload link; the UAE day starts it again. Full answers 429 with the code `daily_upload_limit`, and the app says to try again tomorrow | One heavy day of posting is a few dozen files, so nobody should meet it. The database counts in one step, so it also holds when several servers run. The two numbers are in `backend/src/database/schema/people.ts` and repeated as a database check, so changing them needs a migration. |
| Security headers (OWASP API8) | **NestJS's own `app.useSecurityHeaders()`** (NestJS 12.1 and later), no package | The same values as Helmet 8, the long-standing standard, now built into NestJS ([security headers](https://docs.nestjs.com/security/helmet)). One package fewer to keep updated. |
| CORS (which websites may call from a browser) | NestJS's own `enableCors`, with the list in the `CORS_ORIGINS` setting (https only) | The phone app does not need CORS. Empty today, so no website can call from a browser until we list ours. Never "any website". |
| Address list (OpenAPI, API9) | **`@nestjs/swagger`** (the NestJS team's package) at `/docs` | Built from the code and our Zod input checks, so it never goes out of date. Served only outside production: in production it is 404. |

## Pros
- Standard, documented tools from the framework's makers; little code of our own.
- Every protection is tested in `backend/test/protection.e2e-spec.ts`, on the same setup the real server uses.

## Cons and risks
- The rate limit counts in each server's memory. With several servers on AWS each counts on its own; the WAF on production adds a shared limit per internet address (planned with `infra/`). A shared store (Redis) only if that is not enough.
- The address list's viewer (`swagger-ui-dist`) ships a small analytics package (`@scarf/scarf`) whose install script asks to send a ping. npm blocks install scripts by default and we leave it blocked.
- Behind API Gateway the server must trust its forwarded internet address so visitors are told apart. API Gateway sends it in the `Forwarded` header; until 2026-12-23 the server read only `X-Forwarded-For`, so all visitors on Preview shared one limit. Only the last entry of `Forwarded` is read (`backend/src/common/client-address.ts`). This is the setting `TRUSTED_PROXIES` (how many servers sit in front: 0 on this computer, 1 behind API Gateway alone). It is never "trust everything", or anyone could fake an address to dodge the limits. `infra/` must set it (`backend/docs/architecture.md`, Settings).

## Other options we turned down
- **The `helmet` package:** the same headers, but one more package now that NestJS has them built in.
- **Rate limits only in the WAF:** counts by internet address only, so it cannot limit one member, and does not exist on this computer.
- **Writing the address list by hand:** goes out of date.

## Reconsider when
More than one server runs on AWS (shared rate limit store), or the website starts calling the API from the browser (list it in `CORS_ORIGINS`).
