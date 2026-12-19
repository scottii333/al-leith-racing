# How the API is built

**In plain words:** this page shows how a request travels through our server, which folder does which job, and the rule for adding a new feature. The whole system (app, website, AWS) is in [system-overview.md](../../mobile/docs/system-overview.md); this page is only the inside of the server.

**State (2026-12-08):** settings, database link, health checks, the members' tables, and the members' addresses: horses, race entries, updates (with likes, comments and "Seen by"), wins, the race calendar, notifications, phones for push messages. Every members' address needs a Cognito sign-in pass, checked by the server since 2026-12-15 ([decision 0050](../../mobile/docs/decisions/0050-api-sign-in-and-permissions.md)). Posting a new update waits for the file storage (S3).

## The path of one request

Each request goes down through these layers in order. A layer only calls the one below it, never one above.

```mermaid
flowchart TD
  App["Phone app or website"] -->|"HTTPS"| Door["Front door on AWS<br/>CloudFront, WAF, API Gateway<br/>(planned)"]
  Door --> Guard["Sign-in check: who is asking<br/>(built, checks the Cognito pass)"]
  Guard --> Policy["Permission check: may they call this address<br/>(built, *.policy.ts)"]
  Policy --> Controller["Controller<br/>reads the address and checks the input (Zod)"]
  Controller --> Service["Service<br/>the business rules: who may do what"]
  Service --> Repository["Repository<br/>the only place that writes database queries"]
  Repository --> Drizzle["Drizzle ORM"]
  Service --> Outside["Outside service, behind its own class<br/>(Cognito: src/profiles/member-accounts.ts)"]
  Drizzle --> DB[("PostgreSQL 18")]

  Health["/health and /ready<br/>(built)"] -.->|"/ready only"| DB
```

| Layer | Its one job | Must never |
|---|---|---|
| **Sign-in check** | Find the member from the pass, loaded from `profiles` on every request (`src/auth/`). | Trust a role written in the pass. |
| **Permission check** | Refuse an address the member may not call at all, like an owner adding a horse (`*.policy.ts`). | Be skipped: an address without a declared permission is refused. |
| **Controller** | Match the address (for example `GET /horses/:id`), check the input with a Zod schema, pass it on, shape the answer. | Hold business rules or call the database. |
| **Service** | Apply the rules from [spec.md](../../mobile/docs/spec.md) and [database.md](../../mobile/docs/database.md), section 4: who may see or change what. | Know about HTTP addresses or write SQL. |
| **Repository** | Run the database queries, always limited to the caller's own rows where the rules say so. | Decide who is allowed (the service does). |
| **Drizzle and PostgreSQL** | Store the data. The tables' own limits (lengths, one like per person) live in `src/database/schema/`. | Be reached from anywhere but a repository. |

**Why layers:** each part can be tested alone, a rule lives in one place, and changing the database tool later touches only the repositories ([decision 0049](../../mobile/docs/decisions/0049-nestjs-api-setup.md)).

## Folders: where to find anything

**The rule:** one place for each kind of thing, named after what it holds, so anyone can guess the path before searching.

| Looking for | It is always in | Example |
|---|---|---|
| A table and its limits | `src/database/schema/<group>.ts`, the same four groups as [database.md](../../mobile/docs/database.md), section 2. A table of the app's people is made with `app.table` (the `app` schema, `app-schema.ts`); public content with `pgTable` until it moves to `content` (decision 0063) | `profiles` is in `people.ts`; `race_entries` in `stable.ts` |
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
| `stable.ts` | `horses`, `horse_trainers`, `race_entries`, `horse_wins`, `wins`, `win_trainers`, `race_days`, `race_day_races` | Built |
| `updates.ts` | `updates`, `update_media`, `update_likes`, `update_comments`, `update_views` | Built |
| `messages.ts` | `audit_log`, `notifications`, `devices`, `reports` | Built |
| `columns.ts` | The columns every table shares: id, created and removed times | Built |
| `index.ts` | Lists the four group files for Drizzle Kit | Built |

**An outside service** (Cognito today; S3, SNS and SES later) sits behind an abstract class in the feature that uses it, like `src/profiles/member-accounts.ts`: the service calls it, the module picks the real one, and the tests swap in a stand-in, so no test reaches AWS. Each call has a time limit, because AWS's library waits for ever by default. When a database save and an outside call must succeed together, the repository takes the outside step as a last action inside its transaction (`beforeCommit`), so a failure undoes the save.

**Each feature folder** holds the same kinds of file (`.controller.ts`, `.service.ts`, `.repository.ts`, `.schemas.ts`, `.policy.ts`, `.module.ts`) and their tests, so a new one looks like every other one. A table that belongs to another (like `update_comments` under `updates`) gets its own `update-comments.*` files in that feature's folder.

