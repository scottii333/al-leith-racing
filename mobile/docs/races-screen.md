# Races screen (members)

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

## Good to know

- The phone's JavaScript engine (Hermes) has no `Intl.PluralRules`, so the Arabic plural words ("سباقان", "7 سباقات") are chosen by our own small rule in `race-text.ts`, with tests.
- Dates are read as written, with no time-zone shift, so a race day never moves to the day before.

## What was checked, and what was not

- **Checked (2026-11-07):** `npm run check` (115 tests, 15 for races). iPhone 18 Pro simulator, English, light: the day cards, a day with one race and a day with two, the season calendar, tapping a coloured day. Maestro `.maestro/members-home.yaml` covers Races.
- **Not checked yet:** dark mode, Arabic, larger text, Android and tablets.
