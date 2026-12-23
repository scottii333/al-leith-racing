# 0073 — One race on its own page, as a race ticket

**State:** Accepted (owner's choice, 2026-12-16). Built the same day: the page, tappable race cards, and race notifications that open it. Remove race on the page is the next step.   **Date:** 2026-12-16

**Update 2026-12-23:** Remove race, called the next step above, is built ([0074](./0074-trainer-edits-and-removes-a-race.md)).

**In plain words:** until now a race was only a card in the Races list, and tapping it did nothing. Now a card, or the notification about a new race, opens that race on its own page. The race is drawn as a navy ticket: racecourse, race name and date at the top, then time, distance and class under a torn edge. Under the ticket are the horse (it opens the horse's page) and, for owners and the system admin, the trainer. The owner compared three choices on the design canvas on 16 December ([Race page](https://claude.ai/artifact/T9q72H8x9QbG1yrc373ubE#page-racepage)) and chose A, the race ticket.

## What we decided

- **What it shows:** only what the trainer entered. Racecourse, race name and the long date are always there. Time, distance and class each say "Not added yet" when the trainer left them out. No odds, results or prize money: our server does not hold them.
- **How soon:** a small "Today", "Tomorrow" or "In 7 days" on the ticket, counted on the UAE calendar (`race-when.ts`, with tests), only while the race is still ahead.
- **Horse and trainer:** the horse row opens `/members/horse/<slug>`. Owners and the admin also see a Trainer row; since 2026-12-16 it opens the trainer's profile, `/members/member/<account id>` (PR #295 brought trainers' profiles from our server). Without an account id the row only names the trainer. A trainer sees only the horse, since the race is their own.
- **Who sees it:** our server answers `GET /race-entries/<id>` only for races the person may see (rule R3). A removed race, or another trainer's race, shows "This race could not be found." with Back.
- **Races got its own page history:** the shared tab folder became `src/app/members/(home,races,trainers,horses,account)/`, and `races.tsx` moved into it. A race opened from a card opens inside Races, so the menu stays and Back returns to the list. A link to `/members/races` or `/members/race/<id>` opens in the Races tab (`link-tab.ts`). A notification that leads to a whole list (a race day, or a race or horse without its link) switches to that list's own tab (`notice-tab.ts`), so the list is never shown inside Updates without its menu tab.
- **Dark mode:** the ticket uses the main brand colour, which turns sand in dark mode, with the colour made to be read on it. It was not yet looked at on a phone in dark mode.
- **Loading:** the shimmer in the ticket's shape after a short wait ([0064](./0064-skeleton-loading.md)), and "Could not load this race" with Try again.

## Pros

- The race comes first: day, place and time read at a glance.
- No made-up picture: a race has no photo, so the ticket is drawn in our own navy instead of filling the top with the logo.
- One page for both ways in, a card and a notification, with the menu kept and a Back that stays in Races.

## Cons and risks

- A new look to build and keep, not a copy of the horse page.
- Moving `races.tsx` into the shared folder renamed the folder, so every file path in it changed.

## Other options we turned down, and why

- **B. Like the horse page:** the same top picture, title and detail rows as a horse, so quick to build. But a race has no photo, so the logo would fill the top, and the date sits lower down among the rows.
- **C. A sheet over Races:** a quick look without leaving the list, closed with a swipe down. But a notification would have to open Races first, and opening the horse from a sheet feels like a jump.

## Reconsider when

Our server holds more about a race (results, runners, a photo).
