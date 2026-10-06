# About page

[← back to the guide](./README.md)

**Address:** `/en/about` and `/ar/about`
**Files:** `src/app/[locale]/about/page.tsx` (puts the page together), `src/components/about/` (its parts), `src/lib/stable-stats.ts` (the numbers), words in `messages/en.json` / `messages/ar.json` under `aboutPage`

## What it is

A short, direct "About us" page. Everything on it is a checked fact; nothing is a slogan. It is laid out like a race programme — plain columns divided by thin lines — rather than a generic web page. The detail lives on two other pages: who trains which horse is on the [Team page](./team-page.md), and every win is on the [Achievements page](./achievements-page.md).

From top to bottom:

1. **Introduction** — a small "Home / About" trail, the page title, a two-sentence description of the stable (Libyan-owned; races as "Al Leith Racing" in the UAE and "Al Leith Racing Club" in Europe; how many horses and stables), and the racing manager's quote after the Prix de l'Abbaye, with his full name. Below it, a wide photo with the same thin red offset frame used on the homepage.
2. **Racing in three countries** — the UAE, the UK and France side by side (stacked on phones). Each shows how many horses and stables are there and how many wins came from there, then the trainers' full names and the racecourses where the stable has won.
3. **More about the stable** — two plain signposts: "Meet the team" (Team page) and "See every win" (Achievements page).
4. **Talk to the stable** — one line and a button to the Contact page.

## Where the numbers come from

None of the numbers are typed in. They are counted from the saved lists, so they change by themselves when a list changes: horses and stables from the horses list ([horses-data.md](./horses-data.md)), wins from the achievements list ([achievements-data.md](./achievements-data.md)), trainer names from the Team section's names in the translation files. The homepage, the About page and the Team and Achievements pages all use the same counting (`src/lib/stable-stats.ts`), so they always agree.

## Language and layout details

- In Arabic the page runs right to left, the brand name stays "Al Leith Racing", lists use the Arabic comma and "و" ("and"), and horse and race names keep their original spelling.
- Lists of names ("A, B, and C") are joined by the browser's own rules for each language.
- There is no extra animation on this page — only the normal page fade when you arrive.

## For search engines and AI answers

The page has its own title and description (with the live numbers in it) and describes itself in structured data as an "About page" about a sports organization called Al Leith Racing (also known as Al Leith Racing Club), with a breadcrumb trail (Home → About). See [seo-and-metadata.md](./seo-and-metadata.md).

## Tests

`tests/e2e/about-page.spec.ts` checks the single main heading, the facts and the quote, the breadcrumb, each country's numbers, the signposts to Team and Achievements, the contact button, the search-engine description and structured data, and the Arabic version. `tests/e2e/inner-pages.mobile.spec.ts` checks it fits a phone screen in both languages.
