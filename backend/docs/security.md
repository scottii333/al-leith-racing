# Security of the API

**In plain words:** our API is the only door to the members' data, so it decides on every request who is asking and what they may do. We check it against two public lists: the **OWASP API Security Top 10 (2023)**, the ten most common ways APIs get broken into, and **OWASP ASVS 5.0**, a longer checklist for servers. This page says where we stand on each. The rules for the whole repository are in the root `CLAUDE.md`; the app's side is in [mobile security](../../mobile/docs/security.md).

**State (2026-12-08):** the members' tables exist with their database rules, but there is no sign-in and no address that uses them yet, so most rows below are "planned". Each one must be "built" before the API holds real data.

## The rules we always follow

- **The server decides, the app is never trusted.** What the app hides or shows is only for looks; the server checks every request again.
- **Every query is limited to the caller's own rows** where the rules say so (`where id = ? and trainer_id = ?`). Someone else's row is simply "not found".
- **Every input is checked** with a Zod schema: type, length, range. Unknown fields are dropped.
- **Errors are plain and safe:** the answer says what went wrong in simple words, never a database message or a code trace. Details go only to the logs.
- **No secrets in code or in git.** `.env` is for this computer only. On AWS, secrets live in SSM Parameter Store and the server reads them with its own role (IAM task role, least privilege).
- **Logs never hold passwords or sign-in passes** (masked in `src/main.ts`).
- **Deletes are soft** (`deleted_at`) and written to an audit log, as decided in [database.md](../../mobile/docs/database.md), section 8.
- **Every sign-in, data or key change** is tested in the same change and passes `/security-review` before it is merged.

## OWASP API Security Top 10 (2023): where we stand

| # | Risk, in plain words | How we stop it | State |
|---|---|---|---|
| API1 | **Seeing someone else's item** by changing an id in the address | Queries limited to the caller's rows; a test per feature that someone else's id answers "not found". Ids are UUIDv7, not counting numbers. The database itself refuses a race entry or an update for a horse the trainer does not train. | Partly (ids and database links built; queries planned) |
| API2 | **Weak sign-in** | Amazon Cognito signs people in; the server checks the pass (JWT) on every request with Cognito's public keys. No open sign-up: the admin invites every account. | Planned (Cognito) |
| API3 | **Seeing or changing a field you should not** (for example your own role) | Answers built from a fixed list of fields; input schemas list only the fields a person may send. | Planned |
| API4 | **Too many or too large requests** | Rate limits per person, a maximum body size, page sizes capped, a WAF in front on production, 1-second database check timeout. | Partly (health timeout built; the rest planned) |
| API5 | **Using an admin action as a normal member** | Each address declares which roles may call it (admin, trainer, owner, member); default is "no". | Planned |
| API6 | **Abusing a normal action in bulk** (for example mass comments) | Limits per person per minute on posting and liking. | Planned |
| API7 | **Making our server fetch a web address an attacker chose** | The server only calls fixed AWS services; it never fetches a link sent by a user. | Built (by design) |
| API8 | **Wrong settings** (open debug pages, missing security headers) | Settings checked at start; JSON logs; no debug pages; safe error answers; `/ready` never shows database details. Security headers and CORS come with the first real endpoints. | Partly |
| API9 | **Forgotten old addresses** | One list of addresses (OpenAPI description) with the first real endpoints; development and production are separate AWS accounts. | Planned |
| API10 | **Trusting other services blindly** | Answers from AWS services are checked before use; only HTTPS. | Planned |

## OWASP ASVS 5.0

We aim for **level 2** (the level for apps that hold personal data), checked area by area as each part is built: settings and secrets, sign-in, access control, input checks, error handling and logs, data protection. The result is recorded here when the first real feature is finished.

## Built today

| What | Where |
|---|---|
| Settings checked at start, wrong settings stop the server | `src/config/env.ts` |
| Passwords and sign-in passes masked in logs | `src/main.ts` |
| `/ready` answers only "up" or "down", never the database error | `src/health/database.health.ts` |
| Practice database reachable only from this computer (`127.0.0.1`) | `compose.yaml` |
| The database repeats every limit the app checks, and refuses a trainer's race entry or update for someone else's horse | `src/database/schema/`, tested in `test/database.e2e-spec.ts` |
| The admin record (`audit_log`) refuses every change, delete or emptying; only a new, reviewed migration could lift that | `drizzle/20261208082957_audit_log_append_only/` |
| `.env` files never committed | `.gitignore` |
| Checks on GitHub with read-only access | `.github/workflows/backend-check.yml` |
