# Achievements page

[← back to the guide](./README.md)

**Address:** `/en/achievements` and `/ar/achievements`
**Files:** `src/app/[locale]/achievements/page.tsx`, `src/components/achievements/BigWins.tsx`, `src/components/achievements/FormGuide.tsx`, words in the translation files under `achievementsPage` (page text) and `achievements.items` (each win)

## What it is

Every win Al Leith Racing owned on the day, confirmed race by race in official results (see [achievements-data.md](./achievements-data.md) for how they were checked).

1. **Introduction** — "Home / Achievements" trail, the title and one sentence with the totals: wins since July 2025, and how many in the UAE, the UK and France.
2. **The big wins** — the five wins featured on the homepage, newest first, each as a wide row: photo on one side; category with the country's flag, the horse's name, the race and racecourse, the date and the one-line note on the other. The Prix de l'Abbaye uses the real photo of the finish (`public/images/miss-yechance-prix-de-labbaye.jpg`); the others use stand-in photos until real race photos arrive.
3. **Every win, race by race** — the dark navy "form guide": all wins, newest first. Each row has a large "1" (the finishing position, like the figures on a racecard), the date, the horse, the race and racecourse, the note and the category.

Which wins count as "big" is the `bigAchievement` switch in `src/lib/achievements.ts`.

## For search engines and AI answers

The page has its own title and description (with the live totals) and lists every win in structured data as a race (date, racecourse, country, and the horse and note), plus a breadcrumb trail (Home → Achievements).

## Tests

`tests/e2e/achievements-page.spec.ts` checks the single main heading and the totals, the five big wins (newest first, the Abbaye with its race photo), all 12 wins in date order with real dates, the structured data, and the Arabic version. `tests/e2e/inner-pages.mobile.spec.ts` checks it fits a phone screen.
