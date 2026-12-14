# The homepage

[← back to the guide](./README.md)

**File:** `src/app/[locale]/page.tsx`
**Web address:** `/` (English, the bare address `al-leithracing.com`) or `/ar`

The homepage is currently the only page on the site with real content. It's made of seven pieces, stacked top to bottom:

## 1. The hero slideshow

**File:** `src/components/home/Hero.tsx`

This is the big, full-width image area at the top of the homepage with a headline, a short description, and two buttons ("Our story", which opens the [About page](./about-page.md), then "View race calendar"). "Our story" comes first on purpose: the first link on the homepage tells search engines which page matters most, and when it was the calendar, Google showed the Calendar page for a search of the name (see [seo-and-metadata.md](./seo-and-metadata.md)). It automatically cycles through three photos every 4.5 seconds:

1. **Racing** — horses on the track
2. **Trainer** — training/care
3. **Champion** — a winning moment

Each photo has its own small label ("On the track", "In the stables", "In the winner's circle"), its own headline, and its own short description — these change as the photo rotates. One thing stays fixed no matter which photo is showing: a row of small flags reading **Libya · UAE · United Kingdom · France** (Libya always first), just above the headline — the three countries the stable actually competes in (verified against real race results — see [the entry below](#a-note-on-the-country-badge) for sourcing). The three flags are drawn directly in code (`src/components/shared/Flags.tsx`), not image files, so they stay crisp at any size.

Underneath the photo, there's a thin progress bar that fills up and a row of numbered dots — visitors can click any dot to jump straight to that slide instead of waiting for it to auto-advance.

A few thoughtful details worth knowing about:
- If someone's device is set to reduce motion (an accessibility setting for people sensitive to animation), the slideshow stops auto-advancing — it still shows a photo, it just doesn't change on its own.
- On phones, taller/narrower versions of each photo are shown instead of the wide desktop versions, so the important part of each image isn't cropped out awkwardly.
- Photos aren't all loaded at once — only the one currently showing and the next one in line are loaded, to keep the page fast.

### A note on the country badge

The UAE / United Kingdom / France flags aren't guesswork — they're based on real, verifiable race results: a Group 1 win at ParisLongchamp (France), horses trained in North Yorkshire, England (UK), and a return to Dubai (UAE) mentioned by the trainer. Sourced from Thoroughbred Daily News, Racing TV, and Racing Post coverage (2026-10-05 research). If the stable's footprint ever changes, this is the one place to update it (plus the matching marquee list below).

## 2. The marquee (scrolling text)

**File:** `src/components/shared/Marquee.tsx`

**The flags:** each racecourse in the "Where we compete" strip has the flag of its country in front of its name — the UAE for Meydan, Jebel Ali, Abu Dhabi and Al Ain, France for ParisLongchamp, and the UK for Newbury and Beverley. The flag is only decoration for screen readers (the name already says the country). The countries are listed in `src/lib/racecourses.ts`, in the same order as the names in the translation files, so **when a racecourse is added, add its country there too**. The same strip on the [About page](./about-page.md) has the flags, and so does the [Calendar page](./calendar-page.md)'s race-day strip (each race day gets the flag of its racecourse's country).

This is the strip of text that continuously scrolls sideways underneath the hero. It lists the actual racecourses the stable competes at, grouped by country — Meydan, Jebel Ali, Abu Dhabi, and Al Ain in the UAE; ParisLongchamp in France; Newbury and Beverley in the UK — scrolling in a seamless loop. In English it scrolls left; in Arabic it automatically scrolls right instead, matching the right-to-left reading direction (see [translations.md](./translations.md)). In Arabic, the UAE racecourses are shown with their real Arabic names (e.g. ميدان, العين) rather than transliterated English, since those are their actual names.

If someone's device is set to reduce motion, the marquee stops moving and just sits still instead of scrolling.

## 3. Featured Wins

**Files:** `src/components/home/Achievements.tsx` (the section wrapper) and `src/components/home/AchievementsRoadmap.tsx` (the two columns, the winding path, and the knight)

This is the "Featured Wins" section near the bottom of the homepage. At the very top sits its own header row — the "Featured Wins" heading, a short intro line, and a "View all achievements" button that opens the [Achievements page](./achievements-page.md) — separate from the two columns below it. Each win card stays hidden until the knight badge reaches that win's dot on the path (the "finish line" for that win) — at that exact moment the card fades in (its text a beat later) and the big photo on the left swaps to that win's picture, so the two always change together, instead of everything appearing at once. Below the header, on tablet/desktop screens, there are two columns:

- **Left column:** one big photo. It's "sticky" — as a visitor scrolls down through the wins on the right, the photo stays pinned in place, the way a sticky note stays put on a page while you flip through it. The photo fades to a different picture to match whichever win is currently being read, so each win has its own image. For now the pictures are borrowed from the hero slideshow (racing, trainer, champion) until real photos of each win are available. On phones there's only room for one column, so each win shows its own photo at the top of its box instead.
- **Right column:** the actual wins, listed newest first (so the most recent, biggest news is the first thing a visitor reads). Each win sits in its own framed card — a soft tinted background (not white) with a deep burgundy-red border and a second, finer red line just inside it, like a printed race card; the border turns fully solid red while it's the win being read. It shows the country flag, category (e.g. "Group 1 · France"), the horse's name, the race and venue, a short write-up, and the date (with a small "No. 01" number in the corner).

The wins are connected by a dotted line that winds side to side like a snake (not a straight line) — like a trail on a map — with a dot marking each win; the line turns solid behind the knight as it travels (the solid stretch is simply the path cut off at the knight's height, so it can never run ahead of the knight — on any phone or browser, and even right after the page re-measures itself as photos load; nothing is solid until the knight has set off. The knight eases after your scroll rather than snapping to it, and the cards and solid line follow the knight), and each dot fills in once the knight passes it — navy in light mode, old-money white in dark mode, the same as on the Achievements page. A circular badge with a chess-knight icon (a nod to "horse" — the chess knight piece is shaped like a horse's head) travels along that winding path as the visitor scrolls, turning to face the way the path is heading and leaning into each bend, so it always shows roughly how far through the season's wins they've scrolled.

The path and knight were taken out for a day in November 2026 by mistake and put back at the owner's request.

The wins shown here are chosen by a rule from the full list of Al Leith Racing results in `src/lib/achievements.ts` (see [achievements-data.md](./achievements-data.md)): **every Group race win, plus the three newest wins**, newest first (owner's choice, 30 November 2026, to keep the section short to scroll). Right now that is seven:
1. **Al Laith** — UAE Breeders' Cup for Arabian Purebreds, Abu Dhabi, 12 December 2026
2. **Al Leith Shadow** — ARN, Meydan, 4 December 2026
3. **Al Leith Warrior** — The Ghaf Tree Stakes, Jebel Ali, 28 November 2026
4. **Spareo** — Group 3 Prix Mushrae, Toulouse, 1 November 2026
5. **Miss Yechance** — Group 1 Prix de l'Abbaye, ParisLongchamp, 4 October 2026
6. **Miss Yechance** — Group 3 World Trophy, Newbury, 19 September 2026
7. **Buraak** — Group 3 UAE President Cup, Casablanca-Anfa, 19 September 2026

The dates are written out by the site itself in each language (from the date stored in the data file), not typed by hand.

If someone's device is set to reduce motion, the knight badge stops travelling along the path and just sits at the start of it instead, the photo swaps instantly instead of fading, and the wins appear immediately instead of fading in — the dotted path and the win cards are unaffected.

## 4. The About section

**Files:** `src/components/home/About.tsx` and `src/components/shared/Reveal.tsx` (a small helper that fades things in as they scroll into view) and `src/components/shared/CountUp.tsx` (the number that counts up from 0)

The "About us" part of the homepage, laid out as a magazine-style spread:

- **Left:** a small italic "About Al Leith Racing" label, a large headline ("A Libyan stable, from Libya to the UAE, the UK and France."), two short paragraphs, and an "Our story" button that opens the [About page](./about-page.md).
- **Under the "Our story" button:** one line in italic under a thin red line — "A global presence, with horse racing across the world and countless victories in different countries!" (the owner's own wording, in place of the four number tiles; it is `about.tagline` in the translation files).
- **Right:** one large portrait photo — the jockey in blue silks and the winning team holding up trophy plates at the presentation at Abu Dhabi (`abu-dhabi-trophy-presentation.jpg`) — framed by a thin burgundy line offset behind it (the same red-framed look as the win cards), with a smaller second photo — a chestnut racehorse and its jockey galloping on the turf (`chestnut-racehorse-gallop.jpg`) — overlapping its corner (hidden on phones). The caption on the big photo reads "The trophy presentation at Abu Dhabi".

**Where the words come from:** everything in the two paragraphs is checked against public sources (October 2026). The stable is Libyan-owned and races as "Al Leith Racing" in the UAE and "Al Leith Racing Club" in Europe (Emirates Racing Authority, France Galop). The quote is from the stable's racing manager, Dr Ahmed Saleh Ali Al Ansari, after the Prix de l'Abbaye (Thoroughbred Daily News). The AED 2,280,470 in UAE prize money is the Emirates Racing Authority's figure to 12 December 2026 (also on the Achievements page; see [achievements-data.md](./achievements-data.md) for how it is made up) and is marked "as of 12 December 2026" because it changes with every race. The text sticks to facts — no opinions like "biggest win".

Each block (text and photos) fades in softly the first time it scrolls into view; with reduce-motion turned on they simply appear.

## 5. The team section

**Files:** `src/components/home/Team.tsx` (the cards), `src/components/home/TeamRail.tsx` (the sideways row, arrows and progress line)

A "Meet the team" section that is **one sideways-scrolling row** — the cards never wrap onto a second line, so the team can grow to as many people as needed. Right now it holds fourteen people, starting with Karl Burke (UK), then the UAE group — Antonio Cintra and Julio Olascoaga, Doug Watson, Ahmad Bin Harmash, Ibrahim Al Hadhrami, Ahmed Al Mehairbi and Tahnon Helal Alalawi — and finally the France group — Damien de Watrigant, François Monfort, Jérôme Reynier, Thomas Fourcy, Xavier Thomas-Demeaulte, and Gianluca Bietolini. Each card is numbered (01, 02, …) and has the same framed look as the win cards (soft tinted background, thin burgundy border, a burgundy line that draws across the bottom on hover), a portrait photo, the person's role, name, and a short note naming the Al Leith Racing horses they train (and, where it can be checked, a result). Names are given in full (not initials) so people can be found by search engines and AI answers. Ahmed Al Mehairbi shows initials on a navy panel marked "Photo coming soon" until his photo arrives.

**Fact-checked.** The notes were checked against public race records (Racing Post, Timeform, France Galop, Emirates Racing Authority, press releases) in October 2026: Miss Yechance (Burke), Vercors (Cintra & Olascoaga), Al Laith (Ahmed Al Mehairbi) and Gianluca Bietolini's base at Maisons-Laffitte are confirmed. Horse lists for the other trainers come from the owner's own list. **One thing to double-check:** the owner has confirmed that Ahmed Al Mehairbi and "Musabbeh Al Mheiri" (the name an older version of the site used) are the same person, so the Al Leith Thunder win in Featured Wins credits Ahmed Al Mehairbi. Public result sheets for that race (15 March 2026) list the trainer as "M. Al Mheiri", and the Emirates Racing Authority shows separate trainer profiles for the two names — if the site should match those records exactly, that line is the one to change.

**The trainer photos** live in `public/images/team/` (one file per person, named exactly after them — `doug-watson.jpg`, `gianluca-bietolini.jpg` — with accents dropped, so `François Monfort` is `francois-monfort.jpg`; Ahmed Al Mehairbi has no photo). Each was cropped to the card's 4:5 portrait shape, centred on the face, and re-saved as a small JPEG (about 630 KB for all thirteen photographed trainers). The originals were small or medium-resolution, so they were not enlarged — a larger, sharper photo can simply replace the file with the same name. Antonio Cintra's older wide photo in `public/images/` is no longer used anywhere (the sample news story that used it was removed); Julio Olascoaga's older wide photo was no longer used anywhere and has been deleted.

Above the row sits a thin progress line (it fills in as you scroll) with two arrow buttons: the left one is greyed out at the start and the right one at the end. On a phone or trackpad you simply swipe; with a mouse you can click and drag the row sideways, and it keeps gliding a little when you let go. The next card always peeks in from the edge so it's clear there is more, and the cards settle gently into place without fighting the scroll. Swiping past either end never triggers the browser's back/forward gesture, and the progress line follows your finger exactly. Dragging never counts as clicking a card. The row can also be scrolled with the keyboard (click it or tab to it, then use the arrow keys), and in Arabic everything is mirrored (it starts on the right and the arrows still move forward). With "reduce motion" on, the arrows jump instead of gliding. A "View the team" button opens the [Team page](./team-page.md), and clicking a person's name opens the Team page at that person.

**To add a person:** add their key to the team list (and their photo, if they have one) in `src/app/[locale]/page.tsx` and their name, role, note and photo description to both message files (`messages/en.json`, `messages/ar.json`). The number and the card appear automatically. The scrolling itself lives in `src/components/home/TeamRail.tsx`.

**Still to come:** the roles are simply "Trainer" plus country, and Ahmed Al Mehairbi has no photo — his card shows his initials over the crest rather than any "coming soon" note. Not yet confirmed: whether every horse on the owner's list is registered in the Al Leith Racing name.

## 6. The partners strip (sample sponsors)

**File:** `src/components/home/Sponsors.tsx`

A second scrolling strip, sitting between the About section and the Team section. It works like the racecourse marquee above — it glides sideways in a seamless loop (left in English, right in Arabic, still when someone has reduce-motion on) — but is styled as a row of partner "wordmarks": names in spaced-out capital serif letters separated by small red diamonds, framed by thin red lines above and below, with an italic "Our partners" label.

**What's placeholder:** the eight names (Meydan Feeds, Gulf Equine Health, Longchamp Saddlery, Desert Gate Logistics, Crescent Veterinary, Northern Stud Supplies, Falcon Transport, Regal Farrier Co.) are made-up samples. Replace them in the translation files (`messages/en.json` and `ar.json`, under `sponsors`) when the real sponsors are known; if sponsors send logo files, the names can be swapped for images.

## 7. The upcoming races calendar

**Files:** `src/components/calendar/RaceCalendar.tsx` (heading and photos), `src/components/calendar/RaceCalendarBoard.tsx` (the date strip, the month list and the calendar grid), `src/components/calendar/venue-styles.ts` (colours), `src/lib/race-calendar.ts` (the race days and their races)

The same section also appears on the [Calendar page](./calendar-page.md), without the "View race calendar" button and showing one race day at a time (`oneDayAtATime`); here on the homepage it shows the whole month. It shows the next race days in the UAE and the races on each. It's laid out like a modern racing calendar:

- **Header:** an italic "On the calendar" label, the "Upcoming races" heading, "The next race days in the UAE. Pick a day to see its races.", the "View race calendar" button, and two of the owner's photos layered beside it (Vercors at Meydan and Al Laith at Abu Dhabi, the two racecourses with the most race days here). The photos sit in a box that keeps a 5:3 shape at every width, so on phones and tablets they always stay above the date cards and never cover them; on a computer they line up with the top of the heading.
- **Date strip:** a row of small date cards (swipeable on phones), one per race day — racecourse with its colour dot, weekday + date (e.g. "Thu 12 Nov"), and a small tag with the best class run that day ("Group 1", "Group 3", "Listed"). Each card has a thin coloured edge in its racecourse's colour. Picking a card opens that month and highlights the race day in the list.
- **Left — the month's race days:** a navy bar reading "NOVEMBER 2026 · 3 RACE DAYS", then one block per race day: a boxed date, the racecourse's full name (for example "Abu Dhabi Turf Club") with its colour dot, the full date ("Thursday 12 November 2026"), and under "Raceday information" each race with its name (or "Race 2" when it has none) and one line of facts: breed • class • ages • distance • surface • prize, for example "Purebred Arabian • Group 3 • For 4YO+ • 2,200m • Turf • AED 111,000". Group and Listed races are in bold.
- **Right — season calendar:** a month grid with arrows to move between months. Race days are filled in the racecourse's colour; picking one highlights (and scrolls to) that race day. Underneath, the legend: the five UAE racecourses (Meydan, Jebel Ali, Abu Dhabi, Al Ain, Sharjah) and the two marks (Major race, filled; Trial race, outlined).

**What happens on click:** nothing in this section leaves the site. The "View race calendar" button opens the site's own [Calendar page](./calendar-page.md); date cards and grid days only change what the section shows.

Everything fades in as it scrolls into view (and simply appears with reduce-motion on). Dates and numbers are shown in the visitor's language (Arabic gets Arabic month names and a mirrored grid). Race names keep their official English spelling in both languages; the facts line is translated.

**Where the data comes from:** the race days the stable gave from the UAE racing calendar (7 race days from 12 November to 18 December 2026: Abu Dhabi, Meydan and Al Ain), kept in `src/lib/race-calendar.ts`. Each race day has its date, racecourse and races (name or number, breed, class and handicap band, ages, distance in metres, turf or dirt, prize in dirhams). The words for breeds, classes, ages and so on are under `calendar.details` in the translation files. Race days that have passed when the site is built are left out, and the homepage and Calendar rebuild themselves once a day (`revalidate`), so a race day drops off the day after it is run without a redeploy; and add new race days to the same list as they are published.

## 7b. Leith Jumping

**File:** `src/components/home/LeithJumping.tsx`, copy under `leithJumping` in `messages/en.json` and `ar.json`

A full-width band right **below the Team section** ("Meet the team") and above the race calendar, in the same navy as the footer (in light and dark mode alike).

**How it behaves:** when the section reaches the screen it **pins**: the left column — the italic "Introducing" label, "Leith Jumping" in large type, a short introduction, a **"View Leith Jumping"** button and a "01 / 03" counter with three little progress bars — stays exactly where it is, while you keep scrolling. The right column shows **three photos that change one after another, sliding sideways** (like a horizontal strip) as you scroll: each photo rests for a moment, then glides across to the next, and the counter and bars follow. After the third photo the page carries on down as normal. On a phone the text stays pinned on top and the photos change below it.

**Smoothness:** the strip eases after your scroll rather than snapping to it, with timing that is the same on a 60 Hz phone and a 120 Hz screen; the photos are loaded a little before the section arrives, so none pops in while sliding. Screen readers are told "Photo 2 of 3" as it changes.

**With "reduce motion" on:** nothing is pinned or animated. It is a normal section and the three photos are a row the visitor can swipe or scroll sideways.

The button shows the "We're building this — check back soon." pop-up and stays on the page, because the Leith Jumping page isn't built yet. When it is, swap the button for a link to it (and add its address to `src/lib/live-routes.ts`).

**The photos** are the owner's show-jumping photos, kept in their own folder, `public/images/leith-jumping/` (JPEG, 1600 px wide, optimized). The section shows three of them, in this order — `libyan-crest.jpg`, `head-on.jpg` (portrait) and `crest-banner.jpg` — and five more are ready to use: `akarem.jpg`, `butterfly.jpg`, `crowd.jpg`, `turning.jpg` and `yellow-oxer.jpg`. To change which are shown, edit the three imports at the top of `src/app/[locale]/page.tsx` and their descriptions under `leithJumping.slides` in the translation files. (Next.js still re-sizes each one for the visitor's screen and serves it as AVIF or WebP, so the file size here only affects the project, not the visitor.)

**The introduction** ("Leith Jumping takes the Al Leith Racing name into show jumping.") says only what the photos and the name show. Replace `leithJumping.text` with a fuller description (what it is, since when, who rides) when those facts are supplied.

## 8. The news section

**Files:** `src/components/home/News.tsx`, `src/lib/race-days.ts`, copy under `news` in `messages/en.json` and `ar.json`

Headed "Latest news": the four latest race reports — one large, three smaller — each built from a confirmed win (headline such as "Miss Yechance wins at ParisLongchamp", the date, and for the large one the result note). Clicking a story opens its report on the [News page](./news-page.md) (a story uses the win's `newsPhoto` when it has one, e.g. Spareo's trophy photo, Karama Al Leith's parade photo or Majd Al Leith's timing-board photo); "View all news" opens the whole page.

**Where the data comes from:** the confirmed wins list, the same as the News page. (This section used to show made-up sample stories; they have been removed.)

## 9. The contact section

**Files:** `src/components/home/Contact.tsx`, `src/components/layout/WhatsAppButton.tsx` (the shared WhatsApp pop-up), `src/lib/contact.ts` (the phone number, the email address and the social profile addresses), copy under `contact` in `messages/en.json` and `ar.json`

The last section of the homepage, headed "Talk to the stable". Two halves:

- **Left — ways to reach us:** a framed **WhatsApp** card, and under it the three social profiles side by side — **Instagram** (@alleithracing), **TikTok** (@.al.laith.stables) and **Facebook** — each a small card that opens the profile in a new tab (stacked one per line on a phone). The **WhatsApp** card shows the number (+971 55 734 7459) and opens the same themed "Chat on WhatsApp?" pop-up as the floating green button (never a browser alert) — "Open WhatsApp" then opens the chat in a new tab. Under the cards, a small line says the stable usually replies within a day.
- **Right — "Visit the stables":** a framed photo of the stables with a short invitation and a "Contact page" button that opens the real [Contact page](./contact-page.md).

The message form lives on the Contact page, not here — see [contact-page.md](./contact-page.md).

On a phone the two halves stack (cards first, photo below). The section fades in as it scrolls into view (instantly with reduce-motion), and mirrors for Arabic.

**What's placeholder:** the "usually reply within a day" line and the visit invitation text are drafts — change them in the translation files (`contact`) if the stable wants different wording.
