# 0081 — Each trainer's horses are their own

**State:** Accepted (owner's choice, 2026-12-18). Not built: the work is issue [#235](https://github.com/scottii333/al-leith-racing/issues/235), after a preview on the design canvas.   **Date:** 2026-12-18

**In plain words:** every trainer keeps their own list of horses. Two trainers can each have a horse with the same name, for example when both train the same horse. Each has their own record and their own races, and neither sees the other's. Today a name can exist only once in the whole stable, so the second trainer is told "This horse is already in the stable".

## What we decided

1. **A horse's name is unique for each trainer, not for the whole stable.** A trainer still cannot add the same name twice (whatever the capitals). Another trainer can.
2. **The horse's link includes the trainer, or the horse's id,** because the name alone no longer finds one horse. The exact form is chosen in the preview.
3. **Races stay as they are.** A race belongs to one horse record, so the same-race rule (R7) needs no change, and a trainer still sees only their own races (R3). A second trainer is never told about the first trainer's race.
4. **Owners and the system admin see one card for each trainer's record,** with the trainer's name on it, so two cards called "Miss Yechance" can be told apart.
5. **There is no shared horse.** Nothing adds a second trainer to one horse record. The table `horse_trainers` stays as it is, with one trainer for each horse.
6. **Decision [0077](./0077-trainer-edits-and-removes-a-horse.md) stays,** except that "another horse with the same name" means another horse of the same trainer.

## Pros (what we gain)

- Rule R3 stays whole: nobody learns about another trainer's races. That was the leak found in issue #235.
- There is no "shared training" to build, and each trainer fixes their own record (0077).
- It follows the idea of decision [0063](./0063-public-content-and-app-accounts-apart.md): each account's data is its own.

## Cons and risks (what it costs)

- The same real horse can appear twice for owners and the admin, so the number of horses and of races can double up.
- A horse's wins are matched by its name today, so both records show the same wins, until wins point at horses by id (issue [#221](https://github.com/scottii333/al-leith-racing/issues/221)).
- Nothing checks that a trainer really trains the horse they add: any registered name can be added.
- It is a change in four places, each with tests: the database, our server's message, the app's cards and the horse's link.

## Other options we turned down, and why

- **One horse with many trainers:** owners would see one card for each horse, and every trainer of a horse would see all its races. But R3 and R7 would change, a trainer would learn about other trainers' races, and two trainers could undo each other's edits (0077).

## What changes when it is built

- **Database:** the name rule (`horses_name_lower_key`) and the link (`slug`) become unique for each trainer who added the horse, and keep counting only horses that are not removed, as they do since decision 0077 (2026-12-18). Only a new migration, never an edit of an old one.
- **Our server:** "already in the stable" becomes "already in your horses", and only for the same trainer.
- **The app:** a trainer label on the owner's and the admin's horse cards, the new link, and the words in English and Arabic.
- **Docs:** rule R9 and decisions 0033 and 0077 say the new rule.

## Reconsider when

Trainers need to share one horse's races, or trainers add each other's horses by mistake often enough to need a check against the official racing register.
