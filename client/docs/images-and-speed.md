# Images & page speed

[← back to the guide](./README.md)

How the site keeps its photos fast, and what to do when adding new ones.

## What happens to a photo

The original photos live in `public/images/` (one folder per purpose — see the table at the end). Visitors never download those files directly: Next.js (the framework the site is built on) makes a smaller copy at the exact width each screen needs and in a modern format (AVIF, or WebP for older browsers). A phone gets a phone-sized copy; a big desktop screen gets a bigger one. While a photo loads, a soft blurred preview stands in for it.

## Keeping the originals light

The originals were straight from the camera/generator at 2.3–3.6 MB each (24 MB in total). They have been re-saved at the same size (2752 px on the long side — enough for sharp screens) at high quality, which brought them to about 0.4–0.8 MB each (5.2 MB in total) with no visible difference. Smaller originals make the site build faster and make the very first resize of each photo quicker. The two About-section photos (`abu-dhabi-trophy-presentation.jpg` and `chestnut-racehorse-gallop.jpg`) were later re-saved the same way, from 2.8 MB and 2.4 MB down to about 0.75 MB and 0.6 MB, so every original in the site is now under 1 MB.

A check of every page in a browser, on a computer and on a phone, found no broken photos, none missing a description, and none downloaded smaller than shown (blurry) or much larger than needed. Each photo carries a size hint that matches how wide it is shown, so the browser picks the right copy.

**When adding a photo:** keep it around 2752 px on its long side and under ~1 MB. Any image editor's "export for web" at quality 80–85 does this.

The site logo (`public/leith-logo.png`) is never shown wider than 96 px, so the file is 384 px wide (enough for very sharp phone screens) and about 20 KB instead of 177 KB.

**Trainer photos** (`public/images/team/`) are the exception: they are small portraits, already cropped to the Team card's shape and saved at about 15–45 KB each, so there is nothing more to shrink. Don't enlarge a small photo — the extra size adds weight but no sharpness.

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

**Contact page:** the form's checking rules (the validation library, about 85 KB) used to load with the page even though nothing is checked until the visitor presses Send. They now load at that moment, which took the page from 0.83 to 0.86–0.87.

All of the above is checked automatically — see `tests/e2e/performance.spec.ts` in [testing.md](./testing.md).

## The photo files, and what each one is

Every photo lives under `public/images/`, in one folder per purpose, so you can find and swap a photo without searching:

| Folder | What's in it | Listed in |
|---|---|---|
| `public/images/hero/` | The three homepage hero photos, each with a `-mobile` (tall) version | `src/components/home/Hero.tsx` |
| `public/images/wins/` | One owner's photo per win (named horse + racecourse) | `src/lib/achievement-photos.ts` |
| `public/images/stable/` | Stable photos used in sections (About, Contact) | The page or section that shows them |
| `public/images/team/` | The team portraits (named after the person) | `src/lib/team.ts` |
| `public/images/leith-jumping/` | The show-jumping photos | `src/lib/leith-jumping.ts` |

Outside `public/images/` are only the files the site serves by address: the crest (`public/leith-logo.png`), the app icons (`public/icon-192.png`, `public/icon-512.png`) and the country flags for the phone-number picker (`public/flags/`).

All names are lower case with hyphens and say what the photo shows.

