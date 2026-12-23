# 0088 — Trainer wins: a trainer's own record of a horse's wins

**State:** Accepted (owner's choice, 2026-12-19). Server and app built 2026-12-19.   **Date:** 2026-12-19

**Update 2026-12-23:** The provider chosen is OpenAI ([0105](./0105-ai-translation-on-the-server.md)), not Amazon Translate. Trainer-written text is still not translated (issue #576).

**In plain words:** on a horse's page, the "Record" list shows the wins of that horse. A trainer adds, edits and removes the wins of the horses they added. Owners and the system admin read them. This record is kept apart from the public Wins page: what a trainer types here never shows on the website or on the app's public screens, because public content comes from the system admin's own screens.

Arabic text of trainer content is postponed to the end before deploy (see the AI translation plan).

## What we decided

- **A new table, `horse_wins`, in the `app` schema.** The existing `wins` table stays exactly as it is: the system admin's public facts, in English and Arabic, with their public addresses (`/wins`). A trainer's win is a different thing (one trainer's own note of a result, in one language), so it lives in its own table and can never reach a public answer.
- **The fields are the ones the app's "Add a win" form shows, and nothing else.**

| Field (JSON name) | On the form | Needed | Rule |
|---|---|---|---|
| `raceName` | Race name | yes | 1 to 120 characters, trimmed |
| `racecourse` | Racecourse | yes | 1 to 80 characters, trimmed |
| `country` | Country | yes | one of `AE`, `FR`, `GB`, `IRE`, `USA`, `CHI`: the same list as a horse's "bred in" |
| `raceDate` | Date | yes | a date from 1900 to today in the UAE, never in the future |
| `level` | Level | no | one of `G1`, `G2`, `G3`, `listed`, `maiden`, `conditions`, `handicap`: the levels of a race on the calendar |
| `jockey` | Jockey | no | 1 to 80 characters |
| `metres` | Distance | no | a whole number from 800 to 7,200, like a race entry |
| `winningTime` | Time | no | written as racing writes it: `1:36.20`, `1:26.2` or `55.08`, like the public wins |
| `margin` | Margin | no | 1 to 40 characters, for example "2 lengths", "Neck" |
| `odds` | Odds | no | fractional, like `5/1` or `11/4` |
| `fieldSize` | Field | no | a whole number from 2 to 40 (the runners) |
| `surface` | Surface | no | `turf`, `dirt` or `all_weather`, like the public wins |
| `prize` | Prize | no | 1 to 40 characters, written as the race gave it, for example "AED 100,000" |
| `report` | Report | no | 1 to 2,000 characters |

- **Optional means "may be left out or sent as `null`".** The app sends the whole win each time (as for a horse or a race), so a field left out is cleared. Text is trimmed; text that is only spaces is refused (400).
- **Who may do what.** Only the trainer who added the horse adds, edits or removes its wins (the same person who edits the horse, issue #285). A second trainer of the horse, owners and the system admin only read (403 if they try to write). A trainer reads only the horses they train; for any other horse the answer is 404, as if it did not exist (R3). A removed horse shows no wins to anyone, and they come back with the horse (decision 0077).
- **Removing hides, it does not erase.** Like every other removal, the win is hidden, the admin record gets a line (`hide`, table `horse_wins`) in the same step, and only the system admin brings it back (`restore`).
- **Nobody is notified.** Nothing in the rules asks for a notification when a trainer records a win, so none is written.
- **The community rules come first.** Adding and editing carry the same "agree to the community rules" check as other posts (decision 0076), and the same limit of 20 posts a minute. Removing and reading do not.
- **A horse with a win keeps its name.** The rule of decision 0077 now looks at both tables: a horse with a public win or with any win in its Record, removed ones included, cannot change its name (409). Removed wins count because the admin can bring them back.

## Addresses

| Address | Who | What it does |
|---|---|---|
| `GET /horses/:slug/wins` | Every member who sees the horse | The Record list, newest race first, paged (`limit` 1 to 50, `after`) |
| `POST /horses/:id/wins` | The trainer who added the horse | Adds a win, answers 201 with it |
| `PATCH /horse-wins/:id` | The same trainer | Changes the whole win, answers 200 with it |
| `DELETE /horse-wins/:id` | The same trainer | Hides it, answers 204 |
| `POST /horse-wins/:id/restore` | The system admin | Brings it back, answers 204 |

**One difference from the first plan:** the owner's note said `PATCH /wins/:id` and `DELETE /wins/:id`. Those addresses already exist for the system admin's public wins (`DELETE /wins/:id` hides a public win). Giving two different things the same address would make a mistake easy to make and hard to see, so a trainer's win has its own address, `/horse-wins/:id`. The public `/wins` answers are untouched.

## Limits, held by the database too

- Every length, list and format above is a check on the table (`horse_wins_*`), each with a test that gives the database a bad value.
- **At most 200 wins for a horse**, not counting removed ones. A table check cannot count rows, so a small trigger does it (`horse_wins_at_most_200`, migration `20261219102729_horse_wins_at_most_200`); it locks the horse's row first, so two wins added at the same moment are counted one after the other. The server answers 409. Bringing a removed win back past the limit is refused the same way.
- **A horse wins a race once:** one win per horse, race date and race name, whatever the capitals, removed wins aside (`horse_wins_same_race_key`). This protects against a double tap or a retry after a lost answer; the answer is 409. It was not asked for, but without it the same win can be saved twice by accident. While the new one stays, the removed one cannot be brought back (409).
- "Not in the future" is checked by the server only, because a database rule on today's date would refuse old rows when a backup is restored.

## Pros

- Trainers keep their own results without touching public content, so nothing wrong can reach the website by mistake.
- No change to the public Wins page, its addresses or its tests.
- The same patterns as races and horses (own, whole-record edit, hide and restore, 409 on a double), so the app can reuse its habits.

## Cons and risks

- Two places hold wins (`wins` for the public, `horse_wins` for the Record). If the owner later wants the system admin to publish a trainer's win, that is a separate, deliberate step (copy it into `wins` with both languages), not an automatic one.
- The level and country lists are fixed by checks: adding one later is one small migration and one word in the server's list.
- The canvas has no screen for choosing a level yet; the app needs one built from the seven values above.
- A win is in one language only (what the trainer typed). The app shows it as typed in both languages until the Arabic step below is done.

## Arabic of trainer content: postponed

The owner decided (2026-12-19) to postpone the Arabic version of trainer-written text, an AI translation made once when a win is saved, to the very end, just before deploy, so that the main logic of the app comes first. Nothing for it is built: no `_ar` columns, no translator, no `xAr` fields. When it is done, the plan is an abstract "translator" door like the file storage one, with the real adapter calling Amazon Translate (the owner grants the permission in the AWS console), and the Arabic stored next to each text field. See the AI translation plan.

## Other options we turned down, and why

- **Reuse the `wins` table with a "source" marker:** that table is public, bilingual and needs a link name, a country list in lower case and both languages on every word. A marker would put every public query one forgotten `where` away from showing a trainer's note. A separate table cannot leak by mistake.
- **Same addresses as the public wins (`/wins/:id`):** see "One difference" above.
- **Notify owners and the admin of a new win, like a horse or a race:** not asked for; easy to add later, and a notification kind would need its own migration.

## Reconsider when

- The owner wants the admin to publish a trainer's win on the public page, or to see all wins in one admin list.
- Owners want to filter or total wins (by level, surface or year), which would need an index and a clean-up of the free text.
