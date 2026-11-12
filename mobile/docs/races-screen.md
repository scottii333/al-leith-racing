# Races screen (members)

**In plain words:** the members' **Races** tab. **There is no calendar any more** (owner, 2026-11-09). A **trainer** sees and adds only their own races. An **owner or the admin** chooses one trainer and sees every upcoming race that trainer added, read only ([decision 0037](./decisions/0037-owner-races.md)). Preview: https://claude.ai/artifact/LQPjd43qYSqJbwNg57neay (owner screens 2b and 3).

## An owner's Races

1. **"Races"** and one line: "Choose a trainer to see their upcoming races. Read only."
2. **"Search a trainer"**, a bar with the list button inside. Both open the full trainer list with **round buttons** (one trainer at a time), Close and Apply.
3. **Quick chips:** the trainers chosen most recently (on any tab), never every trainer. Tap one to see their races.
4. **"Karl Burke's races":** the chosen trainer's races, soonest first, with the same cards as the trainer sees. No + and no Add.
5. Before a trainer is chosen, or when they have none: a note over the latest win's photo, "Choose a trainer to see their upcoming races." or "Karl Burke has no upcoming races yet."
6. Until a trainer is chosen here, the one chosen most recently on another tab is shown.

| Part | File |
|---|---|
| Which Races tab (trainer, or owner and admin) | `src/app/members/races.tsx` |
| The owner's screen | `src/features/races/owner-races-screen.tsx` |
| The trainer list (round buttons) | `src/features/trainer-filter/trainer-picker.tsx` |
| The note over a photo | `src/features/members/photo-note.tsx` |
| Words | `src/messages/en.json`, `ar.json` (`ownerRaces.*`, `trainerFilter.*`) |

```mermaid
flowchart LR
  tab["Owner taps Races"] --> choose["Search a trainer, or a recent chip"]
  choose -->|"bar or list button"| list["Trainer list, round buttons"]
  list -->|"Apply"| races["That trainer's races, read only"]
  choose -->|"chip"| races
```

**The website's race days** (`src/lib/data/race-days.json`, a copy of `client/src/lib/race-calendar.ts`) are no longer shown on Races. The Notifications screen still uses them for "the next race days". The calendar screen, its day cards and the month squares were removed on 2026-11-12.

## A trainer's Races

1. **"Your races"** and one line: "Only the races you add for your horses. A race leaves the list after its day."
2. **The races, soonest first** (earlier time first on the same day). Each card has a date tile (month and day), the horse in bold, "race · racecourse", and the time, distance and class when the trainer gave them. A screen reader hears it as one sentence.
3. **The + at the top, and "+ Add a race" under the list,** open **Add a race**: a sheet that slides up, with Cancel and Add.
   - **Horse** opens our own page inside the sheet: the trainer's horses with their photos, a search box, "Use …", and Back.
   - **Race name**, **Racecourse**, **Date** (the phone's own date picker; past days cannot be picked).
   - **Time**, **Distance in metres** and **Class**, each optional. Time has a Remove button.
   - **Add** checks everything. A problem turns its box red and says what to fix, for example "The race day cannot be in the past." Only when all is right is the race added and the sheet closed.
4. With no races yet: "No races yet. Add your horses' next races with +."
5. A small line says that, until our server is ready, races are kept on this phone while the app is open.

| Part | File |
|---|---|
| Which Races tab (trainer or not) | `src/app/members/races.tsx` |
| The trainer's list | `src/features/races/trainer-races-screen.tsx` |
| One race card (with tests) | `src/features/races/trainer-race-card.tsx` |
| Add a race | `src/features/races/add-race-sheet.tsx`, `use-race-form.ts` |
| Choosing a horse | `src/features/horses/horse-picker.tsx` |
| Date and time box | `src/components/ui/date-field.tsx` |
| Races, checks and the list kept on the phone (with tests) | `src/lib/data/trainer-races.ts` |
| Words | `src/messages/en.json`, `ar.json` (`trainerRaces.*`, `horsePicker.*`) |

```mermaid
flowchart LR
  tab["Trainer taps Races"] --> list["Your races (soonest first)"]
  list -->|"+"| form["Add a race"]
  form -->|"Horse"| picker["Choose a horse (own horses only)"] --> form
  form -->|"Add, all correct"| list
  form -->|"Add, a problem"| fix["Red box + what to fix"] --> form
```

## Good to know

- The phone's JavaScript engine (Hermes) has no `Intl.PluralRules`, so Arabic plural words are chosen by our own small rule, `pluralForm` in `race-text.ts`, with tests.
- Dates are read as written, with no time-zone shift, so a race day never moves to the day before.

## What was checked, and what was not

- **Checked (2026-11-10), a trainer's Races:** `npm run check` (213 tests, 13 new for races). iPhone 18 Pro simulator, English, light, signed in as Karl Burke: empty list, Add with nothing filled in (every required box says what is missing), the horse page (his 4 horses), a message clears once its box is fixed, the phone's date picker, a race added and shown in the list. Maestro `.maestro/trainer-races.yaml` (new) passes. **Not checked yet:** Arabic, dark mode, Android's date dialog, tablets.

- **Checked (2026-11-12), an owner's Races:** `npm run check`. iPhone 18 Pro simulator, English, light: Karl Burke adds a race, then the owner Khadija sees "Choose a trainer", opens the list (round buttons, no All trainers), chooses Karl Burke, Apply, and sees "Karl Burke's races" with his race and no Add. Maestro `.maestro/owner-races.yaml` (new, runs `trainer-races.yaml` first) passes.
- **Not checked yet:** dark mode, Arabic, larger text, Android and tablets.
