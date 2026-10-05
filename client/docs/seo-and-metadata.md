# SEO & metadata — how the site describes itself to Google

[← back to the guide](./README.md)

"SEO" just means making sure the site shows up correctly and accurately when someone searches for it on Google (or shares a link on social media). None of this is visible on the page itself — it's information tucked into the background of each page.

## The shared helper

**File:** `src/lib/seo.ts`

Every page on the site uses this one shared helper to tell Google/browsers two things:
1. **The "real" web address of this exact page** (called a canonical link) — so Google doesn't get confused if the same content is reachable more than one way
2. **Where to find this same page in the other language** — so Google knows the English and Arabic versions of a page are translations of each other, not two separate/duplicate pages

Every single page — the homepage and all six placeholder pages — uses this same helper, so this behavior is consistent site-wide rather than repeated by hand on every page.

## What each page tells Google about itself

Every page sets its own:
- **Title** (what shows as the clickable headline in search results, and the browser tab title)
- **Description** (the short summary text shown under the title in search results)

These come from the translation files (see [translations.md](./translations.md)), so the title/description are also properly translated for the Arabic version of each page.

## What's set up site-wide (not per-page)

Defined once in the outer frame (`src/app/[locale]/layout.tsx` — see [entry-point-and-routing.md](./entry-point-and-routing.md)):
- The site's base web address
- Social-media preview info (what it looks like when a link to this site is shared on platforms like X/Twitter)
- The "app install" info for phones (`src/app/manifest.ts`) — name, icon, colors

## What's missing (not built yet)

- **No `sitemap.xml`** — a file that lists every page on the site for Google to crawl more efficiently. Not present yet.
- **No `robots.txt`** — a file that tells search engines which parts of the site they're allowed to crawl. Not present yet.
- **No structured data** — extra hidden markup that helps Google understand specific content (like race results or event dates) well enough to show rich info directly in search results. Not present yet, since there's no real race/event content built yet either.
