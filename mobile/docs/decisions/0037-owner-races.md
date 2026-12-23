# 0037 — Owners see Races one trainer at a time; the calendar is removed

**State:** Accepted (owner's preview approved, 2026-11-09). Updated by [0039](./0039-one-filter-sheet.md): the trainer is chosen in the Filter sheet, the recent chips are gone, and Races start on Karl Burke. Updated by [0043](./0043-owner-races-all-trainers.md): Races now open on every trainer's races in one list. Since 2026-12-15 those races come from our server (issue #156)   **Date:** 2026-11-12

**Update 2026-12-23:** A trainer's Add race reaches our server since 2026-12-15 ([0032](./0032-trainers-add-their-races.md)).

**In plain words:** owners and the admin no longer see the website's race calendar on Races. They choose one trainer and see that trainer's upcoming races, the ones the trainer added. Nobody sees the calendar now, so its screen was removed. Preview: https://claude.ai/artifact/LQPjd43qYSqJbwNg57neay (owner screens 2b and 3).

## What we decided
- **Owner and admin Races** (`src/features/races/owner-races-screen.tsx`): a "Search a trainer" bar that opens the trainer list with round buttons (one at a time, [0036](./0036-owner-filters.md)), the recently chosen trainers as chips, then "Karl Burke's races", soonest first, read only.
- **Until a trainer is chosen here**, the one chosen most recently on another tab is shown; before any choice, a note over the latest win's photo says to choose one.
- **Removed:** the calendar screen, its day cards, the season calendar and the month squares, and their words. The race days list (`race-days.json`) stays because Notifications uses it.
- **Races come from our server** (`GET /race-entries`) since 2026-12-15. Before that they lived on the phone while the app was open ([0032](./0032-trainers-add-their-races.md)), so an owner only saw races added on the same phone.

## Pros (what we gain)
- Races follow the owner's model: each trainer's own races, the same way trainers enter them.
- Less code to keep: the calendar and its month squares are gone.

## Cons and risks (what it costs)
- The UAE race days from the website are no longer visible in the app's Races tab. If the owner wants them back, they would come from our server, entered by the admin.
- A trainer's Add race does not reach our server yet (issue #156), so owners see only races already stored there.

## Other options we turned down, and why
- **Keep the calendar for owners next to the trainer choice:** the owner asked for no calendar.
- **Show every trainer's races in one list:** the preview shows one trainer at a time.

## Reconsider when
Our server stores races, or the owner wants club-wide race days back.
