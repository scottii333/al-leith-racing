# 0032 — Trainers add their own races

**State:** Accepted (owner's preview approved, 2026-11-09); updated 2026-12-15: our server keeps the races, and one Add per screen   **Date:** 2026-11-10

**Update 2026-12-23:** Trainers can now edit and remove their races ([0074](./0074-trainer-edits-and-removes-a-race.md)).

**In plain words:** a trainer's Races tab shows only the races they add for their own horses, soonest first. There is no calendar and no website race days for trainers. A race leaves the list after its day. Owners keep the website's race days until the owner screens are built; then they pick a trainer and see that trainer's races. Preview: https://claude.ai/artifact/LQPjd43qYSqJbwNg57neay (screens 4, 5 and 5b).

## What we decided
- **Add a race** (the "+ Add race" pill at the top, or the "Add race" button in the empty note): Horse, race name, racecourse and date are required. Time, distance (metres) and class are optional.
- **Horse:** only one of the trainer's own horses. It is chosen on **our own page inside the form sheet** (a second sheet on top did not open reliably; the horses' photos, a search box, "Use …"), not a dropdown or picker wheel (`src/features/horses/horse-picker.tsx`).
- **Date and time:** the phone's own picker (SwiftUI on iPhone, Material on Android) from `@expo/ui`, which is already in the app, so **no new package** (`src/components/ui/date-field.tsx`).
- **Checks** (`checkRace` in `src/lib/data/trainer-races.ts`, with tests): the horse must be the trainer's own, the date today or later, a time like 14:30, a distance from 800 to 7,200 metres, and every box trimmed and kept to its length. Our server will check the same rules again, because the app can be changed by whoever holds the phone.
- **Our server keeps the races (built 2026-12-15, issue #156).** A trainer's list is only their own races from today on (`GET /race-entries`). Add checks the form on the phone, then sends the race with the horse's server id (`POST /race-entries`). The server checks every box again, that the horse is the trainer's own, and that the same horse, day and race name (whatever the capitals) is not already added ("This race is already added."). If saving fails, the sheet stays open with what was typed and one line says why, as in Add a horse ([0033](./0033-trainers-add-their-horses.md)).
- **One Add per screen (update 2026-12-15, owner's choice from the design canvas, option A).** The dashed "+ Add a race" under the list was removed. The pill at the top is the only Add while the list loads, after a failed load and when there are races; with no race yet the pill hides and the empty note ("No races yet.") holds one filled "Add race" button. Two buttons for the same action can make people wonder if they differ (Nielsen's heuristic 8, aesthetic and minimalist design), and Apple's and Material's guidelines put Add near the top of the screen.
- **For a short time (2026-12-15)** Add said "This needs our server, which is being built. Nothing was changed." and kept nothing, between trainers getting their own account ([0063](./0063-public-content-and-app-accounts-apart.md)) and the app being connected. Before that, races were kept on the phone while the app was open.

## Pros (what we gain)
- Trainers see only what concerns them, as the owner asked.
- The screens and the checks were ready first; connecting our server changed only where races are read and sent (`src/lib/api/trainer-races.ts`, and Add in `src/features/races/use-race-form.ts`).
- Native date and time pickers: familiar, accessible, in English and Arabic.

## Cons and risks (what it costs)
- Adding needs a connection: with no internet the sheet says so and nothing is kept for later.
- Races cannot be changed or removed yet. Remove comes next, with a design preview first; edit needs the same checks.

## Other options we turned down, and why
- **A dropdown or picker wheel for the horse:** the owner chose our own photo sheet in the preview.
- **A separate date picker package:** `@expo/ui` already has one, maintained by Expo.
- **Saving races in the phone's own database (SQLite):** would look real but never reach owners; better to wait for the server than to build storage twice.

## Reconsider when
A trainer needs to correct or remove a race (edit and delete are added, with the same checks), or owners need to see new races while they watch (live updates).
