# SEO & metadata — how the site describes itself to Google and AI answers

[← back to the guide](./README.md)

"SEO" means making sure the site shows up correctly when someone searches for it on Google or shares a link. "GEO" is the same idea for AI answers (ChatGPT, Gemini, Google's AI summaries): they quote a page best when its first lines state the facts plainly and the hidden data says the same thing. None of this is visible on the page itself.

## What every page tells Google

Each page sets its own, in English and Arabic (words come from the translation files, see [translations.md](./translations.md)):
- a **title** and a real **description** of its own — no two pages share one (`tests/e2e/seo.spec.ts` checks this) (the homepage's carries the live numbers: horses, stables, wins and the Group 1);
- its **canonical address** (the one true address of that page) and **links to its translation** with `x-default` as the English page. The page's own tags are the only language signal (the extra HTTP header was switched off because it pointed `x-default` somewhere else). The layout sets **no** canonical or language links of its own, so the 404 page has none (before November 2026 it inherited the homepage address as its canonical);
- its own **share tags** — the title, description and address (`og:url`) a link shows when it is shared on WhatsApp, X, Facebook or LinkedIn. They say the same as the tab title and the description, so a shared link to the calendar reads "Race calendar: upcoming UAE races | Al Leith Racing", not the homepage's words;
- a **share picture** (`src/app/[locale]/opengraph-image.tsx`, built when the site is built): the crest on old-money white over the footer's navy with the name, used with the large card style and the page's language.

All of that is set by **one helper**, `pageMetadata` in `src/lib/seo.ts`; every page (and the legal pages) calls it with its title and description, so no page can forget a tag. The picture is named there too, because a page that sets its own share tags would otherwise lose the picture the layout adds. If the share picture's size or words change, change them in `opengraph-image.tsx`, `twitter-image.tsx` **and** `SHARE_IMAGE` in `seo.ts`.

**The homepage title starts with the name, then says what the stable is:** "Al Leith Racing: Libyan-owned Thoroughbred Racing Stables" (Arabic: "Al Leith Racing: إسطبلات سباق الخيل الأصيلة المملوكة لليبيين"), the way well-known sites appear on Google ("Name: what it is"). It is `metadata.title` in the translation files.

**Why the homepage, not the calendar, should answer a search for the name.** In November 2026 Google showed the Calendar page first for "Al Leith Racing". Search Console showed nothing broken: the 22 real pages were indexed, the "Page with redirect" list held only other spellings of addresses (`http://`, `www.`, the bare address, `/calendar` without a language), the two "not found" were `/cgi-bin/` (bots try it on every site) and the "duplicates" were odd addresses like `/?SD` from July 2026. The cause was the signals: the homepage's first and biggest button led to the calendar, and the calendar names the stable on every race. So the first button is now "Our story" (About), and the homepage title leads with the name. The calendar stays fully in search, for searches about races. (Since 30 November 2026 the bare address is the English homepage itself; see below.) Google picks the links shown under a result (sitelinks) on its own, from the menu and each page's title and description; they appear once the site is trusted, which takes weeks.

**Second round, 14 November 2026.** The Calendar still pulled brand searches, for three more reasons: (1) the same 16 wins were described as race events on both Achievements and Calendar, and the Calendar copy pointed every event at itself; (2) the Calendar description opened with "Every day an Al Leith Racing horse won…" while the homepage description did not name the stable at all; (3) the Calendar repeats the homepage's upcoming races. Now the homepage description opens with "Al Leith Racing is a Libyan-owned stable…" (Arabic opens with the name too), the Calendar is described as the upcoming races page (title, description and structured data), and the wins are described only on Achievements (News keeps its articles, each naming the race it is about). Nothing visitors see changed. After a deploy: in Search Console, inspect `/en` and `/ar` and press **Request indexing**, then resubmit `sitemap.xml`; results move over one to three weeks.

**The homepage lives at the top of the domain (30 November 2026).** Google only names a site from its domain-level homepage and does not support site names for a folder like `/en`; a page that redirects is named after where it lands. So `al-leithracing.com` now shows the English homepage itself and `/en` moves there permanently (see [entry-point-and-routing.md](./entry-point-and-routing.md)). One helper, `localePath` in `src/lib/locale-path.ts`, writes every homepage address, so the canonical, the language links, the share card, the sitemap, the breadcrumbs, the logo, the language switcher and the organization and website entries all say `al-leithracing.com/` for English. The organization's address (id) is `al-leithracing.com/#organization`, and the domain itself is listed as another spelling of the name, as Google suggests. After the deploy: in Search Console, inspect `https://al-leithracing.com/` and press **Request indexing**, and resubmit the sitemap.

**Third round, 30 November 2026.** The Calendar still listed all 20 wins below its upcoming races (about 1,500 words, the same content as Achievements and News), which kept it close to the name. The owner chose to make the Calendar about the upcoming races only: the past-wins list is gone, replaced by one line that links to Achievements, its lead and description no longer mention wins, and its upcoming races show one race day at a time (7,443px long on a computer before, about 2,800px after). See [calendar-page.md](./calendar-page.md). The same Search Console steps apply after the deploy. Outside the site, what helps most for the name: the website link in the Instagram, TikTok and Facebook bios, links from the trainers' and partners' sites, and a Wikidata entry once the owner's facts are known.

**The brand is named once in a title, and only the homepage title starts with it.** The layout adds "| Al Leith Racing" to a page title, but a title that already says the name ("About Al Leith Racing") is left as it is. The Calendar, News and Achievements titles lead with their topic ("Race calendar: upcoming UAE races | Al Leith Racing"), so that a search for "al leith racing" has one clear answer — the homepage — instead of four pages that all start with the same words. (Google already shortened a doubled name on its own, so the doubled name only looked untidy.)

**Descriptions stay under 160 characters.** Google and Bing cut a description after about that many (the homepage's was cut off before its Group 1 fact). The homepage description puts the Group 1 early on purpose. `tests/e2e/seo.spec.ts` fails if a page goes over, in either language. The Arabic homepage and About lines give the number of countries instead of naming them, because Arabic needs more characters.

Defined once for the whole site in `src/app/[locale]/layout.tsx`: the site's base web address, the name, the share-card defaults (used by the not-found page, which has no address of its own) and the app-install info for phones (`src/app/manifest.ts`).

## Structured data (the hidden facts)

Search engines and AI answers read a hidden, machine-friendly copy of the facts. They are the same facts as the visible text, never different:

| Page | What it says |
|---|---|
| Home | The organization (name, its other spellings, logo, Instagram, description) and the website (name and the same other spellings) |
| About | An "About" page for the same organization, and a breadcrumb trail |
| Team | Every person (name, role, description, photo) as part of the organization |
| Achievements | Every win as a race (name, date, racecourse, country, horse, its own link `#win-<key>`, and a description that starts with the same category a visitor reads — "Group 3 · France" — then the result note) |
| Calendar | Only the **upcoming** UAE races, one event per race (name, day, racecourse, country, the details line a visitor reads), plus the trail. No past win, on the page or in the data: those are on Achievements only |
| News | Every report as a **news article** (headline, text, date published, picture, the stable as author and publisher, and the race it is about, with the same description) |
| Contact | A Contact page for the organization with its WhatsApp number, plus the trail |
| Terms, Privacy, Cookies | A web page with the date it was last changed, published by the organization, plus the trail |
| Delete your account | A web page published by the organization, plus the trail |

A win's description is written once (`raceDescription` in `src/lib/structured-data.ts`) so the grade and country in the hidden facts can never differ from the card. The News can show its own photo for a win (`newsPhoto`); its article names that photo, while Achievements names the race photo.

The organization is written once, in `src/lib/structured-data.ts`, so every page describes Al Leith Racing identically and the references between them (for example "published by Al Leith Racing") always point at the same entry. That entry has **one address (id) for both languages** — `al-leithracing.com/#organization`, the homepage — so search engines see one organization, not an English one and an Arabic one. Only its description changes with the language. (The "website" entry stays one per language.)

**Other spellings of the name.** People search for the stable in different ways: "alleithracing", "Al-Leith Racing", "Alleith Racing", "Al Laith Racing", or the Arabic "الليث للسباقات". The list lives in one place, `SITE_ALTERNATE_NAMES` in `src/lib/seo.ts`, and both the organization and the website entries use it, so search engines know every spelling means this site ([Google's guide to site names](https://developers.google.com/search/docs/appearance/site-names)). Every spelling has a source: the web address, the Instagram and TikTok handles, the name used in Europe ("Al Leith Racing Club") and the Arabic name the Arabic pages use. The spellings are only in this hidden data, never added as visible words, because repeating names on the page counts as keyword stuffing for Google. To add a spelling, add it to that list, but only if the stable really uses it somewhere.

## Kept out of search on purpose

- The **404 page** is also never listed ([not-found-page.md](./not-found-page.md)).
- `robots.txt` hides the behind-the-scenes search data, and the sitemap lists every real page ([sitemap-and-robots.md](./sitemap-and-robots.md)).

## One thing to set when going live

Every web address above is built from `NEXT_PUBLIC_SITE_URL`. On a laptop it falls back to `http://localhost:3000`, so **the live site must set it to its real address**, or canonicals, the sitemap and the share picture will point at the wrong place.

## Still missing (needs facts from the stable)

Search engines and AI answers would do better with: who owns and runs the stable and when it started, the jockeys and the racing manager, a page for each horse, and real sponsors. The upcoming races are now the real UAE race days. The partner names in the homepage strip are still **sample names**, kept so the strip is ready for the real sponsors — replace them before launch, because search engines and AI answers repeat what they find as fact.

## Tests

`tests/e2e/seo.spec.ts` (see [testing.md](./testing.md)), plus the structured-data checks in each page's own spec.
