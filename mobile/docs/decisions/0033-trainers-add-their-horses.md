# 0033 — Trainers add their own horses

**State:** Accepted (owner's preview approved, 2026-11-09); updated 2026-12-15: our server keeps the horses, the photo waits for our photo storage, and one Add per screen   **Date:** 2026-11-10   **Update 2026-12-18:** a name will be unique for each trainer, not for the whole stable ([decision 0081](./0081-each-trainers-horses-are-their-own.md), not built).

**Update 2026-12-23:** Horses can now be edited and removed ([0077](./0077-trainer-edits-and-removes-a-horse.md)), and a horse can have a photo ([0089](./0089-horse-and-profile-photos.md)).

**In plain words:** a trainer's Horses tab shows the horses linked to their own account on our server, and they add more themselves with **+ Add horse** at the top (or the **Add horse** button in the empty note when they have none). Owners and the admin still see every horse, read only. This replaces the older rule that only the system admin gives horses ([decision 0027](./0027-trainer-and-owner-roles.md) asked for the change). Preview: https://claude.ai/artifact/LQPjd43qYSqJbwNg57neay (screens 6 and 7).

## What we decided
- **Add a horse:** the **name** is required. The **country bred**, the **year foaled** and the **sex** are optional. A **photo** was part of the first design; it is left out until our server can keep photos (see Photo below).
- **Name:** the horse's registered name in Latin letters (accents allowed) and the marks horse names use (' . -), up to 30 characters, because racing registers names that way and the horse's link is made from it. A name already in the stable is refused ("This horse is already in the stable.").
- **Bred in** and **sex** are round chips with a few fixed choices (the same country codes as the owner's list; colt, filly, gelding, mare, horse), so nothing is mistyped. Tap again to clear.
- **Year foaled:** a real year, from 25 years ago to this year. The horse page shows the **age** worked out from it, as racing does (this year minus the year foaled).
- **Photo (waiting, owner's choice 2026-12-15):** Add a horse has no photo box for now, because a photo kept only on one phone would not reach owners or the trainer's other phones. It comes back with our photo storage (S3, [decision 0035](./0035-aws-only.md)), with the same 10 MB and JPEG/PNG/HEIC checks as profile photos. Until then the horse shows its newest win photo from the wins list (matched by name), or the Al Leith logo. The other choice shown to the owner (keep the box and say the photo is not saved) was not taken: a box that does nothing misleads.
- **Our server keeps the horses (built 2026-12-15, issue #156).** Add checks the form on the phone, then sends the name, country, sex and year to our server (`POST /horses`). The server checks the same rules again, links the horse to the trainer's own account, and refuses a name already in the stable. The new horse then appears in Horses, on its page (trainer, sex, country, age) and in **Add a race**. A trainer's list is only their own horses (`GET /horses`).
- **One Add per screen (update 2026-12-15, owner's choice from the design canvas, option A).** The dashed "+ Add a horse" under the cards and the line "· Add more with Add horse" were removed; the line under the title is now only the count ("3 horses"). The pill at the top is the only Add while the list loads, after a failed load and when there are horses; with no horse yet the pill hides and the empty note ("No horses yet.") holds one filled "Add horse" button. Two buttons for the same action can make people wonder if they differ (Nielsen's heuristic 8, aesthetic and minimalist design), and Apple's and Material's guidelines put Add near the top of the screen.
- **When saving fails,** the sheet stays open with what was typed and one line says why: no connection, the sign-in ended, the server did not accept it, or saving is not available right now.
- Checks on the phone: `checkHorse` in `src/lib/data/horse-input.ts`, with tests. Checks on the server: `backend/src/horses/horses.schemas.ts`, with tests. The phone is never trusted, so the server's check is the one that counts.
- **For a short time (2026-12-15)** Add said "This needs our server" and kept nothing, between trainers getting their own account ([0063](./0063-public-content-and-app-accounts-apart.md)) and the app being connected.

## Pros (what we gain)
- Trainers keep their own list up to date, as the owner asked.
- Fixed choices keep the data clean for owners' filters later.

## Cons and risks (what it costs)
- Adding needs a connection: with no internet the sheet says so and nothing is kept for later.
- Owners and the admin see a trainer's added horses since 2026-12-16: their Horses comes from our server too.
- Horses cannot be changed or removed yet; the server has no address for that yet.
- Names in Arabic letters are refused. Racing registers names in Latin letters, so this matches the official name; the Arabic spelling can be added as a separate field later if the owner wants it.

## Reconsider when
Our photo storage is built (the photo box returns), or a trainer needs to correct or remove a horse (the server then gets edit and delete, with the admin able to correct details).
