# Security of the API

**In plain words:** our API is the only door to the members' data, so it decides on every request who is asking and what they may do. We check it against two public lists: the **OWASP API Security Top 10 (2023)**, the ten most common ways APIs get broken into, and **OWASP ASVS 5.0**, a longer checklist for servers. This page says where we stand on each. The rules for the whole repository are in the root `CLAUDE.md`; the app's side is in [mobile security](../../mobile/docs/security.md).

**State (2026-12-08):** the members' tables and their addresses (horses, race entries, updates, wins, race calendar, notifications, phones, accounts, the admin tools and the admin record) are built with their permission checks and tests. Since 2026-12-15 the server checks each Cognito pass (signature, our pool, our app, access pass, not run out) and refuses the rest; only the health checks, reading wins and the team (public facts) and registering a phone are open ([decision 0050](../../mobile/docs/decisions/0050-api-sign-in-and-permissions.md)). Every row must be "built" before the API holds real data.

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
| API1 | **Seeing someone else's item** by changing an id in the address | Every query is limited to what the caller may see, so another trainer's horse, race or update, or another member's notification, answers "not found" (tested per feature). Ids are UUIDv7. The database itself refuses a race entry or an update for a horse the trainer does not train. A race already entered for another trainer's horse still answers "not found", never "already added". Editing or removing someone else's race answers "not found" too, and so does editing another trainer's horse; the change itself is limited to the horse's id and the trainer who added it. Reporting checks the same: an update, comment or account the member cannot see answers "not found" before any other check, so a report never reveals that it exists; the member's own things answer 403 (decision 0075). A comment on an update the caller can see is not secret, so editing or removing someone else's answers "not allowed" (403). | Built |
| API3 | **Seeing or changing a field you should not** (for example your own role) | Answers are built from a fixed list of fields per address (a horse's `addedBy` is only an account id, like a race's trainer id); input schemas list only the fields a person may send, and others are dropped. Nobody changes a role: there is no address for it (decision 0079), and an invite accepts owner or trainer only, so nobody can make themselves or anyone else an admin. The first system admin is created only by a command run on the server (`npm run admin:first`), which refuses while a system admin exists. | Built for today's addresses |
| API4 | **Too many or too large requests** | Rate limits per person: 120 requests a minute, 20 a minute when posting (`src/common/rate-limit.ts`, [decision 0051](../../mobile/docs/decisions/0051-api-protection.md)); request bodies at most 100 kB (the NestJS default); pages at most 50 items; a 1-second database check timeout; a WAF in front on production. | Partly (WAF planned with `infra/`) |
| API5 | **Using an admin action as a normal member** | Each address declares its permission (`@Can`, in `*.policy.ts`); an address that declares none is refused. Record rules ("only your own") are checked in the service once the item is found. | Built |
| API6 | **Abusing a normal action in bulk** (for example mass comments) | Limits per person per minute: 20 posts (comments, horses, races, phones, reports) and 120 other requests, likes included; members are counted by account. | Built |
| API7 | **Making our server fetch a web address an attacker chose** | The server only calls fixed AWS services; it never fetches a link sent by a user. | Built (by design) |
| API8 | **Wrong settings** (open debug pages, missing security headers) | Settings checked at start; JSON logs; no debug pages; safe error answers; `/ready` never shows database details. Security headers on every answer (`app.useSecurityHeaders()`); CORS only for the websites listed in `CORS_ORIGINS` (none today). | Built |
| API9 | **Forgotten old addresses** | One list of every address, made from the code (`/docs`, OpenAPI), shown only outside production; development and production are separate AWS accounts. | Built (accounts planned) |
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
| The database repeats every limit the app checks, and refuses a trainer's race entry or update for someone else's horse, and the same race twice for one horse | `src/database/schema/`, tested in `test/database.e2e-spec.ts` |
| Every address closed without a valid Cognito pass; permissions declared per address and tested | `src/auth/`, `src/auth/token-verifier.spec.ts`, `src/*/*.policy.ts`, `test/auth.e2e-spec.ts` |
| Removing a race, update, comment, win or race day hides or removes it and writes the admin record in the same step | `src/*/*.repository.ts`, `src/audit/` |
| Only the author edits a comment, never the admin or another member (403); the change is limited to the author in the query too, and an edited comment says so to everyone (issue #287) | `src/updates/updates.policy.ts`, `src/updates/update-comments.repository.ts`, `test/updates.e2e-spec.ts` |
| Only the system admin manages accounts, never their own or another admin's, and every change goes in the admin record | `src/profiles/`, `test/profiles.e2e-spec.ts` |
| Inviting: only the system admin; every box checked before Cognito is called (email at most 128 characters, Cognito's limit); each Cognito call stops after 10 seconds; a failed invite almost always leaves no Cognito account, profile, email or admin record behind (the rare cases are in decision 0060); the invite code logs no email | `src/profiles/`, `src/profiles/member-accounts.spec.ts`, `test/invites.e2e-spec.ts` |
| AWS reached with a borrowed one-hour role allowed five Cognito actions on one pool, never a stored key (decision 0060) | `src/profiles/member-accounts.ts`, `mobile/docs/aws-setup.md` |
| The first system admin only by a server command, once per database | `src/profiles/first-admin.*`, `test/first-admin.e2e-spec.ts` |
| Fake test updates only on this computer: the command refuses unless `NODE_ENV` is `development` and the database is local, before connecting | `src/updates/dev-test-updates.safety.spec.ts`, `test/dev-test-updates.e2e-spec.ts` |
| The app never gets a stored file name: each video comes only as a link, made in one place, and test clips get none in production. Real uploads get short-lived signed S3 links when file storage is built | `src/updates/video-links.ts`, `src/updates/video-links.spec.ts`, `test/updates.e2e-spec.ts` |
| Removing an account takes effect on the next request and forgets its phones | `src/profiles/profiles.repository.ts`, `src/auth/` |
| The team list shows team facts only, never emails or who has an account | `src/trainers/`, `test/trainers.e2e-spec.ts` |
| The trainer accounts list goes only to owners and the admin, with only each trainer's id and full name, never removed accounts; a trainer gets 403 (R3). The feed's trainer filter adds to R3, so a trainer asking for another trainer gets an empty page | `src/profiles/profiles.policy.ts`, `src/updates/updates.repository.ts`, `test/trainer-accounts.e2e-spec.ts`, `test/updates.e2e-spec.ts` |
| "Liked by" goes to every member who may see the update, so another trainer's update, an unknown or a removed one answers 404 (R3); each person comes with only their id, full name, role and like time, never the email | `src/updates/updates.service.ts`, `src/updates/updates.repository.ts`, `test/updates.e2e-spec.ts` |
| Agreeing to the community rules: only to the current version (409 otherwise), only for the member's own account (the address has no id), with the database's time, never the phone's; the database refuses an agreement without its time or version (R23, decision 0076) | `src/profiles/`, `test/community-rules.e2e-spec.ts`, `test/database.e2e-spec.ts` |
| Posting needs the community rules: adding or editing a comment, a race or a horse answers 403 `community_rules_not_agreed` until the member agrees to the current version, for every role, the system admin too. The check reads the version loaded with the member at sign-in, so it costs no extra query, and refuses when it is missing. Removing your own content, the admin's restore, likes, seen, views, reports, reading and the agreement itself are never blocked. A unit test checks every POST, PUT and PATCH in every controller and fails if one is added without `@RulesAgreed()` and is not on its short, commented allow list (the admin's tools, likes, seen, views, phones, notifications, reports and agreeing) (R23, decision 0076) | `src/profiles/rules-agreed.guard.ts`, `src/profiles/rules-agreed.guard.spec.ts`, `test/community-rules-posting.e2e-spec.ts` |
| The number of unseen updates goes only to owners and the admin, each counted from their own last visit to Updates, never removed updates; a trainer gets 403 (R3, issue #296) | `src/updates/updates.policy.ts`, `src/updates/updates.repository.ts`, `test/unseen-updates.e2e-spec.ts` |
| Only the system admin adds or removes wins and race days, or brings back a hidden item | `src/common/admin.policy.ts`, `test/wins.e2e-spec.ts`, `test/race-days.e2e-spec.ts` |
| A member's phone can only be forgotten by that member, and a visitor cannot unlink it. Whoever signs in on the phone takes it over, because the phone itself says who is signed in | `src/devices/`, `test/devices.e2e-spec.ts` |
| Notifications are written in the same step as the like, comment, horse, race, win or race day, and never to the person who acted | `src/notifications/`, `test/notifications.e2e-spec.ts` |
| Reports: only owners and trainers, never about their own things or things they cannot see; the system admin's comments and account cannot be reported (404), since the admin is the one who reads reports; one open report per person per thing, held by a database unique index (two requests at once cannot both pass); the report and every system admin's notification saved in one step. The answer is only the report's id, and the reported member is never told who reported them. Only the system admin lists, counts and closes reports (403 for anyone else), so the reporter's name reaches nobody else; closing locks every open report about the same thing, so a second close answers 409; the action, the closing and the admin record are saved in one step, and nobody is notified | `src/reports/`, `test/reports.e2e-spec.ts`, `test/report-admin.e2e-spec.ts`, `test/database.e2e-spec.ts` |
| The admin record (`audit_log`) refuses every change, delete or emptying; only a new, reviewed migration could lift that | `drizzle/20261208082957_audit_log_append_only/` |
| The admin record never holds a name or email, only which account (an invite also keeps the role), so deleting an account leaves no personal data in it. The address that reads it sends each account's current name and email, and only the role, report and race day facts of `details`, so the names and emails of older entries stay in the database (decision 0066) | `src/profiles/profiles.repository.ts`, `src/audit/`, `test/profiles.e2e-spec.ts`, `test/audit.e2e-spec.ts` |
| Rate limits, security headers, CORS and the address list, tested on the real setup | `src/app.setup.ts`, `src/common/rate-limit.ts`, `test/protection.e2e-spec.ts` |
| `.env` files never committed | `.gitignore` |
| Checks on GitHub with read-only access | `.github/workflows/backend-check.yml` |
