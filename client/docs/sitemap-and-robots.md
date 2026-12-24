# Sitemap and robots

[← back to the guide](./README.md)

**Files:** `src/app/sitemap.ts`, `src/app/robots.ts`

## What they are

- **`/sitemap.xml`** is the list of every page on the site, for Google and other search engines. It is made automatically from the menu's pages, in both languages, and each entry also points to the page's translation, so Google serves the right language. When a page is added to the menu it appears here by itself. **Achievements** and **News** also carry a "last changed" date (`lastmod`): the date of the newest win, because those two pages are built only from the wins list. Other pages carry none — their content has no single date, and a wrong date is worse than none.
- **`/robots.txt`** tells search engines what they may visit: the whole site, except the behind-the-scenes search data (`/api/`). It also points them to the sitemap.

## Included

Every page in the menu, and the Terms, Privacy, Cookies and "Delete your account" pages, in both languages.

## One thing to set when going live

Both files build their web addresses from the site's real address, which is set in the `NEXT_PUBLIC_SITE_URL` setting. On a laptop it falls back to `http://localhost:3000`, so **the live site must set this to its real address** (for example `https://www.example.com`), or the sitemap will list the wrong one. See [seo-and-metadata.md](./seo-and-metadata.md).

## Tests

`tests/e2e/seo-files.spec.ts` checks that robots.txt allows the site, hides `/api/` and links the sitemap, and that the sitemap lists every built page in each language with its translations, the legal pages included. `tests/e2e/win-seo.spec.ts` checks that Achievements and News (in both languages) carry the newest win's date and that other pages carry none.