**All folders:**

| Folder | What it holds | State |
|---|---|---|
| `src/main.ts` | Starts the server: JSON logs with passwords masked, clean shutdown. | Built |
| `src/app.module.ts` | Joins the feature folders together. | Built |
| `src/app.setup.ts` | Security headers, CORS and the address list (`/docs`, not in production); used by the server and the tests alike. | Built |
| `src/config/` | The settings the server needs, checked when it starts. A wrong setting stops it at once. | Built |
| `src/database/` | The database link (`database.module.ts`) and the tables (`schema/`). | Built: 19 tables (14 in the `app` schema, 5 public content) |
| `src/health/` | `/health` (the server is alive) and `/ready` (it can reach the database). | Built |
| `src/auth/` | Who is asking: the Cognito pass check, the sign-in check that loads the member, and the member type. | Built |
| `src/audit/` | Writes the admin record (`audit_log`) inside the same step as the change it records, and `GET /audit-log` for the admin. | Built |
| `src/common/` | Small helpers two or more features need, one job per file: paging, the date cursor, the UAE date, the "system admin only" rule (`admin.policy.ts`), the rate limits (`rate-limit.ts`), and the error filter that keeps the values of a failed save out of the log (`unexpected-error.filter.ts`). | Built |
| `src/horses/` | `GET /horses`, `GET /horses/:slug`, `POST /horses`, `PATCH /horses/:id`, `DELETE /horses/:id`, `POST /horses/:id/restore` (removing and bringing back are in `horse-removal.repository.ts`), and the horse's one photo: `POST /horses/:id/photo/upload`, `PUT /horses/:id/photo`, `DELETE /horses/:id/photo` | Built |
| `src/content/` | The shared rules for the public content the system admin writes (decision 0063): plain-text checks for English and Arabic words (no hidden direction characters, control characters, tags or links; both languages or neither) in `content-rules.ts`, and the address maker in `slug.ts` (made from the name, never typed, a number added on a clash). No address of its own yet: the trainer, horse and win admin routes will use them | Rules built, routes not yet |
| `src/photos/` | What a horse's photo and a member's photo share (decision 0089): the file storage door set up once for updates, horses and members (`photos.module.ts`), the upload link, the check that a file arrived and is the right type and size, and the viewing link (`photo-files.ts`), the photo types and folder names (`photo-rules.ts`, which also holds the admin-only `content/trainers` and `content/wins` folders for the public team and wins) and the two input checks (`photos.schemas.ts`). It has no address of its own: the horse and member addresses call it | Built |
| `src/race-entries/` | `GET /race-entries`, `GET /race-entries/:id`, `POST /race-entries`, `PATCH /race-entries/:id`, `DELETE /race-entries/:id` | Built |
| `src/updates/` | The feed, one update, editing (`update-edits.*`, with `update-edit-plan.ts` for the file list), removing, likes, "Seen by", and comments. Also the development-only command that adds fake test updates (`dev-test-updates.*`, `npm run db:seed:dev`), never an address. `sample-clips.ts` is the one list of those test clips; `video-links.ts` is the one place that turns a stored file name into a link | Built (posting waits for S3) |
| `src/horse-wins/` | A trainer's own record of a horse's wins (decision 0088): `GET /horses/:slug/wins`, `POST /horses/:id/wins`, `PATCH /horse-wins/:id`, `DELETE /horse-wins/:id`, `POST /horse-wins/:id/restore`. Kept apart from `src/wins/`, which is the public Wins page | Built (the app's screens come next) |
| `src/wins/` | `GET /wins`, `GET /wins/:slug`, `POST /wins`, `DELETE /wins/:id` | Built (editing waits for the admin screens) |
| `src/race-days/` | `GET /race-days`, `POST /race-days`, `DELETE /race-days/:id` | Built |
| `src/notifications/` | The member's notifications, the unread count, marking read; and the helpers that write them when someone likes, comments, a trainer adds a horse or race, or the admin adds a win or race day | Built (push and live delivery planned) |
| `src/trainers/` | `GET /trainers`, `GET /trainers/:slug`: the team, public facts | Built |
| `src/profiles/` | `GET /me`, a member's own photo (`POST /me/photo/upload`, `PUT /me/photo`, `DELETE /me/photo`) and agreeing to the community rules (`POST /me/community-rules`, `community-rules.ts` holds the current version), `GET /trainer-accounts` (owners and the admin, `trainer-accounts.controller.ts`), and the admin's tools under `/members`: list, correct a name, invite a member (Cognito makes the account and emails the invite, through `member-accounts.ts`), remove access. A role is fixed at the invite ([decision 0079](../../mobile/docs/decisions/0079-role-is-fixed-at-the-invite.md)). Also the one-time command that creates the first system admin (`first-admin.*`, `npm run admin:first`), never an address | Built (inviting since 2026-12-15; a member's own photo since 2026-12-19, decision 0089) |
| `src/devices/` | `POST /devices`, `POST /devices/unregister`: the phones that receive push messages | Built (sending planned) |
| `src/reports/` | `POST /reports`: a member reports an update, a comment or an account, and every system admin is notified; `GET /reports`, `GET /reports/open-count` and `POST /reports/:id/close`: the system admin's list of reports and closing one ([decision 0075](../../mobile/docs/decisions/0075-reports.md)) | Built (the app's Admin › Reports screen comes next) |
| `drizzle/` | The SQL change files, written by `npm run db:generate`. | Built: 23 changes |
| `test/` | Tests of the whole server and of the database's own rules, on a throwaway database made for each run (`test/support/`). | Built |

## Adding a feature

1. Read the rule in [spec.md](../../mobile/docs/spec.md) and the table in [database.md](../../mobile/docs/database.md). If a rule is missing, ask the owner first.
2. Add the tables to the right group file in `src/database/schema/`, run `npm run db:generate -- --name=<what changed>`, read the SQL file it writes, and run `npm run db:migrate`.
3. Make the feature folder: schemas, repository, service, policy, controller, module. Add the module to `app.module.ts`. Every address declares `@Can(...)` or `@Can.Anyone()`; only the health checks and public facts (reading wins) are `@Public()`. An address where members write text that other members read also carries `@RulesAgreed()` (decision 0076).
4. Write the tests in the same change ([testing.md](./testing.md)), including "someone else's row is not found".
5. Check the [security list](./security.md) and update the docs the feature touches.

## The addresses

All need a sign-in pass (`Authorization: Bearer ...`), except reading wins and the team (public facts, for the website and the app's public screens) and registering a phone (a visitor may get new-win messages, R10). Lists come in pages: `limit` (1 to 50, 20 by default) and `after` (the `next` value of the page before). "Own" means a trainer sees only their own; owners and the system admin see every trainer's (R3). Something a member may not see answers 404, as if it did not exist.

| Address | Who | What it does |
|---|---|---|
| `GET /horses` | Every member, own | The horses, by name, each with `bredIn`, `sex`, `foaledYear`, `breed`, `colour`, `sire` and `dam` (`null` when not set), `photoUrl` (a one-hour link, or `null`), their trainers (each `{ id, fullName, photoUrl }`) and `addedBy`, the account id of the trainer who added each one (so the app shows Edit only to them) |
| `GET /horses/:slug` | Every member, own | One horse; a removed horse answers 404 to everyone |
| `POST /horses` | Trainers who agreed to the current community rules | Adds a horse to the stable (R9); 409 if the name is taken. Besides `name`, it takes `bredIn`, `sex`, `foaledYear` and the details of [decision 0087](../../mobile/docs/decisions/0087-horse-details.md): `breed` (Thoroughbred, Arabian, Quarter Horse or Other), `colour` (1 to 40), `sire` and `dam` (1 to 80), all optional, trimmed and clearable with `null`; anything else answers 400. Before agreeing: 403 `community_rules_not_agreed` |
| `PATCH /horses/:id` | The trainer who added it, once they agreed to the current community rules (403 `community_rules_not_agreed` before) | Changes the horse: the app sends the whole horse (name, country bred, year foaled, sex, breed, colour, sire, dam) with the same checks as adding it, so a detail left out is cleared. A new name gives a new link, and old links answer 404. 409 if another horse already has that name, whatever the capitals (changing only the capitals of its own name is fine), and 409 for any new name, capitals included, when the horse has a win, hidden or not, public or in its Record (decision 0088): wins keep the name the stable published, and only the system admin corrects it. Its other details can still change. Answers the changed horse, as `GET /horses/:slug` does. Owners and the admin answer 403; another trainer's horse answers 404. Nobody is notified ([decision 0077](../../mobile/docs/decisions/0077-trainer-edits-and-removes-a-horse.md)) |
| `DELETE /horses/:id` | The trainer who added it (not a second trainer of the horse, not an owner, not the admin) | Hides the horse, not erasing it, and writes the admin record (`hide`, table `horses`) in the same step. A horse with upcoming races can be removed: its races and the notifications about the horse and its races are hidden with it, since every query that shows them also asks that the horse is not removed; its updates (with their likes, comments, views and reports) stay and name no horse (decision 0091), so none of them is changed and they all come back with the horse. Public wins stay shown, since wins are public facts; a trainer's own wins (decision 0088) are hidden with the horse and come back with it. Owners and the admin answer 403; another trainer's, a removed or an unknown horse answers 404. Nobody is notified ([decision 0077](../../mobile/docs/decisions/0077-trainer-edits-and-removes-a-horse.md)). Answers 204. Not blocked by the community rules |
| `GET /race-entries` | Every member, own; owners may tick trainers with `trainerId` (a trainer's account id, not a Team page id) | Races from today on, soonest first (R8) |
| `GET /race-entries/:id` | Every member, own | One race, with its trainer and horse, for the race's own page (from a race card or a notification); a removed race answers 404 |
| `POST /race-entries` | Trainers who agreed to the current community rules (403 `community_rules_not_agreed` before) | Enters one of their own horses (R7); 409 if that horse already has a race with the same name that day (capitals and spaces at the ends do not count) |
| `PATCH /race-entries/:id` | The trainer who entered it, once they agreed to the current community rules (403 `community_rules_not_agreed` before) | Changes the race: the app sends the whole race with the same checks as adding it, so a field left out (time, distance, class) is cleared. The horse must still be one of theirs; 409 if the change makes it the same as another of their races, and 409 "This race has passed" when its day is before today in the UAE (a race that has passed is history, so it cannot be changed or moved to a new day; removing it is still allowed). Answers the changed race, as `GET /race-entries/:id` does. Owners and the admin answer 403; another trainer's or a removed race answers 404. Nobody is notified: owners and the admin were told when the race was added |
| `DELETE /race-entries/:id` | The trainer who entered it | Hides it and writes the admin record |
| `GET /horses/:slug/wins` | Every member who sees the horse (a trainer: the horses they train; owners and the admin: all) | The horse's Record: the wins a trainer recorded, newest race first, 20 a page (`?limit=` up to 50, `?after=` the `next` of the page before, the last win's date and id). Answers `{ items, next }`; each item has `id`, `horseId`, `raceName`, `racecourse`, `country`, `raceDate`, `level`, `jockey`, `metres`, `winningTime`, `margin`, `odds`, `fieldSize`, `surface`, `prize`, `report` and `createdAt`, the optional ones `null` when not set. A horse the member cannot see, or a removed horse, answers 404. Never part of `GET /wins` (decision 0088) |
| `POST /horses/:id/wins` | The trainer who added the horse, once they agreed to the current community rules (403 `community_rules_not_agreed` before) | Adds a win to the Record: `raceName` (1 to 120), `racecourse` (1 to 80), `country` (`AE`, `FR`, `GB`, `IRE`, `USA` or `CHI`) and `raceDate` (not in the future) are needed; `level` (`G1`, `G2`, `G3`, `listed`, `maiden`, `conditions`, `handicap`), `jockey` (80), `metres` (800 to 7,200), `winningTime` (`1:36.20`), `margin` (40), `odds` (`5/1`), `fieldSize` (2 to 40), `surface` (`turf`, `dirt`, `all_weather`), `prize` (40) and `report` (2,000) are optional, trimmed, and `null` means not set. Answers 201 with the win. 400 for a bad value; 409 if the horse already has a win in the same race on the same day (capitals do not count) or already has 200 wins; 404 for a horse the member cannot see; 403 for an owner, the admin or a second trainer of the horse. Nobody is notified. Up to 20 a minute |
| `PATCH /horse-wins/:id` | The trainer who added the horse, once they agreed to the current community rules | Changes the whole win with the same fields and checks as adding it, so a detail left out is cleared. Answers 200 with the win. 409 if the change makes the same race twice; 404 for a win nobody can see or a removed one; 403 for anyone who is not that trainer |
| `DELETE /horse-wins/:id` | The trainer who added the horse | Hides the win and writes the admin record (`hide`, table `horse_wins`). Answers 204 |
| `POST /horses/:id/photo/upload` | The trainer who added the horse, once they agreed to the current community rules (403 `community_rules_not_agreed` before; an owner, the admin or a second trainer of the horse gets 403, a trainer who does not train it 404) | Step 1 of a horse's photo (decision 0089): body `{ contentType, bytes }` (JPEG, PNG or HEIC, up to 10 MB). Answers 201 `{ key, uploadUrl, headers, expiresInSeconds }`: the key is `horses/<horse id>/<random>.<ext>`, the link works 15 minutes for exactly that type and size |
| `PUT /horses/:id/photo` | The same trainer, same rules | Step 2: body `{ key }`. The key must be in this horse's folder; our server asks S3 for the file and keeps it only if it is there, with the right type and a size from 1 byte to 10 MB (else 400). Replaces any earlier photo (the old file stays in S3 until issue #376). Answers 200 with the horse, as `PATCH /horses/:id` does |
| `DELETE /horses/:id/photo` | The same trainer (not agreed-rules checked, like removing a horse) | Takes the photo away; answers 204, also when there was none. The file stays in S3 until issue #376 |
| `POST /updates/uploads` | Trainers who agreed to the current community rules (403 `community_rules_not_agreed` before) | Step 1 of posting: asks for a link to upload one photo or video, with `contentType` (JPEG, PNG, HEIC, MP4 or MOV) and `bytes` (photos up to 10 MB, videos up to 100 MB). Answers `{ key, uploadUrl, headers, expiresInSeconds }`: the phone sends the file to `uploadUrl` with exactly those headers within 15 minutes, and S3 refuses any other type or size. The file name is made here, under `updates/<trainer id>/` (decision 0085). Up to 60 a minute |
| `POST /updates` | Trainers who agreed to the current community rules | Step 2: makes the update from `media` (1 to 5 of `{ key, seconds? }`), an optional `horseId` (one of their own, not removed), `feeling` (one of 8) and `description` (trimmed, up to 2,200 characters). Each file must be under their own folder, used once, and really in S3 with the right type and size (checked with the storage itself, not the app); else 400. Answers 201 with the update as in the feed. Up to 20 a minute |
| `PATCH /updates/:id` | The trainer who posted it, never the system admin; agreed to the current community rules (403 `community_rules_not_agreed` before) | Changes their own update with the whole record, `{ horseId, feeling, description, media }`, where `horseId`, `feeling` and `description` are `null` to clear them and `media` is the final list of 1 to 5 files in order: `{ id }` keeps a file of this update, `{ key }` adds a new one checked exactly like posting (own folder, used once, really in S3). A file left out is removed from the update, but its object stays in S3 for a later clean-up (issue #376). Files are numbered 1 to n again in the given order, in one step. `editedAt` is set to the time only when something really changed; saving the same thing answers 200 and leaves it as it was. Answers 200 with the update as in `GET /updates/:id`. Someone else's, a removed or an unseen update answers 404; owners and the admin 403; a file that is not this update's, listed twice, or already used, or a horse that is not theirs answers 400. Up to 20 a minute |
| `GET /updates` | Every member, own; `trainerId` (a trainer's account id, not a Team page id) shows one trainer's updates, for their profile. A trainer asking for another trainer's id, or an unknown id, gets an empty page | The feed, newest first, with likes, comments and ready videos. `commentCount` counts comments and replies that are not removed, and none under a removed comment (decision 0086). `likedByMe` and `seenByMe` say whether the caller liked it and has watched it (`POST /updates/:id/views`); a trainer's watch is never stored (R5), so `seenByMe` is always `false` for a trainer. Each file in `media` (photos and videos, with `kind`) comes with a link (`url`) and, for a video, a still (`posterUrl`), never its stored file name; real uploads get 1-hour S3 links, the development test clips keep their own links. `trainer` is `{ id, fullName, photoUrl }` (decision 0089), and `horse` is `null` when the update has none; `description` and `feeling` come too. `editedAt` is the time its trainer last changed it, or `null` if never, so the app shows "Edited" (on every update, in the feed, in one update and in a trainer's list). The old `videos` list is gone: the app reads `media` |
| `GET /updates/unseen-count` | Owners, the system admin (a trainer gets 403, R3) | `{ count }`: the updates posted since the member last opened Updates, or all of them if they never have, not counting removed ones (those of a removed horse count, decision 0091). Stops at 100, which the app shows as "99+" (issue #296) |
| `POST /updates/seen` | Owners, the system admin (a trainer gets 403) | The app calls it when the member opens Updates: saves the time (`profiles.updates_seen_at`), so the number starts again from 0. Answers 204 |
| `GET /updates/:id` | Every member, own | One update, the same as in the feed (videos, `likedByMe`, `seenByMe`) |
| `DELETE /updates/:id` | The trainer who posted it, the system admin | Hides it and writes the admin record |
| `PUT /updates/:id/like`, `DELETE /updates/:id/like` | Every member | Like and unlike; doing it twice changes nothing (R6) |
| `GET /updates/:id/likes` | Every member, own | "Liked by": each person who liked it, newest first, as `{ id, fullName, photoUrl, role, likedAt }` (never the email). Paged like other lists; `after` is the `next` value, the last person's like time and account id (R6) |
| `POST /updates/:id/views` | Every member | Counts a watch; only owners and the admin are counted (R5) |
| `GET /updates/:id/views` | The trainer who posted it | "Seen by" (R5): each person as `{ id, fullName, photoUrl, lastSeenAt }` |
| `GET /updates/:id/comments` | Every member, own | Top-level comments only, oldest first, 20 a page. Each has `author: { id, fullName, role, photoUrl }` (a replies list and a new comment too; `role` lets the app hide "Report comment" on the system admin's comment, which cannot be reported, decision 0075; never an email) and `editedAt`: when its author last changed the words, or `null`, so the app shows "Edited" to everyone, and `replyCount`: its replies that are not removed (decision 0086) |
| `GET /updates/:id/comments/:commentId/replies` | Every member, own | The replies of one top-level comment, oldest first, paged like comments (`?limit=` up to 50, `?after=` the `next` of the page before). Each is a comment (same fields, `replyCount` always 0). A removed comment, a reply (it has none), another update's comment or an update the caller cannot see answers 404 |
| `POST /updates/:id/comments` | Every member who agreed to the current community rules | Adds a comment, trimmed, 1 to 500 characters (R6). With `parentId` it adds a reply to that top-level comment of the same update (decision 0086): a reply to a reply answers 400, a comment that is removed, unknown or of another update 404. A reply tells the writer of the comment and the trainer who posted (see Notifications). Before agreeing: 403 `community_rules_not_agreed` (see below) |
| `PATCH /updates/:id/comments/:commentId` | The author only, never the system admin (issue #287) | Changes the words with the same checks as adding (`{ body }`) and answers the comment. `editedAt` is set only when the words really change. Someone else's comment answers 403; a removed comment, or one on an update the caller cannot see, 404. Nobody is notified. Before agreeing to the current community rules: 403 `community_rules_not_agreed` |
| `DELETE /updates/:id/comments/:commentId` | The author, the system admin | Hides it and writes the admin record. Its replies go out of every read with it (no extra row in the admin record), and come back when the admin restores it. A reply is removed the same way, by its writer or the admin |
| `POST /updates/:id/restore`, `POST /updates/:id/comments/:commentId/restore`, `POST /race-entries/:id/restore`, `POST /horses/:id/restore`, `POST /wins/:id/restore`, `POST /horse-wins/:id/restore` | The system admin | Brings back a hidden item and writes the admin record; a trainer's win answers 409 if the same race was added again since or the horse already has 200 wins; a race answers 409 if the same race was added again since, and a horse answers 409 if its name, whatever the capitals, or its link was added again since. A horse comes back with its races and updates; a horse that is not removed, or not there, answers 404 |
| `GET /wins` | Everyone, no sign-in | The wins, newest race first, in English and Arabic, with the horse and trainers |
| `GET /wins/:slug` | Everyone, no sign-in | One win |
| `POST /wins` | The system admin | Adds a win (R15, R16): every word in both languages, distance and time exactly as the race records give them, never in the future; tells every member (R10) |
| `DELETE /wins/:id` | The system admin | Hides it and writes the admin record |
| `GET /race-days` | Every member | The race calendar from today on, soonest first, each day with its races in order |
| `POST /race-days` | The system admin | Adds a race day with its races; 409 if that racecourse already has a meeting that day; tells every member (R10) |
| `DELETE /race-days/:id` | The system admin | Removes it and writes the admin record |
| `GET /notifications` | Every member, own only | Their notifications, newest first; ones about a hidden update, win, race or horse drop out, and so do ones about a race of a removed horse (a win or an update of a removed horse stays) |
| `GET /notifications/unread-count` | Every member, own only | The number for the badge, counting only what the list shows |
| `POST /notifications/:id/read`, `POST /notifications/read-all` | Every member, own only | Marks one or all as read |
| `POST /reports` | Owners and trainers (the system admin gets 403, and cannot be reported) | Reports an update, a comment or an account: `{ kind: "update" \| "comment" \| "member", id, reason: "spam" \| "abuse" \| "false" \| "other", details? }`, answers 201 with `{ id }` only. The explanation is trimmed, at most 500 letters, and required for `other`. Owners report a trainer's update, someone else's comment or account; a trainer reports someone else's comment on their own update, or someone else's account. Something the member cannot see (another trainer's update, its comments, another trainer's account), the system admin's comment or account, a removed one or a missing one answers 404; their own update, comment or account 403; the same thing again while their report is open 409 "Already reported". Every system admin gets a `newReport` notification; nobody else is told ([decision 0075](../../mobile/docs/decisions/0075-reports.md)) |
| `GET /reports` | The system admin (anyone else 403) | The reports, open ones first (newest first), then closed ones (most recently closed first), 20 a page (`?limit=` up to 50, `?after=` the `next` of the page before). Each item: `{ id, kind, reason, details, createdAt, state: "open" \| "closed", reporter: { id, fullName }, target, closed }`. `target` for an update: `{ id, trainer: { id, fullName }, horse: { id, name }, hidden }` (an update has no words of its own); for a comment: `{ id, updateId, author: { id, fullName }, body, hidden }`; for an account: `{ id, fullName, role, status }`. `closed` is `null` while open, then `{ action, by: { id, fullName }, at }`. A report whose update or comment was deleted for good is gone with it. Only the admin ever sees who reported ([decision 0075](../../mobile/docs/decisions/0075-reports.md)) |
| `GET /reports/open-count` | The system admin (anyone else 403) | `{ count }` of open reports, counted up to 100 (the app shows "99+") |
| `POST /reports/:id/close` | The system admin (anyone else 403) | Closes a report: `{ action: "remove_content" \| "remove_access" \| "no_action" }`, answers 200 with `{ closed: [ids] }`. Remove content hides the update or comment, as the admin's own Remove does (400 for a report about an account); Remove access removes the access of the account reported, or of the update's trainer or the comment's writer, as `DELETE /members/:id` does (never a system admin, 403); No action changes nothing. Every other open report about the same thing closes with it, with the same action. All of it, and one admin record line per closed report, is saved in one step. Already closed: 409. Nobody is told, neither the reporter nor the member reported |
| `GET /trainers` | Everyone, no sign-in | The team in its order: name, country, known for. Never whether a trainer has an account |
| `GET /trainers/:slug` | Everyone, no sign-in | One trainer |
| `GET /me` | Every member | Their own account: name, email, role and status, `photoUrl` (a one-hour link to their photo, or `null`) and `rulesToAccept`: `true` until they agree to the current community rules (never agreed, or agreed to an older version), so the app asks first. Never a place on the public Team page (decision 0063) |
| `POST /me/photo/upload` | Every member who agreed to the current community rules (403 `community_rules_not_agreed` before) | Step 1 of the member's own photo (decision 0089): body `{ contentType, bytes }` (JPEG, PNG or HEIC, up to 10 MB). Answers 201 `{ key, uploadUrl, headers, expiresInSeconds }` with a key under `profiles/<own account id>/`. There is no id in the address, so nobody can change another member's photo |
| `PUT /me/photo` | Every member, same rules | Step 2: body `{ key }`, which must be in their own folder and really in S3 with the right type and size (else 400). Replaces any earlier photo. Answers 200 with the same answer as `GET /me` |
| `DELETE /me/photo` | Every member | Takes their photo away; answers 204 |
| `POST /me/community-rules` | Every member | Agrees to the community rules: `{ version }`, which must be the current version (`COMMUNITY_RULES_VERSION` in `src/profiles/community-rules.ts`, today 1); any other version answers 409, a body that is not a whole number from 1 answers 400. Saves the database's time and the version, and answers 200 with the same account as `GET /me`. Agreeing again keeps the first time. Posting limit (decision 0076) |

**Community rules before posting (decision 0076).** Every address where a member writes text that other members read carries `@RulesAgreed()` (`src/profiles/rules-agreed.guard.ts`). Until the member agrees to the current rules, it answers 403 with this body, for every role, the system admin too:

```json
{ "statusCode": 403, "error": "Forbidden", "message": "Agree to the community rules first", "errorCode": "community_rules_not_agreed" }
```

The app can recognise `errorCode` (it does not yet: today it shows its usual refusal words). Today it is on adding and editing comments (`POST /updates/:id/comments`, `PATCH /updates/:id/comments/:commentId`), races (`POST /race-entries`, `PATCH /race-entries/:id`), horses (`POST /horses`, `PATCH /horses/:id`) and a horse's wins (`POST /horses/:id/wins`, `PATCH /horse-wins/:id`); posting a new update (`POST /updates/uploads` and `POST /updates`) and editing one (`PATCH /updates/:id`) get it too. So do the photo addresses that carry a file (`POST /horses/:id/photo/upload`, `PUT /horses/:id/photo`, `POST /me/photo/upload`, `PUT /me/photo`, decision 0089); taking a photo away does not. Never on removing (`DELETE`), the admin's restore, likes, seen, views, reports, reading or the agreement itself. The check comes after sign-in (401 first) and before the body is read.
| `GET /trainer-accounts` | Owners, the system admin (a trainer gets 403, R3) | The trainers who have an account and are not removed (invited ones included), A to Z whatever the capitals, with only their id, full name and `photoUrl`, for the members' Trainers row and tab. Never an email, role or status |
| `GET /members`, `GET /members/:id` | The system admin | Every account, A to Z, with role, status and `photoUrl` (R14) |
| `POST /members` | The system admin | Invites an owner or a trainer with only a full name, an email and a role (R2, R14, decision 0063). Cognito makes the account quietly, our database saves it as "invited" with the admin record, then Cognito emails the invite; any failure undoes both (decision 0060). Email already taken: 409. Cognito not reachable: 503 |
| `PATCH /members/:id/name` | The system admin | Corrects a full name, never to initials (R13); the admin record says which account, never the old or new name (decision 0066) |
| `DELETE /members/:id` | The system admin | Removes access at once and forgets the person's phones; the account stays for the admin record |
| `GET /audit-log` | The system admin | The admin record, newest first, with who did what. Each entry names the account it is about by its current full name and email (read live, so a correction shows everywhere), or `target: null` when it is about something else. Only the role, report and race day facts of `details` are sent, so the names and emails in older entries never leave the server (decision 0066). Optional filters for the app's Filter sheet: `show` (`invites`, `name_corrections`, `access_removed`, `reports_closed`, `hidden_or_restored`, `race_days_removed`), `reported` (`update`, `comment`, `member`; only with `reports_closed`), `year`, `month` and `timeZone` (the phone's, so the day matches what the phone shows). The answer also holds `count`, how many entries match in all, for "Show N entries" |
| `POST /devices` | Anyone; linked to the member when signed in | Registers the phone for push messages, in its language. A member signing in on it takes it over; a visitor never unlinks a member's phone |
| `POST /devices/unregister` | The member the phone belongs to; for a visitor's phone, anyone with its push code | Forgets the phone when push messages are turned off. The app calls it before signing out |

The admin never changes their own account or another admin's, so nobody can lock the system admin out (403). A new system admin is never made through the API.

Who gets a notification (R10): a like or comment tells the trainer who posted, never the person who did it; a reply (`newReply`, pointing at the update) tells the writer of the comment it answers and the trainer who posted, one notice if they are the same person, never the person replying, never an account that was removed, and nobody when the comment answered is removed (decision 0086); a new win or race day tells every member except the admin who added it; a trainer's new horse or race tells the owners and the system admin (since 2026-12-16, issue #263), never trainers, since a trainer sees only their own (R3); a new report tells every system admin and nobody else (decision 0075). Today they are only saved; sending them as push messages (SNS) and showing them live (AppSync Events) come with AWS.

Planned: posting an update and profile photos (with S3), editing a win, push and live notifications, and the shared rate limit store if several servers run.

## Settings

The server reads its settings from environment variables (the Twelve-Factor rule: settings outside the code). On this computer they come from `backend/.env`; on AWS from SSM Parameter Store. Every setting is listed and checked in `src/config/env.ts`, and `backend/.env.example` shows the safe practice values.

| Setting | What it is |
|---|---|
| `NODE_ENV` | `development`, `test` or `production`. Required, with no default: a deployed server without it does not start, so `/docs` never shows by mistake |
| `PORT` | The port the server listens on (3000) |
| `DATABASE_URL` | Where the database is, with its user and password |
| `MEDIA_BUCKET` | The private S3 bucket for update photos and videos. Optional: without it posting answers 503 "Photos and videos are not available yet" and the rest works. Public value (a name, not a key); access comes from the role |
| `CORS_ORIGINS` | Websites allowed to call from a browser, comma-separated, https only. Empty means none; the phone app needs none |
| `TRUSTED_PROXIES` | How many servers sit in front of this one (API Gateway alone is 1; with a load balancer too, 2). Default 0: no forwarded address is believed. Set it right on AWS, or every visitor shares one rate-limit bucket (too low) or can fake an address to dodge the limit (too high). Allowed 0 to 5 |
| `DATABASE_POOL_MAX` | Most database connections this server opens at once (10). A busy moment waits in line instead of flooding the database; keep it below the database's own limit divided by the number of servers |
| `DATABASE_STATEMENT_TIMEOUT_MS` | The longest one database query may run before the database cancels it (5000). A request that hits it answers a plain 500 |
| `DATABASE_CONNECT_TIMEOUT_MS` | The longest a request waits for a free database connection (3000), so a jam answers an error at once instead of hanging |
| `COGNITO_USER_POOL_ID` | Our Cognito account list (its id starts with the AWS region), to check sign-in passes. Public value |
| `COGNITO_CLIENT_ID` | Our app's id in that list; a pass made for another app is refused. Public value |
| `AWS_PROFILE` | On this computer only: `alr-dev-api`, which borrows the role allowed to invite members ([aws-setup.md](../../mobile/docs/aws-setup.md), IAM). Read by AWS's library, not by `env.ts`. Not set on AWS, where the server gets its own role. Never an access key |
