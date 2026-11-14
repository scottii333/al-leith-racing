# 0043 — Owners see every trainer's races in one list

**State:** Accepted (owner's decision, 2026-11-14). Updates [0037](./0037-owner-races.md) and [0039](./0039-one-filter-sheet.md).   **Date:** 2026-11-14

**In plain words:** owners and the admin used to see Races one trainer at a time, starting on Karl Burke. The owner asked for Races to work like Updates and Horses: open on **every trainer's upcoming races in one list**, soonest first, and narrow it down with the search and the Filter sheet only when wanted.

## What we decided
- **Races open on all trainers**, soonest first. Each card names its trainer above the horse, so the list stays clear with many trainers in it.
- **The line under the bar** says what is shown: "12 races · Soonest first", or "3 races · 2 trainers · Latest first". The Filter button has no number until something other than the start is chosen.
- **The search** types straight into the bar and looks at the trainer, the horse, the race and the racecourse.
- **The sheet is "Filter and sort"**, like Horses: **Clear all**, **Sort** (Soonest first, Latest first, By trainer in team order), **Trainer** (tick several, team order), and "Show N races".
- **Empty states:** "No upcoming races yet." when there are none, and "No race matches your choice." when the search or filter leaves nothing.
- **The rules** live in `src/features/races/race-filter.ts`, with tests, like `horse-filter.ts`.
- **Removed:** the "one trainer must stay chosen" rule, the round trainer buttons, the sheet without Clear all, and the search bar that only opened the sheet.

## Pros (what we gain)
- Owners see everything coming up at a glance, without knowing which trainer to pick first.
- Updates, Races and Horses now behave the same way, so the sheet is learned once.
- Less code: the sheet, bar and trainer rows have one mode each.

## Cons and risks (what it costs)
- With many races the list gets long; the search, the trainer ticks and the sort are the way to narrow it.
- Each card is one line taller, because it now names its trainer.

## Other options we turned down, and why
- **Keep one trainer at a time (0037, 0039):** the owner asked for all trainers by default.
- **Group the list under trainer headings:** "By trainer" sort gives the same order without extra headings to keep.

## Reconsider when
Our server stores races and the list grows to hundreds (then show it in pages, or by week).
