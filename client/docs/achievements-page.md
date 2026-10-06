# Achievements page

[← back to the guide](./README.md)

**Address:** `/en/achievements` and `/ar/achievements`
**Files:** `src/app/[locale]/achievements/page.tsx`, `src/components/home/AchievementsRoadmap.tsx` (the roadmap, shared with the homepage), words in the translation files under `achievementsPage` (page text) and `achievements.items` (each win)

## What it is

Every win Al Leith Racing owned on the day, confirmed race by race in official results (see [achievements-data.md](./achievements-data.md) for how they were checked).

1. **Introduction** — the title and one sentence with the totals: wins since July 2025, and how many in the UAE, the UK and France.
2. **Every win, race by race** — the same roadmap as the homepage's Featured Wins, but with **all** wins, newest first. Two columns: on the left a photo stays pinned and changes to match the win being read (the Prix de l'Abbaye shows the real photo of the finish; the others use stand-ins until real race photos arrive); on the right, the win cards, joined by a winding dotted path. A round badge with a chess-knight icon travels down the whole path as you scroll, **turning to face the way the path is heading and leaning into each bend**. Each card fades in when the knight reaches its dot. With "reduce motion" on, the knight stays still and every card is shown straight away.
3. **Talk to the stable** — the closing block every inner page ends with: one line and a button to the Contact page.

The homepage shows only the wins marked `bigAchievement` in `src/lib/achievements.ts`; this page shows them all.

## For search engines and AI answers

The page has its own title and description (with the live totals) and lists every win in structured data as a race (date, racecourse, country, and the horse and note).

## Tests

`tests/e2e/achievements-page.spec.ts` checks the single main heading and the totals, that the roadmap has all 12 wins in date order with real dates, that the pinned photo starts on the Abbaye finish, that the knight travels the path and turns, that it stays still with reduced motion, the closing contact block, the structured data, and the Arabic version. `tests/e2e/inner-pages.mobile.spec.ts` checks it fits a phone screen.
