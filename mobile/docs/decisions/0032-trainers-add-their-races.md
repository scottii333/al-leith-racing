# 0032 — Trainers add their own races

**State:** Accepted (owner's preview approved, 2026-11-09)   **Date:** 2026-11-10

**In plain words:** a trainer's Races tab shows only the races they add for their own horses, soonest first. There is no calendar and no website race days for trainers. A race leaves the list after its day. Owners keep the website's race days until the owner screens are built; then they pick a trainer and see that trainer's races. Preview: https://claude.ai/artifact/LQPjd43qYSqJbwNg57neay (screens 4, 5 and 5b).

## What we decided
- **Add a race** (the + at the top, or "+ Add a race" under the list): Horse, race name, racecourse and date are required. Time, distance (metres) and class are optional.
- **Horse:** only one of the trainer's own horses. It is chosen on **our own page inside the form sheet** (a second sheet on top did not open reliably; the horses' photos, a search box, "Use …"), not a dropdown or picker wheel (`src/features/horses/horse-picker.tsx`).
- **Date and time:** the phone's own picker (SwiftUI on iPhone, Material on Android) from `@expo/ui`, which is already in the app, so **no new package** (`src/components/ui/date-field.tsx`).
- **Checks** (`checkRace` in `src/lib/data/trainer-races.ts`, with tests): the horse must be the trainer's own, the date today or later, a time like 14:30, a distance from 800 to 7,200 metres, and every box trimmed and kept to its length. Our server will check the same rules again, because the app can be changed by whoever holds the phone.
- **Until our server exists**, races are kept on this phone while the app is open. Nothing is shared between phones, and the form says so.

## Pros (what we gain)
- Trainers see only what concerns them, as the owner asked.
- The screens and the checks are ready; the server only replaces where races are stored (`addTrainerRace`, `useTrainerRaces`).
- Native date and time pickers: familiar, accessible, in English and Arabic.

## Cons and risks (what it costs)
- Races disappear when the app is closed, until the server stores them. Fine for trying the screens, not for real use.
- Races cannot be changed or removed yet. That comes with the server (edit and delete need the same checks).

## Other options we turned down, and why
- **A dropdown or picker wheel for the horse:** the owner chose our own photo sheet in the preview.
- **A separate date picker package:** `@expo/ui` already has one, maintained by Expo.
- **Saving races in the phone's own database (SQLite):** would look real but never reach owners; better to wait for the server than to build storage twice.

## Reconsider when
Our server stores races: then races are read and written through it, owners see them live, and edit and delete are added.
