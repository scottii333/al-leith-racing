# 0077 — A trainer edits or removes their own horse

**State:** Accepted (recommended choices, 2026-12-16; the owner said to go ahead and may change any of them before the matching pull request merges). Step 1 built 2026-12-16: our server's edit (`PATCH /horses/<id>`) and who added each horse in the horse answers (issue #285).   **Date:** 2026-12-16

**In plain words:** the trainer who added a horse can fix it (for example a typo in its name) or remove it. Nobody else can: not another trainer, not an owner, not the system admin. A removed horse is hidden, not erased, so the system admin can bring it back. The plan and preview are on the design canvas ([Edit or remove a horse](https://claude.ai/artifact/T9q72H8x9QbG1yrc373ubE#page-edithorse)).

## What we decided

1. **A horse with upcoming races can be removed.** Its races are hidden with it.
2. **Its updates are hidden with the horse,** and come back with it when the system admin brings the horse back.
3. **The name can be changed,** mainly to fix a typo. The horse's link is made from its name, so a new name gives a new link, and old links answer "not found". Wins are still matched by name until issue #221, so a renamed horse loses its wins on its page until then.
4. **The same name can be added again after a removal,** as with races. While the new horse stays, the system admin cannot bring back the old one.
5. **No notification** for an edit or a removal, as with races. Owners and the admin were told when the horse was added.
6. **Only the trainer who added the horse** (`added_by`) edits or removes it, even when a horse has more than one trainer. Owners and the admin get "not allowed" (403); another trainer gets "not found" (404), because a trainer cannot see other trainers' horses.
7. **An edit replaces the whole horse,** as the race edit does: the app sends name, country bred, year foaled and sex each time, so a detail left empty is cleared.

How our server does it (step 1):

- `PATCH /horses/<id>` takes the same checks as adding a horse. Fields it does not know are dropped, so nobody can hand a horse to another trainer or change its picture through it.
- The change itself is limited to that horse id **and** the trainer who added it, so it can never touch another horse even if a permission check were skipped.
- Another horse with the same name, whatever the capitals, answers 409. Changing only the capitals of the horse's own name is allowed.
- Every horse answer now carries `addedBy`, the account id of the trainer who added it, so the app shows the "…" menu only to that trainer. It is an account id, like a race's trainer id, and says nothing else about the person.

## Pros

- A typo in a horse's name can be fixed without the system admin.
- One rule for who changes a horse, the same for edit and remove, and the same shape as the race edit (decision 0074).
- A removal can be undone by the system admin, since nothing is erased.

## Cons and risks

- Old links to a renamed horse stop working.
- A renamed horse loses its wins on its page until wins point at horses by id (issue #221).
- Our server's wins still point at the app's horses (decision 0063), so a rename also changes the horse's name in the public wins answer (`GET /wins`) until public horses are kept apart (issue #198).
- A second trainer of a horse cannot fix it; only the trainer who added it can.
- A horse removed by mistake needs the system admin to bring it back.

## Other options we turned down, and why

- **Names cannot change:** safer for links and wins, but a typo would stay forever or need the system admin.
- **Any trainer of the horse may edit it:** fairer for shared horses, but two trainers could undo each other's changes, and a shared horse is rare today.
- **Removing a horse with upcoming races is refused:** the trainer would first have to remove each race, one by one.
- **Owners or the admin may edit:** the horse is the trainer's record; the admin corrects people's names, not horses.

## Reconsider when

Wins point at horses by id (issue #221), a horse often has more than one trainer, or the system admin needs to correct horses.
