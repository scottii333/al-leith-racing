# 0063 — Public content and the app's people are kept apart: one database, two schemas

**State:** Accepted (owner's choice, 2026-12-15). Built in our API: accounts no longer link to the Team page, a trainer's horses, races and updates belong to their account, and the app's tables are in the `app` schema. The app's Invite asks only full name, email and role (PR #219), and the app signs every role in by their own account, with a trainer's profile made from it (issue #200, 2026-12-15). The owners' Trainers row, Trainers tab and profiles list the trainers' accounts instead of the Team page since 2026-12-16 (issue #156, `GET /trainer-accounts`). The `content` schema was built on 2026-12-20 (migration `20261219230338_content_schema`, issue #198): the public tables moved into it, public horses are their own table, and wins point at them. Updates [0060](./0060-invite-members-through-our-server.md) (what Invite asks for) and rule R2 in [spec.md](../spec.md).   **Date:** 2026-12-15

**In plain words:** the app holds two different kinds of data. **Public content** is what visitors see: the trainers on the Team page, the horses in the wins, the wins and the race calendar. The system admin manages it, like a website's content system (a "CMS"). **The app's people** are the accounts that sign in (the system admin, owners and trainers) and everything they do in the app: a trainer's horses, races and updates, likes, comments and notifications. From now on the two are kept apart. They live in one database, in two separate sections called schemas, and an account is no longer linked to a trainer on the public Team page.

## What we decided

**Two schemas in one PostgreSQL database.** A schema is like a folder inside the database.

| `content`: public content (the CMS) | `app`: the people who use the app, and their data |
|---|---|
| The trainers on the public Team page | Accounts: system admin, owners, trainers (`profiles`) |
| The horses shown in public, for the wins (new) | The horses a trainer adds in the app |
| Wins and the trainers credited with them | A trainer's race entries |
| The race calendar (race days and their races) | Updates (videos), likes, comments, views |
| Later: what Home features ([#198](https://github.com/scottii333/al-leith-racing/issues/198)) | Notifications, phones, the admin record |

- **An account stands on its own.** A trainer's horses, race entries and updates belong to their account, not to a trainer on the public Team page. The account's link to the Team page (`profiles.trainer_id`) goes away.
- **Invite a member asks only who the person is:** full name, email and role (Trainer or Al Leith Racing Member). There is no trainer list. The design is on the design canvas, page "Invite a member: name, email, role (15 Dec)".
- **The owners' Trainers tab lists the trainers who have an account**, with their horses and updates. The public Team page lists the trainers in `content`.
- **The only link between the two:** a notification about a new win or race day may point at it in `content`. Since 2026-12-20 the wins point at the public horses in `content`, not at the app's horses.
- **Order:** the `app` schema first, so accounts can be finished and tested (issue #200). The `content` schema comes with the system admin's content screens (issue #198); until then the public screens keep the facts written in the app.

## Pros (what we gain)

- Inviting is three boxes. A new trainer can be invited without first being added to the public Team page.
- Changing the public page (a new photo, a trainer leaving the Team page) never touches anyone's sign-in or data.
- A trainer can use the app without being on the public Team page, and the other way round.
- Clear permissions later: the public website could get a database login that can only read `content`.
- Still one database: one bill, one backup and one password. A second database would roughly double the biggest monthly AWS cost.

## Cons and risks (what it costs)

- The same person can be written twice: a trainer's name and photo on the Team page and on their account. The system admin keeps both right (facts rule: full names).
- The same horse can be in both: a horse in a public win and the same horse in a trainer's list. Nothing links them, so a public win does not show on that horse's page in the app.
- Work now: a database change, about 25 server files and 11 test files, the app's sign-in check and the Trainers tab. It is cheapest now, while nothing is live and there is no real data to move.

## Other options we turned down, and why

- **Keep the link and pick the trainer from the Team page at invite:** it ties sign-in to the public page, and the admin must add someone to the Team page before inviting them.
- **Match the typed name to the Team page:** a typo or another spelling (Arabic, "K Burke") finds nobody, and two similar names could link the wrong trainer.
- **Two separate databases:** twice the database cost, backups and passwords, and a notification about a win could no longer point at it.

## Reconsider when

- A public page needs to show something from the app (for example a horse's members' updates on its public page). Then add an optional link from `content` to an account, set only by the system admin.
