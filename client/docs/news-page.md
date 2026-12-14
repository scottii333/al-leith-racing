# News page

[← back to the guide](./README.md)

**Address:** `/en/news` and `/ar/news`
**Files:** `src/app/[locale]/news/page.tsx` (puts the page together), `src/components/news/NewsLead.tsx` (the newest report), `src/components/news/NewsIndex.tsx` (all the other reports), `src/lib/race-days.ts` (turns the wins list into reports), words in the translation files under `newsPage` and `news`

## What it is

A race report for every Al Leith Racing win, newest first. Each report is written only from the official result already saved for that win (see [achievements-data.md](./achievements-data.md)): the headline ("Miss Yechance wins at ParisLongchamp"), the race and its type, the date, and the result note (margin, odds, distance, trainer and jockey). There are no made-up stories, interviews or opinions; a new win adds a new report by itself.

From top to bottom:

1. **Introduction** — the title and one sentence saying what the reports are.
2. **A marquee** of every headline, each with a small burgundy newspaper in front.
3. **The latest report** — opened like a magazine spread: a large photo on one side that wipes up into view inside a thin red offset frame, and on the other side the "Latest report" label, the date, a large headline, the race, and the result note.
4. **All race reports** — the other reports as an editorial index, numbered in order (02, 03 …). Each shows the date, headline, race and the result note. The report being read follows the scroll: it is the last one whose top has passed the middle of the screen. Pointing at another report changes nothing. On a computer the report being read is highlighted (a see-through old-money red background, a red headline on the light page and an old-money white one on the dark page, and a thin red line down its side), a photo stays pinned beside the list and cross-fades to it, with a counter ("05 / 11") under it, and clicking any report (the pointer shows it can be clicked) glides it to the middle of the screen and highlights it straight away. On phones nothing changes: each report carries its own photo, and tapping one does nothing.
5. **Talk to the stable** — the closing block every inner page ends with.

Every report has its own address (for example `/en/news#report-vercors`), which the homepage news cards and the Calendar page's "Race report" links point at.

The photos are the same as on the [Achievements page](./achievements-page.md), except where a win has its own News photo (`newsPhoto` in `src/lib/achievements.ts`) — Spareo's Prix Mushrae report shows the trophy-presentation photo, while his win card keeps the race photo, Karama Al Leith's Prix du Clos Guiot report shows her walking with a groom at Marseille, and Majd Al Leith's Azizi Riviera report shows him in front of the big timing board at Meydan. Otherwise: the owner's real photos for the Prix de l'Abbaye, the Newbury World Trophy, Al Leith Thunder's Jebel Ali win, Vercors' Meydan win Al Laith's Abu Dhabi win, Miss Yechance's York win Antrim's Meydan win Miss Yechance's DP World Express Handicap win and Al Laith's Al Ain win, and the owner's photos for every other win too.

## Language and layout details

- In Arabic the page runs right to left and headlines read "فوز {horse} في {venue}" (a wording that works whatever the horse's sex). Horse and race names keep their original spelling.
- With "reduce motion" on, everything is shown straight away, the photo doesn't wipe or fade, and the marquee stands still.

## For search engines and AI answers

The page has its own title and description, and lists every report in structured data as a news article (headline, text, the date it was published, a picture, the stable as author and publisher, and the race it is about — name, date, racecourse, country), plus a breadcrumb trail. See [seo-and-metadata.md](./seo-and-metadata.md).

## Tests

`tests/e2e/news-page.spec.ts` checks the single main heading and lead, the headline marquee, the latest report with its photo, the 21 indexed reports in date order, that a report with its own News photo shows it, that the pinned photo and the highlight follow the report being read, that pointing at another report changes nothing, that clicking a report glides it to the middle and highlights it, the dark-page highlight, that a link lands on its report, the structured data, the Arabic version and reduced motion. `tests/e2e/news-page.mobile.spec.ts` checks that on a phone tapping a report doesn't glide it anywhere or highlight it. `tests/e2e/inner-pages.mobile.spec.ts` checks it fits a phone screen.
