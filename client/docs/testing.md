# Testing — how we check nothing broke

[← back to the guide](./README.md)

Before any visible change to the site is considered finished, two automatic checks have to pass. Both are required — not optional.

## 1. Playwright (behavior testing)

**Settings file:** `playwright.config.ts`
**Test files:** `tests/e2e/`

This is an automated robot that opens the actual site in a real browser and clicks around it, the way a visitor would — checking that buttons work, menus open, links go to the right place, text shows up correctly in both languages, and that nothing visually breaks on a phone screen.

Current test files and what they check:

| File | What it checks |
|---|---|
| `header.spec.ts` | Menu links (coming-soon message for unfinished pages), language switch, dark mode toggle, the search dialog (opens on the latest race reports, finds pages as you type, says when nothing matches, Enter, Arabic), the header logo's light backing in dark mode, scroll behavior |
| `search.spec.ts` / `search.mobile.spec.ts` | The site search — the list is fetched only when search is opened; horses, races, trainers and stable horses are found and each opens the right spot on the right page; highlighted words and the result count; accents optional; arrow keys and Enter; Arabic with Arabic or English names; fits phones |
| `cookie-banner.spec.ts` / `cookie-banner.mobile.spec.ts` | The cookie banner — asked once after the starting gate, accept all / essential only / customize and save, remembered, reopened from the footer, Escape only when reopened, doesn't block links, Arabic, fits phones (every other spec starts with the banner already answered) |
| `leith-jumping-page.spec.ts` / `leith-jumping-page.mobile.spec.ts` | The Leith Jumping page — one heading and the real sentence, the three-photo collage starting below the header, with no highlight or glowing blobs, the marquee, the menu order (About, Team, Leith Jumping, Achievements, …), the eight photographs with descriptions, the full-screen viewer (previous/next, arrow keys, wrapping, Escape, close), structured data, menu and footer links, the homepage button, Arabic with mirrored arrows, fits phones |
| `same-page-scroll.spec.ts` / `same-page-scroll.mobile.spec.ts` | Pressing the link to the page you are already on scrolls it to the top — on every page (homepage logo, menu or footer link elsewhere), in Arabic, with reduced motion, from the phone menu; no opening animation; "#section" links still go to their spot; a spot in the address is dropped |
| `legal-pages.spec.ts` | The Terms, Privacy and Cookies pages — complete (every section has a heading and text), no placeholder text, the real contact address, the side list of sections jumps to each one and highlights the section being read (old-money red on the light page, old-money white on the dark page, in both languages), the footer links open them, structured data, what the Privacy Policy says about the contact form and trackers, the Cookies Policy table matching what the site really saves, the banner's policy link, Arabic right to left |
| `seo.spec.ts` | Search and sharing — every page in both languages has a title, a real description (and no two pages share one), one main heading, a canonical address, links to its translation and to the English default, a share picture and large social card; every page is shared under its own title, description and address (not the homepage's) and names the brand only once in its title; both languages describe one organization with the same id; the share picture is a real 1200 × 630 PNG; the homepage description carries the real numbers and the homepage states who the stable is; legal pages are listed like any other page; no conflicting language header; nothing on screen at load is hidden and faded back in |
| `not-found.spec.ts` | The 404 page — 404 status, heading, header and footer kept, "don't list" instruction, missing pages inside a section, an address with no language, way home, Arabic |
| `win-seo.spec.ts` | The newest UAE win (Al Laith's 2026 UAE Breeders' Cup) as search engines and AI answers see it — in both languages, the race on Achievements and Calendar with its race type, place, own link and photo, the news article with its News photo, the live win and racecourse counts in the page descriptions, the sitemap's last-changed dates, and search finding him by horse or race |
| `seo-files.spec.ts` | `robots.txt` and `sitemap.xml` — rules, every built page in each language with translations, legal pages included |
| `security-headers.spec.ts` | The [security headers](./security-headers.md) — sent with every page and file; no page in either language needs something they refuse; the thank-you confetti still runs; a script or a frame from another site is refused |
| `dark-mode.spec.ts` / `dark-mode.mobile.spec.ts` | Dark mode changes only the page background (same navy as the footer); cards, buttons, form fields, dialogs and the mobile menu stay light; buttons keep their hover colours; every piece of text on the homepage, Contact page and Arabic page has readable contrast |
| `team-section.spec.ts` / `team-section.mobile.spec.ts` | The Team row — numbered cards in one line that never wraps, the arrows and where they switch off, keyboard scrolling, mouse dragging (which isn't mistaken for a click), no back-swipe at the ends, a progress line that keeps up, coming-soon clicks, Arabic (mirrored), reduced motion, swipe on a phone with the next card peeking |
| `performance.spec.ts` | Speed and images — no fade on the first load, the first hero photo fetched first, lower photos wait until needed, hero photos arrive as small AVIF files, the logo file isn't oversized, and every browser/app icon has a white background |
| `page-transitions.spec.ts` | Moving between pages (Home ↔ Contact, both ways) cross-fades the old and new page content, the header stays still, the first load doesn't animate, and reduced motion swaps instantly |
| `hero.spec.ts` / `hero.mobile.spec.ts` | The homepage slideshow — correct images load, auto-advancing works, buttons link correctly. Tests that check the first slide stop the page clock first, so a slow load can't race the 4.5-second auto-advance |
| `marquee.spec.ts` | The scrolling text strips — direction, reduced motion, the flag of each racecourse's country (home, About, Calendar) and the small picture at the start of each Team, Achievements and News line |
| `achievements.mobile.spec.ts` | The homepage Featured Wins path on a phone — nothing solid before the knight sets off, and at every card the solid stretch ends exactly at the knight; no floating race facts on the Achievements page on a phone |
| `achievements.spec.ts` | The homepage Featured Wins — three cards (the three newest UAE wins, none of the Group wins abroad) newest first with Al Laith first, the heading sits above both columns, the big image stays pinned while scrolling, wins fade in on scroll (at once with reduced motion), the pinned photo changes per win, the path winds instead of running straight, the knight marker tracks scroll progress (and stays still with reduced motion), photo focus points, links to the achievements page |
| `achievements-data.spec.ts` | The saved achievements list — every win has its English and Arabic words and a described photo, wins are in date order with a real date and a source, and any trainer named on a win is a real Team member |
| `about-section.spec.ts` | The About section — story, trainer photos, the tagline line, Arabic, fade-in on scroll (and none with reduced motion) |
| `about-page.spec.ts` | The About page — one main heading, the facts and quote, who the stable is and its five numbers, what it does, the milestones in date order, "Work with the stable" opening the contact form with the subject chosen, each country's numbers, the pinned country panel changing as you scroll, the signposts to Team and Achievements, the contact button, search-engine description and structured data, Arabic right to left |
| `team-page.spec.ts` | The Team page — countries in order, the pinned country navigation, the small pinned portrait that follows the scroll, the horse-name marquee, each trainer's role and note above their horses, a shared stable's single list, the horse lists and portraits (the horse-list tests are skipped while the list is hidden), links to a person, structured data, Arabic |
| `achievements-page.spec.ts` | The Achievements page — the totals, the roadmap with all 23 wins in date order, the first card (Ezz Al Leith) and its photo shown at once, a photo per win with the cards alternating sides, the knight crossing to the next card with the path turning solid behind it, the knight travelling and turning (still, with every card shown, under reduced motion), the floating race facts appearing only once the knight passes each dot, structured data, Arabic |
| `calendar-page.spec.ts` | The Calendar page — the lead about upcoming races, the marquee of upcoming race days, no season strip, no Previous events list, the wins band opening Achievements, one race day at a time, the upcoming races section, structured data with only upcoming races, Arabic, reduced motion |
| `news-page.spec.ts` / `news-page.mobile.spec.ts` | The News page — the headline marquee, the latest report with its photo, the 22 indexed reports in date order, a report with its own News photo (Majd Al Leith) showing it, the pinned photo and the soft-red highlight following the scroll (not the pointer), clicking a report glides it to the middle, the dark-page highlight, tapping does nothing on phones, links to a report, structured data, Arabic, reduced motion |
| `cursor.spec.ts` | Every link and button on every main page shows the pointing-hand cursor and nothing invisible sits on top of it, including after moving between pages |
| `inner-pages.mobile.spec.ts` | The About, Team and Achievements pages fit a phone screen in English and Arabic, and the Team page's country bar stays pinned on a phone |
| `whatsapp.spec.ts` / `whatsapp.mobile.spec.ts` | The floating WhatsApp button — on every page, opens the themed dialog (never a browser alert), right number, Cancel/Escape close it, Arabic, fits phones |
| `logo-scroll.spec.ts` | Clicking the logo (header or footer) on the homepage scrolls back to the top, in English and Arabic; on other pages it still goes home |
| `scroll-position.spec.ts` | Opening a page always starts at the top instantly (no sliding up from the bottom) |
| `sponsors.spec.ts` | The partners strip — sits between About and Team, scrolls the right way in each language, stands still with reduced motion |
| `no-placeholders.spec.ts` | Every page in both languages — no "coming soon", "sample", "lorem ipsum", "TODO" or "placeholder" text anywhere a visitor can read it |
| `layout.spec.ts` | Every page in both languages at the smallest phone (320px), a phone (390px), tablet (768px and 1024px) and desktop (1440px), each opened fresh: no sideways scrolling, the fixed header never covers the page heading, and no two pieces of visible text overlap (screen-reader-only text and decoration aside). Add a new page to its list when one is built |
| `header-smallest-phone.spec.ts` | At 320px the header shows the crest (no name), search, the light/dark switch and the menu, and both buttons work (English and Arabic); from 360px the name shows; at 320×568, 360×640, 375×667 and 390×844 the menu scrolls to its last item (the language switch) and its close button never covers the title |
| `calendar-section.spec.ts` | The upcoming-races calendar — the 7 real race days soonest first with each day's best class, each race's facts line (breed, class, ages, distance, surface, prize), unnamed races shown by number, working month arrows, date cards and grid days opening their month and highlighting the race day, only the header button is a link, the two photos, the full legend, Arabic |
| `calendar-photos-fit.spec.ts` | On the homepage and the Calendar page, the two photos beside "Upcoming races" stay above the date cards at 320, 390, 600, 768, 900, 1024 and 1440px |
| `leith-jumping-section.spec.ts` / `leith-jumping-section.mobile.spec.ts` | Leith Jumping — right below the team section, intro text, a photo column running to the screen edge (mirrored in Arabic), the footer's navy in both modes; the text stays pinned while three photos change sideways (counter and "Photo n of 3"); with reduced motion nothing is pinned and the photos are a swipeable row; the coming-soon button (no redirect); fits phones |
| `news-section.spec.ts` / `news-section.mobile.spec.ts` | The news section — featured story plus three smaller ones, dates, the View all news button, coming-soon pop-up on click (no redirect), Arabic, fade-in (and none with reduced motion), fits phones |
| `contact-section.spec.ts` / `contact-section.mobile.spec.ts` | The contact section — WhatsApp and Instagram cards, the shared themed WhatsApp pop-up (never a browser alert), Instagram opens a new tab, Contact page button shows the coming-soon message, Arabic, no sample note, fits phones |
| `contact-page.spec.ts` / `contact-page.mobile.spec.ts` | The Contact page — every field, error messages, number checked per country, the searchable country list (square corners, flags, search), the concern list (and an address like `?topic=media` choosing it), WhatsApp switch, character counter, an accepted message shows the thank-you with confetti (none with reduced motion), Arabic, search-engine data, fits phones |
| `contact-api.spec.ts` | Sending the contact form — the server accepts a valid message, refuses a wrong one and says which fields, ignores the hidden spam box, is POST-only and never cached; the form posts what was typed, shows "Sending…" and can't be sent twice, says so when sending fails (keeping the text) and can retry, shows a server-found mistake on its field; the enquiry email link and the stable's profiles in structured data |
| `navigation.mobile.spec.ts` | The phone hamburger menu, including the three social profiles |
| `i18n.spec.ts` | Arabic right-to-left layout, translated titles |
| `members-app.spec.ts` / `members-app.mobile.spec.ts` | The app page at the app address: where each address goes, the words and store badges, both languages, the 3D phones and their buttons, the flat pictures without 3D, less motion, light and dark, nothing sticking out sideways at five widths |
| `interaction.cross.spec.ts` | Every clickable thing shows a pointer cursor, across different browsers |
| `starting-gate-reveal.spec.ts` / `starting-gate-reveal.mobile.spec.ts` | The loading screen — the brand name under the logo, it plays on the first visit and again on every page change (menu, footer, search, back button) but not on a refresh or a jump within a page, doesn't block clicks, respects reduced-motion, replays on language switch |

These run against three different browsers (Chrome, Safari, Firefox) and two screen sizes (desktop and a phone-sized screen, currently modeled after a Pixel 7).

**To run it:** `npm run test:e2e`

## 2. Lighthouse (quality scoring)

**Settings file:** `lighthouserc.cjs`

This is an automated tool (made by Google) that scores a page on performance (how fast it loads), accessibility (how usable it is for people with disabilities), and SEO (see [seo-and-metadata.md](./seo-and-metadata.md)) — each as a score out of 100. It checks ten real pages, three times each: the homepage in English and Arabic, About, Team, Leith Jumping, Achievements, Calendar, News, Contact, and the app page at its own address.

The site has to score at least 95/100 on accessibility and best-practices (in October 2026 every page scored 100 on accessibility, best practices and SEO), and at least 85/100 on performance (slightly lower than typical, because the homepage's photo slideshow takes a bit of extra time to become interactive — a known, accepted tradeoff).

**To run it:** `npm run test:lighthouse`

## The rule

Both checks must pass before a change is considered complete — not just "it looks right in the browser."
