# 0033 — Trainers add their own horses

**State:** Accepted (owner's preview approved, 2026-11-09); updated 2026-12-15: nothing is kept on the phone   **Date:** 2026-11-10

**In plain words:** a trainer's Horses tab starts with their horses from the owner's list, and they add more themselves with **+** or "+ Add a horse". Owners and the admin still see every horse, read only. This replaces the older rule that only the system admin gives horses ([decision 0027](./0027-trainer-and-owner-roles.md) asked for the change). Preview: https://claude.ai/artifact/LQPjd43qYSqJbwNg57neay (screens 6 and 7).

## What we decided
- **Add a horse:** the **name** is required. A **photo**, the **country bred**, the **year foaled** and the **sex** are optional.
- **Name:** the horse's registered name in Latin letters (accents allowed) and the marks horse names use (' . -), up to 30 characters, because racing registers names that way and the horse's link is made from it. A name already in the stable is refused ("This horse is already in the stable.").
- **Country bred** and **sex** are round chips with a few fixed choices (the same country codes as the owner's list; colt, filly, gelding, mare, horse), so nothing is mistyped. Tap again to clear.
- **Year foaled:** a real year, from 25 years ago to this year. The horse page shows the **age** worked out from it, as racing does (this year minus the year foaled).
- **Photo:** the phone's own photo picker (already in the app), the same 10 MB and JPEG/PNG/HEIC checks as profile photos. Without one, the Al Leith logo shows.
- Once our server keeps horses, the new horse appears at once in Horses, on its page (trainer, sex, country), and in **Add a race**.
- **Until our server keeps horses** (issue #156), Add checks the form and then says "This needs our server, which is being built. Nothing was changed." Nothing is kept on the phone (owner's choice 2026-12-15, when trainers began signing in with their own account, [0063](./0063-public-content-and-app-accounts-apart.md)). Checks: `checkHorse` in `src/lib/data/horse-input.ts`, with tests. The server must check again.

## Pros (what we gain)
- Trainers keep their own list up to date, as the owner asked.
- Fixed choices keep the data clean for owners' filters later.

## Cons and risks (what it costs)
- Horses disappear when the app is closed, until the server stores them.
- Horses cannot be changed or removed yet; that comes with the server.
- Names in Arabic letters are refused. Racing registers names in Latin letters, so this matches the official name; the Arabic spelling can be added as a separate field later if the owner wants it.

## Reconsider when
Our server stores horses: then the admin can also correct details, and edit and delete are added.
