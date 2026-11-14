# The 404 page

[← back to the guide](./README.md)

**Files:** `src/app/[locale]/not-found.tsx` (the page), `src/app/[locale]/[...rest]/page.tsx` (sends unknown addresses to it), words in the translation files under `notFound`

## What it is

What a visitor sees when they open an address that isn't a page — a mistyped link, an old bookmark, a page that moved. It keeps the normal header and footer, so the visitor is never stranded, and it is in their language (English or Arabic, right to left).

It shows a large outlined "404" behind the text, the line "This page has left the paddock.", a short explanation, a "Back to the homepage" button and a list of every page in the menu.

## How unknown addresses end up here

- `/en/anything-unknown` and `/en/team/nobody` (a missing page inside a section) show it, with the proper "not found" status (404), so Google doesn't treat it as a real page. It also carries a "don't list this" instruction for search engines, and no canonical address or language links, so it never claims the homepage address as its own.
- An address with no language at all, like `/anything-unknown`, is first sent to the English version, then shows the 404.

## Tests

`tests/e2e/not-found.spec.ts` checks the 404 status and heading, the header and footer staying, the "don't list" instruction, a missing page deeper in a section, the no-language address, the way home and the list of pages, and Arabic.
