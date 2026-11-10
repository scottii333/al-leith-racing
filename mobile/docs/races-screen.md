# Races screen (members)

> **Trainers see a different Races tab** (2026-11-10, [decision 0032](./decisions/0032-trainers-add-their-races.md)): only the races they add for their own horses. See "A trainer's Races" below. Everything else on this page is what owners and the admin see until the owner screens are built.

**In plain words:** the members' **Races** tab. It shows the upcoming race days in the UAE, **the same days and races as the website's calendar**, with the app's own look. Tap a day to see its races, or open the **season calendar** to see the race days of a month, each coloured by its racecourse. The owner chose this design ("option G") on 2026-11-07.

## What the person sees and can do

1. **"Upcoming races"** and the website's line: "The next race days in the UAE. Pick a day to see its races."
2. **The race days, side by side** (swipe sideways): the racecourse with its colour dot, the date ("Thu 12 Nov"), and the day's best class ("Group 3"; a Group 1 day is gold). If a day has no Group or Listed race, it says how many races there are.
3. **The chosen day:** a photo of the racecourse (the same photos as the website), its full name, the full date ("Thursday 12 November 2026"), how many races, and each race:
   - its official name, or "Race 4" when it has none. Group and Listed races are in bold, and a Group 1 has a gold **G1**,
   - one line of facts, worded exactly like the website: *Purebred Arabian • Group 3 • For 4YO+ • 2,200m • Turf • AED 111,000*.
4. **The calendar button** (top corner, glass on iPhone): shows the **season calendar**. Race days are filled with their racecourse's colour; arrows move between the months that have race days; a legend says which colour is which racecourse. Tapping a race day shows its races. The button then switches back to the list.
5. **On a tablet** the day and the calendar sit side by side, so there is no button.

Race days that have passed are left out automatically. When none are left, the screen says "No race days are on the calendar yet."

## Where the races come from

- Today: `src/lib/data/race-days.json`, a copy of the website's list (`client/src/lib/race-calendar.ts`), given by the stable from the racing calendar. **When the website's list changes, copy it here too**, as we do for wins.
- Planned: only the **system admin** adds race days, on our server, and both the app and the website read the same list. Then this file goes away.
- The racecourse colours are tokens (`venue-…` in `src/constants/tokens.json`), copied from the website.

## Flow (what a tap does)

```mermaid
flowchart LR
  tab["Tap Races"] --> list["Race days (from race-days.json)"]
  list -->|"tap a day"| day["That day's races"]
  list -->|"calendar button"| month["Season calendar"]
  month -->|"tap a coloured day"| day
  month -->|"arrows"| other["Previous / next month with race days"]
```

## Parts and where they live

| Part | File | Job |
|---|---|---|
| The route | `src/app/members/races.tsx` | Shows the screen. Nothing else. |
| The screen | `src/features/races/races-screen.tsx` | Title, the day cards, the chosen day or the calendar (both on a tablet) |
| Day cards | `src/features/races/race-day-strip.tsx` | Racecourse, date, best class |
| The chosen day | `src/features/races/race-day-card.tsx` | Photo, date, each race and its facts |
| Season calendar | `src/features/races/season-calendar.tsx` | Month, coloured race days, legend |
| Wording (with tests) | `src/features/races/race-text.ts` | Race facts line, dates, "1 race / 7 races" in English and Arabic |
| The race days (with tests) | `src/lib/data/race-days.ts`, `race-days.json` | The list, which days are still to come, a day's best class |
| Month squares (with tests) | `src/lib/month-grid.ts` | Which day goes in which square, weeks starting on Monday |
| Every word | `src/messages/en.json`, `ar.json` (`races.*`) | Copied from the website's `calendar` words |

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

- The phone's JavaScript engine (Hermes) has no `Intl.PluralRules`, so the Arabic plural words ("سباقان", "7 سباقات") are chosen by our own small rule in `race-text.ts`, with tests.
- Dates are read as written, with no time-zone shift, so a race day never moves to the day before.

## What was checked, and what was not

- **Checked (2026-11-10), a trainer's Races:** `npm run check` (213 tests, 13 new for races). iPhone 18 Pro simulator, English, light, signed in as Karl Burke: empty list, Add with nothing filled in (every required box says what is missing), the horse page (his 4 horses), a message clears once its box is fixed, the phone's date picker, a race added and shown in the list. Maestro `.maestro/trainer-races.yaml` (new) passes. **Not checked yet:** Arabic, dark mode, Android's date dialog, tablets.

- **Checked (2026-11-07):** `npm run check` (115 tests, 15 for races). iPhone 18 Pro simulator, English, light: the day cards, a day with one race and a day with two, the season calendar, tapping a coloured day. Maestro `.maestro/members-home.yaml` covers Races.
- **Not checked yet:** dark mode, Arabic, larger text, Android and tablets.
