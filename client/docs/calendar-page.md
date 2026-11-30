# Calendar page

[← back to the guide](./README.md)

**Address:** `/en/calendar` and `/ar/calendar`
**Files:** `src/app/[locale]/calendar/page.tsx` (puts the page together), `src/components/calendar/RaceDayList.tsx` (previous events), `src/components/calendar/RaceCalendar.tsx` (upcoming races, shared with the homepage), `src/lib/race-days.ts` (turns the wins list into race days), `src/lib/race-calendar.ts` (the upcoming runs), words in the translation files under `calendarPage`

## What it is

Every day an Al Leith Racing horse won, laid out like a racing programme, with the upcoming races above them. The previous events are not typed in by hand: every race day comes from the confirmed wins list ([achievements-data.md](./achievements-data.md)), so a new win shows up here — and in the totals and the marquee — by itself.

The upcoming races are the same section as on the homepage: the real upcoming UAE race days and their races (see [homepage.md](./homepage.md#7-the-upcoming-races-calendar)). Changing them in one place changes both pages.

From top to bottom:

1. **Introduction** — the title and one sentence with the totals (wins, and how many different racecourses).
2. **A marquee** of every race day with its racecourse ("4 Oct 2026 · ParisLongchamp"), gliding sideways between thin lines.
3. **Upcoming races** — the homepage's calendar section: a row of date cards, the month's meetings and a season grid with month arrows. The "View race calendar" button is left out, since you are already on the Calendar page.
4. **Previous events** — newest month first. On a computer the month's name (large), year and number of wins stay pinned on the left while that month's race days scroll past on the right. Each race day shows the date (large day number and weekday), the flag and racecourse, the race name, the horse and the race type, a small "Won" stamp, and a "Race report" link to that win's report on the [News page](./news-page.md). A thin red line draws down beside the days as they come into view, and the rows slide in one after another. On phones the month name sits above its days.
5. **Talk to the stable** — the closing block every inner page ends with.

Every race day has its own address (for example `/en/calendar#day-yechance`), which the homepage's race-day tickets link to.

## Language and layout details

- In Arabic the page runs right to left, month and weekday names come from the browser's Arabic date rules, and horse and race names keep their original spelling.
- With "reduce motion" on, the line, the rows and the upcoming races are shown straight away and the marquee stands still.

## For search engines and AI answers

The page has its own title, "Race calendar: upcoming UAE races", and a description about the upcoming races (with the live win totals). Its structured data lists **only the upcoming races**, one event per race (name, day, racecourse, the details a visitor reads, the owner's own photo from that racecourse, and the racecourse as the organizer of the race day), plus a breadcrumb trail. No runner or ticket price is given, because the published calendar names neither; Google lists these two as optional suggestions only (Search Console, 25 November 2026). The past wins further down are still shown to visitors, but their structured data lives only on the Achievements page, so the two pages never compete for the same search results (November 2026). The page is rebuilt once a day (`revalidate` in the page file), so a race day leaves the list, and the structured data, the day after it is run. See [seo-and-metadata.md](./seo-and-metadata.md).

## Tests

`tests/e2e/calendar-page.spec.ts` checks the single main heading and the totals, the marquee, that the season strip is gone, the "Previous events" heading with 9 months and 20 race days in date order and the "Won" stamp, the race report link, the upcoming races section (8 date cards, month arrows, no link back to the page), that the structured data holds only upcoming races, each with a photo and its racecourse as organizer, and no past win, the Arabic version and reduced motion. `tests/e2e/inner-pages.mobile.spec.ts` checks it fits a phone screen.
