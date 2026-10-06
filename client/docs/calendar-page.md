# Calendar page

[← back to the guide](./README.md)

**Address:** `/en/calendar` and `/ar/calendar`
**Files:** `src/app/[locale]/calendar/page.tsx` (puts the page together), `src/components/calendar/SeasonStrip.tsx` (the season at a glance), `src/components/calendar/RaceDayList.tsx` (race days, month by month), `src/lib/race-days.ts` (turns the wins list into race days), words in the translation files under `calendarPage`

## What it is

Every day an Al Leith Racing horse won, laid out like a racing programme. Nothing on it is typed in by hand: every race day comes from the confirmed wins list ([achievements-data.md](./achievements-data.md)), so a new win shows up here — and in the totals, the marquee and the strip — by itself.

There are no "upcoming races" yet, because no future runners have been confirmed. The page says so plainly: declared runners are added once they are confirmed for a race.

From top to bottom:

1. **Introduction** — the title and one sentence with the totals (wins, and how many different racecourses).
2. **A marquee** of every race day with its racecourse ("4 Oct 2026 · ParisLongchamp"), gliding sideways between thin lines.
3. **The season at a glance** — one column per month from the first win (July 2025) to the latest (October 2026), like the form figures on a racecard. Each win is a small diamond stacked from the baseline, coloured by country (navy for the UAE, olive for the UK, red for France; a key sits beside the heading). Months with wins are links that jump to that month below. As the strip scrolls into view the diamonds pop in, month by month.
4. **Race days, month by month** — newest month first. On a computer the month's name (large), year and number of wins stay pinned on the left while that month's race days scroll past on the right. Each race day shows the date (large day number and weekday), the flag and racecourse, the race name, the horse and the race type, a small "Won" stamp, and a "Race report" link to that win's report on the [News page](./news-page.md). A thin red line draws down beside the days as they come into view, and the rows slide in one after another. On phones the month name sits above its days.
5. **Upcoming runs** — a short card saying declared runners appear once they are confirmed.
6. **Talk to the stable** — the closing block every inner page ends with.

Every race day has its own address (for example `/en/calendar#day-yechance`), which the homepage's race-day tickets link to.

## Language and layout details

- In Arabic the page runs right to left, month and weekday names come from the browser's Arabic date rules, and horse and race names keep their original spelling.
- With "reduce motion" on, the diamonds, the line and the rows are shown straight away and the marquee stands still.

## For search engines and AI answers

The page has its own title and description (with the live totals), and lists every race day in structured data as a race (name, date, racecourse, country, and the horse and note), plus a breadcrumb trail. See [seo-and-metadata.md](./seo-and-metadata.md).

## Tests

`tests/e2e/calendar-page.spec.ts` checks the single main heading and the totals, the marquee, the 16-month strip (with a link per month that has wins and a jump to it), the 8 months and 12 race days in date order with the "Won" stamp, the race report link, the upcoming-runs note, the structured data, the Arabic version and reduced motion. `tests/e2e/inner-pages.mobile.spec.ts` checks it fits a phone screen.
