# 0077 — A trainer edits or removes their own horse

**State:** Accepted (recommended choices, 2026-12-16; the owner said to go ahead and may change any of them before the matching pull request merges). Step 1 built 2026-12-16: our server's edit (`PATCH /horses/<id>`) and who added each horse in the horse answers. Step 2 built 2026-12-18: our server's remove (`DELETE /horses/<id>`) and the system admin's restore (`POST /horses/<id>/restore`), with the database change that makes both possible. Steps 3 and 4 built 2026-12-19: the app's Remove horse and Edit horse, from a "…" on the horse's page for the trainer who added it (issue #285).   **Date:** 2026-12-16   **Update 2026-12-20:** public wins now point at the public horses in `content` (decision 0063), so only a win in the trainer's own Record (decision 0088) keeps a horse's name, and a removed or renamed horse of a trainer never changes a public win.   **Update 2026-12-18:** "another horse with the same name" will mean another horse of the same trainer ([decision 0081](./0081-each-trainers-horses-are-their-own.md), not built).

**Update 2026-12-23:** A removed horse's updates are no longer hidden ([0091](./0091-updates-stay-when-a-horse-is-removed.md)), including where the server steps below say so.

**In plain words:** the trainer who added a horse can fix it (for example a typo in its name) or remove it. Nobody else can: not another trainer, not an owner, not the system admin. A removed horse is hidden, not erased, so the system admin can bring it back. The plan and preview are on the design canvas ([Edit or remove a horse](https://claude.ai/artifact/T9q72H8x9QbG1yrc373ubE#page-edithorse)).

## What we decided

1. **A horse with upcoming races can be removed.** Its races are hidden with it.
2. **Its updates are hidden with the horse,** and come back with it when the system admin brings the horse back (replaced on 2026-12-19 by [decision 0091](./0091-updates-stay-when-a-horse-is-removed.md): the updates stay).
3. **The name can be changed, except for a horse with wins,** mainly to fix a typo. The horse's link is made from its name, so a new name gives a new link, and old links answer "not found". Wins are public facts: they keep the horse's name as the stable published it, so a horse with at least one win keeps its name, and only the system admin corrects it. Changing only the capitals counts as a new name, since the public name would change too. A hidden win counts, since the system admin can bring it back. The other details of a horse with wins can still be changed.
4. **The same name can be added again after a removal,** as with races. While the new horse stays, the system admin cannot bring back the old one.
5. **No notification** for an edit or a removal, as with races. Owners and the admin were told when the horse was added.
6. **Only the trainer who added the horse** (`added_by`) edits or removes it, even when a horse has more than one trainer. Owners and the admin get "not allowed" (403); another trainer gets "not found" (404), because a trainer cannot see other trainers' horses.
7. **An edit replaces the whole horse,** as the race edit does: the app sends name, country bred, year foaled and sex each time, so a detail left empty is cleared.

How our server does it (step 1, editing):

- `PATCH /horses/<id>` takes the same checks as adding a horse. Fields it does not know are dropped, so nobody can hand a horse to another trainer or change its picture through it.
- The change itself is limited to that horse id **and** the trainer who added it, so it can never touch another horse even if a permission check were skipped.
- Another horse with the same name, whatever the capitals, answers 409. Changing only the capitals of the horse's own name is allowed, unless the horse has wins.
- A new name for a horse with wins answers 409 ("This horse has wins, so only the system admin can change its name"). The check and the change happen in one step that holds the horse, so a win added at the same moment cannot slip past.
- Every horse answer now carries `addedBy`, the account id of the trainer who added it, so the app shows the "…" menu only to that trainer. It is an account id, like a race's trainer id, and says nothing else about the person.

How our server does it (step 2, removing and bringing back):

- **Hidden, never erased.** A new column `deleted_at` on horses (the same way races, updates and wins are hidden) says when a horse was removed. `DELETE /horses/<id>` fills it and writes a line in the admin record (action `hide`, table `horses`) in the same step. It answers nothing (204).
- **Who:** only the trainer who added the horse. The server first looks for the horse the way the caller may see it, so another trainer, or anyone asking for a horse that is not there or already removed, gets "not found" (404) before any permission is checked. Then an owner, the admin or a second trainer of the horse get "not allowed" (403). The change itself is limited to the horse's id and the trainer who added it, so it cannot touch another horse even if a permission check were skipped. Removing is not blocked by the community rules, like removing a race.
- **Races, updates and notifications are not changed.** Every query that shows them also asks that their horse is not removed, so they leave every list, count and page together with the horse (races, the feed, one update, likes, "Seen by", comments, the number of unseen updates, reports of an update or comment, notifications and the unread number) and every one of them comes back with the horse. Nobody is notified of the removal.
- **No race can be added to, or moved to, a removed horse** (answer 404, as for any horse that is not the trainer's). The check holds the horse's row for a moment, so a removal happening at the same moment finishes first and a race cannot slip in beside it.
- **Wins stay.** A win is a public fact, so the public Wins list and a win's own page still show the horse's name; only the horse's own page is gone. A horse with wins can be removed like any other.
- **The same name again.** The name rule (`horses_name_lower_key`) and the link rule (`horses_slug_key`) now count only horses that are not removed, so a trainer, or another trainer, can add the same name after a removal. Adding a horse needed no other change.
- **Restore.** `POST /horses/<id>/restore` is only for the system admin, brings the horse back with its races and updates, and writes a line in the admin record (action `restore`). If the same name, whatever the capitals, or the same link was added again meanwhile, the database refuses and our server answers 409 ("A horse with this name is already in the stable"); nothing is changed or written. A horse that is not removed, or not there, answers 404.
- **The migration** `20261218104040_horses_can_be_removed` adds the column and replaces the two rules; it was written by Drizzle Kit and read before it was kept. It is not applied to any database by the pull request: the owner's development database takes it with the usual `npm run db:migrate`.

## Pros

- A typo in a horse's name can be fixed without the system admin.
- One rule for who changes a horse, the same for edit and remove, and the same shape as the race edit (decision 0074).
- A removal can be undone by the system admin, since nothing is erased.

## Cons and risks

- Old links to a renamed horse stop working.
- A renamed horse loses its wins on its page in the app until the app's wins point at horses by id (issue #221).
- A trainer cannot fix a typo in the name of a horse with wins. The system admin's tool for correcting a horse's name is not built yet.
- A second trainer of a horse cannot fix it; only the trainer who added it can.
- A horse removed by mistake needs the system admin to bring it back, and the app has no screen for that yet (issue #338).
- A removed horse's name can be taken by another horse at once, after which the old horse cannot come back until the new one is removed.
- A win added by the admin for a removed horse is not refused: it shows on the public Wins list while the horse's own page stays hidden.

## Other options we turned down, and why

- **Names cannot change:** safer for links and wins, but a typo would stay forever or need the system admin. Kept only for horses with wins.
- **Any name can change, wins included:** our server's wins point at the app's horses (decision 0063), so a rename would also change the public wins list (`GET /wins`), which holds sourced public facts.
- **Any trainer of the horse may edit it:** fairer for shared horses, but two trainers could undo each other's changes, and a shared horse is rare today.
- **Removing a horse with upcoming races is refused:** the trainer would first have to remove each race, one by one.
- **Owners or the admin may edit:** the horse is the trainer's record; the admin corrects people's names, not horses.

## Reconsider when

Public horses are kept apart from the app's (issue #198), wins point at horses by id (issue #221), a horse often has more than one trainer, or the system admin needs to correct horses.