| File | What it shows | Where it's used |
|---|---|---|
| `stable/abu-dhabi-trophy-presentation.jpg` (portrait) | Jockey in blue silks and the winning team holding up trophy plates at the presentation in Abu Dhabi | Home About section (large photo); About page "Who they are" |
| `stable/chestnut-racehorse-gallop.jpg` | A chestnut racehorse and its jockey galloping on the turf | Home About section (small photo); About page "Work with the stable" |
| `stable/dirt-track-close-finish.jpg` | Two jockeys racing neck and neck on a dirt track | The "Visit the stables" image on the home Contact section and the Contact page |
| `wins/al-leith-thunder-jebel-ali.jpeg` | Al Leith Thunder and Richard Mullen at Jebel Ali | His win card (Achievements, Featured Wins, News) |
| `wins/vercors-meydan.jpeg` | Vercors and Silvestre De Sousa at Meydan | His win card; the Calendar section; the Achievements header |
| `wins/miss-yechance-catterick.jpg` | A chestnut racehorse with a white blaze in front of the field (cropped 3:2) | Her Catterick win card |
| `wins/al-laith-al-ain.jpg` | Al Laith and Richard Mullen winning at Al Ain under the lights | His Al Ain win card; the Achievements header; About page "What the stable does" |
| `wins/buraak-casablanca-anfa.jpg` | Buraak and Mohcine Lafram winning on the sand at Casablanca-Anfa, in front of the UAE Moroccan Festival board (1000 × 636, 260 KB) | Buraak's UAE President Cup win card (Featured Wins, Achievements, News) |
| `wins/miss-yechance-dp-world-express.jpg` | The winner's enclosure at night: a chestnut racehorse with a white blaze, its jockey in blue silks and a pink helmet, and a group of smiling people, with a DP World number 15 bib (cropped 3:2) | Her DP World Express Handicap win card |
| `wins/antrim-meydan-night-race.jpeg` | A chestnut horse and jockey in blue silks and a blue helmet racing on dirt at night, Dubai Racing Club rail behind | Both Antrim win cards (Newcastle and Meydan); About page "What the stable does" |
| `wins/miss-yechance-york.jpg` | Miss Yechance, jockey Jack Nicholls and two men in the winner's enclosure at York (cropped) | Her York win card; About page "What the stable does" |
| `wins/laith-strasbourg.jpeg` | Laith winning the Prix Alsace Lait (Prix du Rhin) at Strasbourg | His win card |
| `wins/spareo-prix-mushrae-presentation.jpg` | The jockey in blue silks and two others holding up trophies, a fourth person applauding, in front of the Prix Mushrae board at Toulouse (dated 01.11.2026) | The News only: homepage story, News page lead and index (not the win card) |
| `wins/karama-al-leith-marseille.jpg` | Karama Al Leith and jockey Antonio Orani, in blue, holding off a rival in orange on the all-weather track at Marseille under the lights | Her win card (1600 × 1068) |
| `wins/karama-al-leith-marseille-parade.jpg` | Karama Al Leith, number 5, with Antonio Orani in blue silks, led by a groom on the sand at Marseille | The News only: homepage story, News page lead and index (1600 × 1230) |
| `wins/majd-al-leith-meydan.jpg` | Majd Al Leith, number 10, and jockey Daniel Tudhope, in blue silks and a green cap, galloping on the dirt at Meydan under the lights | His win card (1600 × 1066, focus point 90% for the tall homepage frame) |
| `wins/mossoul-abu-dhabi.jpg` | Mossoul, number 4, and jockey Daniel Tudhope, in blue and white silks, galloping on the turf in front of the Abu Dhabi Turf Club board | His win card (1600 × 1066, focus point 45%) |
| `wins/ezz-al-leith-southwell.jpg` | Ezz Al Leith and his jockey, in black silks and a red cap, cantering on an all-weather track under the lights | His win card (1530 × 1028, focus point 45%) |
| `wins/al-leith-warrior-jebel-ali.jpg` | Al Leith Warrior, number 1, and jockey Daniel Tudhope, in blue and white silks, galloping on the dirt at Jebel Ali just ahead of a rival | His win card (1600 × 1066, focus point 40%) |
| `wins/al-laith-uae-breeders-cup-2026.jpg` | Al Laith, a grey horse in a red hood, and jockey Connor Beasley, in blue silks, walking back after the race with a groom wearing the Abu Dhabi Turf Club number 4 bib | His 2026 win card (1280 × 853, cropped to 3:2 from the owner's portrait photo, focus point 53%) |
| `wins/ezz-al-leith-chelmsford.jpg` | Ezz Al Leith, number 1, and his jockey, in navy and silver silks and a pink helmet, galloping on the all-weather track at night with spectators behind the rail | His Chelmsford win card (1600 × 1280, 350 KB, focus point 70%) |
| `wins/al-leith-shadow-meydan.jpg` | Al Leith Shadow, number 1, and jockey Daniel Tudhope, in blue and grey silks, galloping on the dirt at Meydan in front of the Longines clock and the big blue timing board | His win card (1600 × 1066, focus point 68%) |
| `wins/majd-al-leith-meydan-timing-board.jpg` | Majd Al Leith, number 10, and Daniel Tudhope galloping on the dirt at Meydan, in front of the big blue timing board | The News only: homepage story, News page lead and index (1600 × 1068) |
| `wins/spareo-toulouse.jpg` | Spareo (grey, number 1) and jockey Guillaume Guedj-Gay, in blue, winning the Prix Mushrae at Toulouse with a rival chasing | His win card (1488 × 1048, focus point 25% for the tall homepage frame) |
| `wins/al-laith-uae-president-cup.jpeg` | Al Laith and Richard Mullen at the UAE President Cup, Abu Dhabi | His win card; the Calendar section |
| `wins/miss-yechance-prix-de-labbaye-presentation.jpg`, `…-return.jpg` | Miss Yechance's team and Jack Nicholls in the winner's enclosure | The Prix de l'Abbaye and Newbury win cards; About page intro |
| `leith-jumping/*.jpg` (8 photos) | The owner's show-jumping photos, with the Al Leith crest in the corner | Leith Jumping section and page; About page "What the stable does" |
| `hero/prix-de-l-abbaye-longchamp-2026-winners-circle.jpg`, `hero/uae-president-cup-morocco-podium.jpg`, `hero/abu-dhabi-trophy-presentation-night.jpeg` | Slides 1, 2, 3: winners circle at Longchamp 2026, UAE President Cup podium in Morocco, night trophy presentation in Abu Dhabi | Hero slideshow, wide (desktop) screens; each has a `-mobile` tall version for phones (slide 2's wide image is the owner's photo of the same podium at 2752×1536; its `-mobile` version is the owner's tall photo with the patterned strip at the top cut off) |
| `team/antonio-cintra.jpg` (and the other portraits) | The team portraits | Team section and Team page |
