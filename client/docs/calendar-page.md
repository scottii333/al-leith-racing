# Calendar page

[← back to the guide](./README.md)

**Address:** `/en/calendar` and `/ar/calendar`
**Files:** `src/app/[locale]/calendar/page.tsx` (puts the page together), `src/components/calendar/RaceCalendar.tsx` and `RaceCalendarBoard.tsx` (upcoming races, shared with the homepage), `src/components/calendar/WinsBand.tsx` (the one line about past wins), `src/lib/race-calendar.ts` (the upcoming race days), words in the translation files under `calendarPage`

## What it is

The upcoming UAE race days, laid out like a racing programme. The page is only about the races to come; the stable's past wins live on the [Achievements page](./achievements-page.md) and the [News page](./news-page.md), and this page links there in one line (owner's choice, 30 November 2026, option C).

The upcoming races are the same section as on the homepage: the real upcoming UAE race days and their races (see [homepage.md](./homepage.md#7-the-upcoming-races-calendar)). Changing them in one place changes both pages.

From top to bottom:

1. **Introduction** — the title and one sentence: the racecourses (Meydan, Jebel Ali, Abu Dhabi, Al Ain and Sharjah) and what each race shows.
2. **A marquee** of every upcoming race day with its racecourse ("Fri 4 Dec · Meydan"), gliding sideways between thin lines. It is left out when no race day is left.
3. **Upcoming races** — the homepage's calendar section, **one race day at a time**: the first race day shows its races, and picking another date card (or a day in the season grid) shows that day instead. The homepage keeps showing the whole month. The "View race calendar" button is left out, since you are already on the Calendar page.
4. **Wins since July 2025** — one band: the number of wins in large figures, how many racecourses in which countries, and a "See every win" button to Achievements. Both numbers are counted from the wins list, so they update by themselves.
5. **Talk to the stable** — the closing block every inner page ends with.

## Why it is short

Before 30 November 2026 the page also listed every past win month by month ("Previous events"). On a computer it was 7,443px long (about 8 screens); now it is about 2,800px. The list repeated the Achievements and News pages, and that repetition is what made Google show the Calendar for searches of the stable's name (see [seo-and-metadata.md](./seo-and-metadata.md)). Now each page has one job: the homepage answers the name, the Calendar answers race days, Achievements answers results.

## Language and layout details

- In Arabic the page runs right to left, month and weekday names come from the browser's Arabic date rules, and horse and race names keep their original spelling.
- With "reduce motion" on, the upcoming races are shown straight away and the marquee stands still.
- In dark mode the picked date card stays light, so its words can be read.

## For search engines and AI answers

The page has its own title, "Race calendar: upcoming UAE races", and a description about the upcoming races only (the racecourses and what each race shows; no win counts). Its structured data lists **only the upcoming races**, one event per race (name, day, racecourse, the details a visitor reads, the owner's own photo from that racecourse, and the racecourse as the organizer of the race day), plus a breadcrumb trail. No runner or ticket price is given, because the published calendar names neither; Google lists these two as optional suggestions only (Search Console, 25 November 2026). The page names no win and no horse, so it never competes with Achievements or the homepage. The page is rebuilt once a day (`revalidate` in the page file), so a race day leaves the list, and the structured data, the day after it is run. See [seo-and-metadata.md](./seo-and-metadata.md).

## Tests

`tests/e2e/calendar-page.spec.ts` checks the single main heading and the lead about the upcoming races, the marquee of upcoming race days, that the season strip is gone, that there is no Previous events list and the wins band opens Achievements, that the upcoming races show one race day at a time (picking the second date card swaps the day), the upcoming races section (date cards, month arrows, no link back to the page), that the structured data holds only upcoming races, each with a photo and its racecourse as organizer, and no past win, the Arabic version and reduced motion. `tests/e2e/marquee.spec.ts` checks the marquee shows the UAE flag for every race day. `tests/e2e/inner-pages.mobile.spec.ts` checks it fits a phone screen.
