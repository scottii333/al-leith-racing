# Leith Jumping page

[← back to the guide](./README.md)

**Address:** `/en/leith-jumping` and `/ar/leith-jumping`
**Files:** `src/app/[locale]/leith-jumping/page.tsx` (puts the page together), `src/components/leith-jumping/JumpingGallery.tsx` (the photo collage and full-screen viewer), `src/lib/leith-jumping.ts` (the list of photos), photos in `public/images/leith-jumping/`, words in the translation files under `leithJumpingPage`

## What it is

The page for Leith Jumping, which takes the Al Leith Racing name into show jumping. It is in the menu (third, after About and Team), in the footer's Quick Links and in the sitemap, and the homepage's "View Leith Jumping" button opens it.

**It only says what is known.** So far that is the name, the one sentence above and the owner's photographs; there are no riders, horses, results or dates on it yet, because none have been supplied. When they are, they get their own sections.

From top to bottom:

1. **Hero** — on the footer's navy: the name set very large in two lines on the left, the sentence, a "See the photographs" button that scrolls to the gallery and the count ("8 photographs"); on the right, a collage of three photographs (one tall, one wide, one small) overlapping at different heights, the tall one with a thin offset frame, each appearing one after another. The hero starts just below the header (there is no highlight or glow over it), so the menu stays readable on the light page. On a phone the collage sits under the text. The collage is decoration only (the gallery below describes every photograph), and the layout mirrors in Arabic.
2. **A marquee** under the hero: "Leith Jumping · Show jumping · Al Leith Racing", each with the small chess-knight (the site's sign for a horse) in front.
3. **"From the arena"** — all eight photographs as a collage. Selecting one opens it large in a full-screen viewer with a counter ("Photo 3 of 8"), previous and next buttons, the left and right arrow keys (mirrored in Arabic), and a close button or the Escape key.
4. **Talk to the stable** — the closing block every inner page ends with.

Every photograph has a description of what it shows (in both languages) under `leithJumpingPage.photos`.

## For search engines and AI answers

Its own title and description, plus structured data saying it is an image gallery of the eight photographs (each with its address, description and size), published by Al Leith Racing, with a breadcrumb trail. See [seo-and-metadata.md](./seo-and-metadata.md).

## Adding or changing photos

Put the file in `public/images/leith-jumping/` (JPEG, about 1600 px wide), import it in `src/lib/leith-jumping.ts`, add it to the list, and add its description under `leithJumpingPage.photos` in both translation files.

## Tests

`tests/e2e/leith-jumping-page.spec.ts` and `leith-jumping-page.mobile.spec.ts` — see [testing.md](./testing.md).
