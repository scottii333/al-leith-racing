# About page

[← back to the guide](./README.md)

**Address:** `/en/about` and `/ar/about`
**Files:** `src/app/[locale]/about/page.tsx` (puts the page together), `src/components/about/` (its parts), `src/lib/stable-stats.ts` (the numbers), words in `messages/en.json` / `messages/ar.json` under `aboutPage`

## What it is

The full "About us" page: who the stable is, what it does, the milestones so far, where it races, and how to work with it. Everything on it is a checked fact taken from the site's own data; nothing is a slogan, and nothing is claimed that the stable hasn't confirmed (there is no founding date, owner's name or list of partners yet, so none is shown). It is laid out like a race programme — plain columns divided by thin lines, one navy band — rather than a generic web page, and every section carries the owner's photos so none is only text. The detail lives on other pages: who trains which horse is on the [Team page](./team-page.md), and every win is on the [Achievements page](./achievements-page.md).

From top to bottom:

1. **Introduction** — the page title, a two-sentence description of the stable (Libyan-owned; races as "Al Leith Racing" in the UAE and "Al Leith Racing Club" in Europe; how many horses and stables), and the racing manager's quote after the Prix de l'Abbaye, with his full name. Below it, a wide photo of Miss Yechance's team in the winner's enclosure after the Prix de l'Abbaye (the owner's own photo), with the same thin red offset frame used on the homepage.
2. **A marquee** of the racecourses the stable races at (the same list as the homepage's "Where we compete" strip), gliding sideways between thin lines. It stands still with "reduce motion" on.
3. **Who the stable is** (`AboutIdentity.tsx`) — a navy band (a deeper navy in dark mode) with "A Libyan-owned stable, racing under two names", the owner's photo of the trophy presentation at Abu Dhabi with the crest on old-money white set over its corner, and four facts in rows: ownership (Libyan-owned), racing names (Al Leith Racing in the UAE, Al Leith Racing Club in Europe), the crest (a horse's head in the colours of the Libyan flag) and the racing manager (Dr Ahmed Saleh Ali Al Ansari). Under the facts, five numbers that count up as they come into view: countries, horses, stables, wins since July 2025 and Group 1 wins — all counted from the saved lists.
4. **What the stable does** (`AboutWork.tsx`) — four numbered parts in a two-by-two grid divided by hairlines, each with the owner's photo (Miss Yechance at York, Al Laith at Al Ain, Antrim at Meydan, and a Leith Jumping rider in front of the Libyan emblem) and a link to the page that shows it: Thoroughbred racing (see every win), Purebred Arabian racing (the stable's AED 2,280,470 in UAE prize money to 12 December 2026, and Al Laith's Abu Dhabi win), horses with trainers in three countries (meet the team) and show jumping (Leith Jumping).
5. **Milestones** (`AboutMilestones.tsx`) — eight dated moments from the official results, oldest first: the first win in the colours (Catterick, 16 July 2025), a maiden win for Rakaan at Jebel Ali (15 November 2025), AED 500,000 at Abu Dhabi, the opening night of the Dubai Racing Carnival, Al Leith Thunder's winning debut, the Group 3 at Newbury, the Group 1 at ParisLongchamp and Spareo's Group 3 at Toulouse (1 November 2026). Each shows that win's photo, then sits on a thin rule with a red dot and a large faint year; its title opens that win's card on the Achievements page. The dates come from the wins list; the words are under `aboutPage.milestones`.
6. **Horses in four countries** (Libya first — Leith Stable, the home stable, with over 50 horses — then the UAE, the UK and France, where the listed trainers are). Libya shows its horses as "50+" and its stable, with a one-line note instead of trainer and racecourse lists, until those are known — two columns. On the left, the heading and a pinned panel that stays in place while you scroll: the country you're reading (large flag and name) and its numbers — horses, stables, wins — which count up from 0. On the right, one block per country scrolls past: the trainers' full names, the racecourses where the stable has won, and each stable with its number of horses. A thin red line beside the block you're reading marks it, and the pinned panel fades to the next country as you reach it. On phones it's one column, with the numbers inside each country.
7. **Work with the stable** (`AboutEnquiries.tsx`) — the subjects the stable answers enquiries about, as large links: buying or investing in a horse, training and horse care, visiting the stables, partnership or sponsorship, and media and press. Each opens the Contact page with that subject already chosen in the form (for example `/en/contact?topic=partnership`). Beside them, the owner's photo of a chestnut galloping on the turf and the same reminder as the Terms of Use: nothing on the site is an offer to sell, or an invitation to invest in, any horse or business, and any agreement is made separately and in writing.
8. **Talk to the stable** — the closing block every inner page ends with (shared with the Team and Achievements pages): one line and a button to the Contact page.

## Where the numbers come from

None of the numbers are typed in. They are counted from the saved lists, so they change by themselves when a list changes: horses and stables from the horses list ([horses-data.md](./horses-data.md)), wins from the achievements list ([achievements-data.md](./achievements-data.md)), trainer names from the Team section's names in the translation files. The homepage, the About page and the Team and Achievements pages all use the same counting (`src/lib/stable-stats.ts`), so they always agree.

## Language and layout details

- In Arabic the page runs right to left, the brand name stays "Al Leith Racing", lists use the Arabic comma and "و" ("and"), and horse and race names keep their original spelling.
- Lists of names ("A, B, and C") are joined by the browser's own rules for each language.
- Motion: the pinned country panel fades between countries and its numbers count up; the new sections, the signposts and the contact block fade in softly as they scroll into view, and the five numbers in the navy band count up. With "reduce motion" turned on, everything simply appears and the numbers show their final values.

## For search engines and AI answers

The page has its own title and description (with the live numbers in it) and describes itself in structured data as an "About page" about a sports organization called Al Leith Racing (also known as Al Leith Racing Club). See [seo-and-metadata.md](./seo-and-metadata.md).

## Tests

`tests/e2e/about-page.spec.ts` checks the single main heading, the facts and the quote, who the stable is with its five numbers, what it does with each part's link, the eight milestones in date order opening their wins, that each "Work with the stable" subject opens the contact form with it chosen (and the reminder), each country's numbers, the racecourse marquee, the links to Team and Achievements, the contact button, the search-engine description and structured data, and the Arabic version. `tests/e2e/inner-pages.mobile.spec.ts` checks it fits a phone screen in both languages.
