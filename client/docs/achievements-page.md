# Achievements page

[← back to the guide](./README.md)

**Address:** `/en/achievements` and `/ar/achievements`
**Files:** `src/app/[locale]/achievements/page.tsx`, `src/components/achievements/AchievementsTrail.tsx` (the roadmap on this page), `src/lib/animations/trail.ts` (draws its path), words in the translation files under `achievementsPage` (page text) and `achievements.items` (each win)

## What it is

Every win Al Leith Racing owned on the day, confirmed race by race in official results (see [achievements-data.md](./achievements-data.md) for how they were checked).

1. **Introduction** — the title and one sentence with the totals: wins since July 2025, and how many in the UAE, the UK and France.
2. **A marquee** of the name of every race won, each with a small burgundy trophy in front, each shown once, newest first. The names come from the same win list as the roadmap, so it updates by itself when a win is added. It stands still with "reduce motion" on.
3. **Every win, race by race** — every win as its own card with its photo (the Prix de l'Abbaye and the Newbury World Trophy show the owner's real photos of Miss Yechance, Al Leith Thunder's Jebel Ali win shows the owner's photo of him galloping with Richard Mullen, Vercors' Meydan win shows the owner's photo of him racing with Silvestre De Sousa, Al Laith's Al Ain win shows the owner's photo of him winning with Richard Mullen, Miss Yechance's DP World Express Handicap win shows the owner's photo of a chestnut horse leading the field, Antrim's Meydan win shows the owner's photo of him racing with Sam James, Miss Yechance's York win shows the owner's photo of her with Jack Nicholls in the winner's enclosure, and Al Laith's Abu Dhabi win shows the owner's photo of him racing with Richard Mullen past the UAE President Cup banner; the others use stand-ins until real race photos arrive). The cards **alternate sides** — left, right, left — on computers and on phones. A dotted path sways gently down beside each card, then sweeps across to the other side in the gap before the next one, like a snake. A round badge with a chess-knight icon starts at the top beside the first card (already showing with its photo) and follows the path as you scroll, facing the side it is heading to and leaning into each sweep. Behind the knight the path turns solid — it is simply the path cut off at the knight's height, so it can never run ahead of the knight on any phone or browser, and nothing is solid until the knight has set off. The knight glides after your scroll rather than snapping to it. The solid stretch is navy in light mode and old-money white in dark mode, and each card's dot fills in as the knight passes it. When the knight has crossed over to the next card, that card rises and fades in, its photo settling into place and the text a beat later. With "reduce motion" on, the knight stays still, every card is shown straight away and the path stays dotted.
4. **Talk to the stable** — the closing block every inner page ends with: one line and a button to the Contact page.

Every win card has its own address (for example `/en/achievements#win-yechance`), which the [site search](./search.md) links to.

The homepage's Featured Wins keeps its own layout (one pinned photo beside the cards) and shows only the wins marked `bigAchievement` in `src/lib/achievements.ts`; this page shows them all. Both paths use the same colours.

## For search engines and AI answers

The page has its own title and description (with the live totals) and lists every win in structured data as a race (date, racecourse, country, and the horse and note).

## Tests

`tests/e2e/achievements-page.spec.ts` checks the single main heading and the totals, that the marquee lists each of the 11 races once, that the roadmap has all 12 wins in date order with real dates, that the first win and its Abbaye photo show straight away while the rest wait, that every win has its own photo and the cards alternate sides, that the knight crosses to the next card (which then appears) with the path turning solid behind it, that the knight travels and turns, that it stays still and every card shows with reduced motion, the closing contact block, the structured data, and the Arabic version. `tests/e2e/inner-pages.mobile.spec.ts` checks it fits a phone screen and that the path switches sides between cards there. `tests/e2e/dark-mode.spec.ts` checks the path behind the knight turns old-money white in dark mode.
