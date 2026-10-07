# Images & page speed

[← back to the guide](./README.md)

How the site keeps its photos fast, and what to do when adding new ones.

## What happens to a photo

The original photos live in `public/images/`. Visitors never download those files directly: Next.js (the framework the site is built on) makes a smaller copy at the exact width each screen needs and in a modern format (AVIF, or WebP for older browsers). A phone gets a phone-sized copy; a big desktop screen gets a bigger one. While a photo loads, a soft blurred preview stands in for it.

## Keeping the originals light

The originals were straight from the camera/generator at 2.3–3.6 MB each (24 MB in total). They have been re-saved at the same size (2752 px on the long side — enough for sharp screens) at high quality, which brought them to about 0.4–0.8 MB each (5.2 MB in total) with no visible difference. Smaller originals make the site build faster and make the very first resize of each photo quicker. The two About-section photos (`abu-dhabi-trophy-presentation.jpg` and `chestnut-racehorse-gallop.jpg`) were later re-saved the same way, from 2.8 MB and 2.4 MB down to about 0.75 MB and 0.6 MB, so every original in the site is now under 1 MB.

A check of every page in a browser, on a computer and on a phone, found no broken photos, none missing a description, and none downloaded smaller than shown (blurry) or much larger than needed. Each photo carries a size hint that matches how wide it is shown, so the browser picks the right copy.

**When adding a photo:** keep it around 2752 px on its long side and under ~1 MB. Any image editor's "export for web" at quality 80–85 does this.

The site logo (`public/leith-logo.png`) is never shown wider than 96 px, so the file is 384 px wide (enough for very sharp phone screens) and about 20 KB instead of 177 KB.

**Trainer photos** (`public/member/`) are the exception: they are small portraits, already cropped to the Team card's shape and saved at about 15–45 KB each, so there is nothing more to shrink. Don't enlarge a small photo — the extra size adds weight but no sharpness.

## Which photo loads first

- The **first hero photo** is the biggest thing on screen when the homepage opens, so the browser is told to fetch it first ("high priority") and straight away.
- The other two hero photos only load when they are about to slide in.
- Everything further down the page (About, Team, News, Contact photos) waits until the visitor scrolls near it.

## No fade on the very first load

Normally each page fades in when you move to it. On the very first visit that fade is skipped: the starting-gate curtain already covers the screen, so the fade only delayed the hero photo appearing without anyone seeing it. Moving between pages afterwards still fades as before (see [page-loading-and-transitions.md](./page-loading-and-transitions.md)).

## Browser tab and app icons

The tab icon (`src/app/favicon.ico`, `src/app/icon.png`), the iPhone home-screen icon (`src/app/apple-icon.png`) and the app icons (`public/icon-192.png`, `public/icon-512.png`) all show the logo on a **white square**, so the black parts of the horse stay visible on dark browser tabs.

## Speed scores

Measured with Lighthouse (simulated mid-range phone), after these changes:

| Page | Before | After |
|---|---|---|
| Homepage (English) | score 0.84, largest item shown at 4.6 s | score 0.91, 3.4 s |
| Homepage (Arabic) | score 0.84, 4.5 s | score 0.90, 3.6 s |

What's left is not the photos: on a real device the page is drawn about 1 second in. Lighthouse's slow-phone simulation counts the time the page's interactive code needs to start up, which is what still keeps the "largest item" figure above 3 seconds.

All of the above is checked automatically — see `tests/e2e/performance.spec.ts` in [testing.md](./testing.md).

## The photo files, and what each one is

All in `public/images/`. The names say what the photo shows, so they're easy to find and to swap.

| File | What it shows | Where it's used |
|---|---|---|
| `abu-dhabi-trophy-presentation.jpg` (portrait) | Jockey in blue silks and the winning team holding up trophy plates at the presentation in Abu Dhabi | Home About section (large photo) |
| `chestnut-racehorse-gallop.jpg` | A chestnut racehorse and its jockey galloping on the turf | Home About section (small photo) |
| `al-leith-thunder-jebel-ali.jpeg` | Al Leith Thunder and Richard Mullen at Jebel Ali | His win card (Achievements, Featured Wins, News) |
| `vercors-meydan.jpeg` | Vercors and Silvestre De Sousa at Meydan | His win card |
| `antrim-newcastle.jpg` | A grey horse and jockey in blue winning a close finish on a dirt track (Jebel Ali) | Antrim's Newcastle win card |
| `miss-yechance-catterick.jpg` | A chestnut racehorse with a white blaze in front of the field (cropped 3:2) | Her Catterick win card |
| `dirt-track-close-finish.jpg` | Two jockeys racing neck and neck on a dirt track | The "Visit the stables" image on the home Contact section and the Contact page |
| `al-laith-al-ain.jpg` | Al Laith and Richard Mullen winning at Al Ain under the lights | His Al Ain win card; About page "What the stable does" |
| `buraak-casablanca-anfa.jpg` | Buraak and Mohcine Lafram winning on the sand at Casablanca-Anfa, in front of the UAE Moroccan Festival board (1000 × 636, 260 KB) | Buraak's UAE President Cup win card (Featured Wins, Achievements, News) |
| `miss-yechance-dp-world-express.jpg` | A chestnut racehorse with a white blaze and a jockey in navy leading a field on the turf (cropped 3:2) | Her DP World Express Handicap win card |
| `antrim-meydan.jpg` | Antrim and Sam James racing at Meydan under the lights | His win card |
| `miss-yechance-york.jpg` | Miss Yechance, jockey Jack Nicholls and two men in the winner's enclosure at York (cropped) | Her York win card |
| `al-laith-uae-president-cup.jpeg` | Al Laith and Richard Mullen at the UAE President Cup, Abu Dhabi | His win card; Laith's Strasbourg win card for now (a stand-in until that race's photo arrives) |
| `miss-yechance-prix-de-labbaye-presentation.jpg`, `…-return.jpg` | Miss Yechance's team and Jack Nicholls in the winner's enclosure | The Prix de l'Abbaye and Newbury win cards |
| `public/leith-jumping/*.jpg` (8 photos) | The owner's show-jumping photos, with the Al Leith crest in the corner | Leith Jumping section (`libyan-crest`, `head-on` and `crest-banner` shown, 5 spare) |
| `racing.jpg`, `trainer.jpg`, `champ.jpg` (and `…Mobile.jpg`) | Galloping at sunrise, grooming in the stable, jockey with winning horse and trophy | Hero slideshow only (stand-ins until the owner's hero photos arrive; every win now has its own photo) |
| `member/antonio-cintra.jpg` (and the other portraits in `public/member/`) | The team portraits | Team |
