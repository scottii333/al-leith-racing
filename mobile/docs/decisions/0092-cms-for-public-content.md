# 0092 — CMS for public content: the system admin edits the wins, the team and the stable's horses

**State:** Accepted (owner's choices, 2026-12-20). Built 2026-12-20 in small slices (S0 docs, then server, then app). Point 4 (the admin types the Arabic) is replaced for trainers and wins by [0105](./0105-ai-translation-on-the-server.md). Builds the `content` part of [decision 0063](./0063-public-content-and-app-accounts-apart.md).   **Date:** 2026-12-20

**Update 2026-12-23:** Since 2026-12-21 the admin types English only for trainers and wins, and our server writes the Arabic with OpenAI ([0105](./0105-ai-translation-on-the-server.md)); Arabic keys are refused. The public horses (name and country) and stable numbers have no Arabic boxes.

**In plain words:** today the public screens (Home, Team, Wins) show facts that are written inside the app's code, and changing a win or a trainer means a new app release. We add a small content system (a "CMS") to the system admin's area: the admin adds, edits, hides and orders the **wins**, the **trainers on the Team page**, the **stable's horses** and the **stable numbers**, and every phone shows the change within a minute, with no new release. The exact addresses and answers are written in [backend/docs/content-api.md](../../../backend/docs/content-api.md), the rules in [spec.md](../spec.md) (R32 to R35) and the screens in [admin.md](../admin.md#content-the-public-wins-team-and-horses).

## What we decided

1. **Where the facts live.** In our database, schema `content` (decision 0063): trainers, horses, wins, the link from a trainer to their horses, the link from a win to its trainers, and one row of stable numbers. Public horses are their own table, so a trainer removing or renaming their horse in the members' area can never change a public win (this fixes a gap: `wins.horse_id` pointed at the trainers' horses).
2. **How the app reads them.** One public address, `GET /content`, answers everything shown in one go (about 14 trainers and 22 wins, well under 60 KB). No sign-in needed, so a visitor sees the same as a member. The app asks again when it opens and every 5 minutes at most, and after the admin saves.
3. **How the admin writes them.** Only the system admin, only under `/admin/content/...`. A save sends the whole item and the version it was based on; if someone else changed it meanwhile the server refuses with 409 and the admin reloads. Every change goes in the admin record (field names only, never the text).
4. **Both languages are typed by the admin.** Every public word has an English and an Arabic column side by side, both required unless the pair is optional (then both or neither). Names of people and horses are proper nouns and not translated, except the written Arabic form of a trainer's name.
5. **Hide, never delete.** A hidden item leaves every public answer at once and can be brought back. Real deletion is only database maintenance, never in the app.

## The five owner choices (2026-12-20)

| # | Question | Choice | What it means |
|---|---|---|---|
| 1 | How do public photos reach the phone? | **Signed links that last 1 hour** | Same rule as every file in the app (files only through short-lived links from our server). The links change every hour; the app already saves a picture under its link without the signature, so nothing downloads twice. A permanent public CDN path was turned down for now. |
| 2 | Draft first, or live at once? | **Live at once, with hide** | One or two admins, a small list, every change is in the admin record and reversible. A typo is public until fixed (seconds). No "draft" state. A new win tells every member (as today; since 2026-12-26 only a win of a recent race, see R40); editing one does not. |
| 3 | What if the phone is offline on first start? | **A bundled snapshot** | The app keeps a text-only copy of the content (made by `npm run content:snapshot` before each release) and its present photos, used while nothing newer has arrived. Home never starts empty and the store reviewers can open the app offline. It costs about 5 MB of photos in the app and a copy that may be a few weeks old on a first offline start. |
| 4 | Who writes the Arabic? | **The admin types it** | No machine translation for public content (the AI translation plan stays for trainers' own posts only). |
| 5 | Does a win need a second photo? | **Yes, a second "report" photo** | Checked in the data on 2026-12-20: 3 of the 22 wins (Spareo, Karama, Majd) have a `newsPhoto` with its own description, shown on the race report and the sign-in screen. So a win has an optional second photo, with its own description in both languages. |

## Why this way

- **A CMS is cheaper than releases.** Wins arrive weekly; a release takes days (store review).
- **Safe by construction.** Public answers are built from explicit columns, never `select *`; hidden rows never leave; content has no link to accounts (no emails or ids of people); every write is admin-only, rate limited, validated twice (server and database) and audited.
- **One source of truth.** About 60 app files import the static data today (Search, Notifications, Sign-in photos, share, the members' horse record). All of them move to the same loaded answer, so two sources never exist.

## Pros (what we gain)

- The owner changes a win, a trainer or a number from the phone, with no release.
- Facts are checked on the server (both languages, limits, no future dates), not trusted from the app.
- The public screens work offline and start fast (snapshot).

## Cons and risks (what it costs)

- More to build and test: about 7 server slices and 10 app slices, plus screens on the canvas first.
- A typo is public until the admin fixes it (no draft step).
- The snapshot and its photos stay in the app and need refreshing before each release.
- Photo links expire after an hour, so the app must ask again for old answers (it does: an answer older than 45 minutes is never reused with an unchanged-check).

## Other options we turned down, and why

- **Draft, then publish:** safer for typos, but needs a rule for when "new win" messages go out and a second screen state; one column (`published_at`) can add it later.
- **Public CDN path for photos:** permanent cacheable links, but breaks "files only through short-lived links" and needs infra changes the owner makes by hand.
- **No snapshot (empty screen with "Try again"):** bad first impression and a store-review risk.
- **Saving the last answer on the phone's disk:** needs a new storage package (owner approval) and does not help a first start; can be added if people ask.
- **Translation tables (one row per language):** the set is fixed at two, `wins` already has side-by-side columns, and queries stay simple.
- **A separate CMS product (Strapi, Contentful and the like):** another system to run, secure and pay for, and a second login; our own few tables and screens are smaller and follow the admin record, roles and rules we already have.

## Reconsider when

A third language is wanted, there is more than a few hundred wins (then page `GET /content` and the admin lists), several people edit at once (add drafts), or the website (`client/`) should read the same content (add the website's origin to CORS and read `GET /content`).
