# Al Leith Racing — Website Guide

This is a plain-language map of how the website is built. You don't need to know how to code to read it — every doc here explains what a piece of the site is, where to find it, and what it's connected to.

**Why this exists:** so anyone (not just a programmer) can answer "where is X?" or "what controls Y?" without digging through code.

**The rule going forward:** every time a new piece is added to the site, or an existing piece changes in a real way, this folder gets updated too. So this map should always match what's actually live on the site.

## "Where do I find..." — quick lookup

| I'm looking for... | Short answer | Read more |
|---|---|---|
| The very first thing that loads on every page | The site's outer frame (header + footer + page content slot) | [entry-point-and-routing.md](./entry-point-and-routing.md) |
| How the site switches between English and Arabic | A language system that redirects visitors and flips the layout for Arabic (right-to-left) | [translations.md](./translations.md) |
| The top bar with the logo, menu, and language switch | The header | [header.md](./header.md) |
| The bottom section with quick links, legal links, Instagram, TikTok, Facebook, and the copyright line | The footer | [footer.md](./footer.md) |
| The homepage's big image slideshow, scrolling text, and featured wins | The hero slideshow, the marquee, and Featured Wins | [homepage.md](./homepage.md) |
| Every confirmed Al Leith Racing win, and which ones the homepage features | A saved data file | [achievements-data.md](./achievements-data.md) |
| The About page (the stable in short, its four countries, Libya first) | The About page | [about-page.md](./about-page.md) |
| The Team page (each country's trainers and the horses they train) | The Team page | [team-page.md](./team-page.md) |
| The Achievements page (the big wins and every win, race by race) | The Achievements page | [achievements-page.md](./achievements-page.md) |
| The Calendar page (the upcoming UAE race days, one day at a time) | The Calendar page | [calendar-page.md](./calendar-page.md) |
| Searching the site for a race report, a win, a trainer or a horse | The site search | [search.md](./search.md) |
| The News page (a race report for every win) | The News page | [news-page.md](./news-page.md) |
| The Terms, Privacy and Cookies pages | The legal pages | [legal-pages.md](./legal-pages.md) |
| The page where a member can ask for their app account to be deleted | The "Delete your account" page | [delete-account-page.md](./delete-account-page.md) |
| The app page at app.al-leithracing.com (the members app, with 3D phones) | Its own one-screen page, outside the website's header and footer | [members-app-page.md](./members-app-page.md) |
| The Leith Jumping page (photographs, in the menu) | The Leith Jumping page | [leith-jumping-page.md](./leith-jumping-page.md) |
| The list of Al Leith Racing's horses under each trainer (shown on the Team page) | A saved data file | [horses-data.md](./horses-data.md) |
| The brand animation that plays when you first visit | The starting-gate loading screen | [loading-screen.md](./loading-screen.md) |
| The fade-in when navigating between pages | Page transitions | [page-loading-and-transitions.md](./page-loading-and-transitions.md) |
| The site's colors, fonts, and overall look | The design system | [design-system.md](./design-system.md) |
| Anything that moves or animates on the site | Animations | [animations.md](./animations.md) |
| Small reusable building blocks (dropdowns, slide-out panels) | Shared pieces | [shared-pieces.md](./shared-pieces.md) |
| How the site shows up correctly in Google search results | SEO & metadata | [seo-and-metadata.md](./seo-and-metadata.md) |
| The list of pages for Google, and what search engines may visit | Sitemap and robots | [sitemap-and-robots.md](./sitemap-and-robots.md) |
| What visitors see on an address that isn't a page | The 404 page | [not-found-page.md](./not-found-page.md) |
| The short notice about what the site saves, and remembering it was closed | The cookie notice | [cookie-banner.md](./cookie-banner.md) |
| The Contact page and its form | Contact page | [contact-page.md](./contact-page.md) |
| How we check the site still works before shipping changes | Testing | [testing.md](./testing.md) |
| Settings files that aren't really "features" but keep the project running | Config files | [config-files.md](./config-files.md) |

## How the project is organised

Everything follows one pattern, so any part can be found in a few seconds. All paths are inside `client/`.

| Folder | What lives there | Example |
|---|---|---|
| `src/app/[locale]/<page>/page.tsx` | One file per page: puts the page together from sections, and sets its title, description and hidden search data. No facts or wording live here. | `src/app/[locale]/about/page.tsx` |
| `src/app/members-app/[locale]/` | The app page for app.al-leithracing.com, with its own frame (no website header or footer) | `src/app/members-app/[locale]/page.tsx` |
| `src/components/<page>/` | The sections that belong to one page | `src/components/about/AboutMilestones.tsx` |
| `src/components/home/` | The homepage's sections | `src/components/home/Hero.tsx` |
| `src/components/calendar/` | The race calendar (used on the homepage and the Calendar page) and the previous-events list | `src/components/calendar/RaceCalendar.tsx` |
| `src/components/shared/` | Pieces used on several pages: page header, marquee, flags, links, count-up numbers, fade-ins | `src/components/shared/Marquee.tsx` |
| `src/components/layout/` | What's on every page: header, footer, menus, search, cookie notice, WhatsApp button, starting gate | `src/components/layout/Header.tsx` |
| `src/components/ui/` | Basic building blocks (dialogs, dropdowns, slide-out panel) | `src/components/ui/dialog.tsx` |
| `src/lib/` | **The facts:** wins, horses, team, race days, contact details, photos lists, and the helpers that count and format them. Never imports from `components`. | `src/lib/achievements.ts` |
| `src/components/members-app/` | The app page: its words, the 3D phones and the screens drawn inside them | `src/components/members-app/PhoneCarousel3D.tsx` |
| `src/lib/animations/` | Motion logic (the knight's path, confetti, the reduce-motion check) kept out of the page markup | `src/lib/animations/trail.ts` |
| `messages/en.json`, `messages/ar.json` | **Every word** on the site, in English and Arabic | `aboutPage.milestones` |
| `public/images/<purpose>/` | The photos: `hero/`, `wins/`, `stable/`, `team/`, `leith-jumping/`; and `email/`, the logo the app's emails load from this website (`mobile/docs/aws-setup.md`, "Emails Cognito sends") | `public/images/wins/vercors-meydan.jpeg` |
| `tests/e2e/` | The automatic checks, one file per page or section | `tests/e2e/about-page.spec.ts` |
| `docs/` | This guide, one plain-language file per page or piece | `docs/about-page.md` |

## Common updates — what to edit

| To... | Edit |
|---|---|
| **Add a win** | Add it to `src/lib/achievements.ts` (date, horse, country, trainer, photo, source links), its words under `achievements.items.<win>` in both `messages` files (category, race, venue, one-line note, three short facts), and its photo in `public/images/wins/` + `src/lib/achievement-photos.ts`. The homepage, Achievements, News, Calendar, search and all the totals update by themselves. See [achievements-data.md](./achievements-data.md). |
| **Add or remove an upcoming race day** | `src/lib/race-calendar.ts` (date, racecourse, races). Past days drop off when the site is rebuilt. See [homepage.md](./homepage.md#7-the-upcoming-races-calendar). |
| **Add a trainer or horse** | `src/lib/horses.ts` (the horse under its trainer), `src/lib/team.ts` (the person and their portrait in `public/images/team/`), and their name, role and note under `team.members` in both `messages` files. See [horses-data.md](./horses-data.md) and [team-page.md](./team-page.md). |
| **Swap a photo** | Replace the file with one of the same name in `public/images/…` (keep it under ~1 MB), and update its description in the `messages` files if what it shows changed. See [images-and-speed.md](./images-and-speed.md). |
| **Change any wording** | `messages/en.json` and `messages/ar.json` — always both. See [translations.md](./translations.md). |
| **Change the app page** | Its words: `membersApp` in both `messages` files. The facts on its phones come from the website's data by themselves. When the app is in the stores, turn the badges into links in `src/components/members-app/AppHero.tsx`. See [members-app-page.md](./members-app-page.md). |
| **Change contact details or social links** | `src/lib/contact.ts`. |
| **Add a new page** | A folder in `src/app/[locale]/`, its sections in `src/components/<page>/`, its words in `messages`, its address in `src/lib/nav-routes.ts` (menu) or `src/lib/legal-routes.ts` (footer) and `src/lib/live-routes.ts`, a test file, and a doc here. |

After any change: run `npm run lint` and `npm run test:e2e` (see [testing.md](./testing.md)), and update the doc for what you changed.

## How a page actually loads, step by step

1. A visitor opens the website. A traffic-director file (`src/proxy.ts`) checks the web address — the bare address shows the English homepage, `/en` forwards there, and any other page without `/en` or `/ar` is sent to its English page (English is the default).
2. The site's outer frame loads (`src/app/[locale]/layout.tsx`). This is the part that's the same on *every* page: it loads the fonts, sets left-to-right or right-to-left text direction, and always shows the header, the footer, and (on a first visit) the starting-gate loading animation.
3. Inside that frame, the actual page content gets slotted in — the homepage, the About page, the Contact page, etc.
4. Every page in the menu and the footer has its real content: Home, About, Team, Leith Jumping, Achievements, Calendar, News, Contact, the Terms, Privacy and Cookies pages, and the "Delete your account" page — see [entry-point-and-routing.md](./entry-point-and-routing.md) for the full list.

## Known gaps (things the site doesn't have yet)

So this map stays honest about what exists today, not just what's planned:

- The live site must set `NEXT_PUBLIC_SITE_URL` to its real address, or the sitemap lists the wrong one (see [sitemap-and-robots.md](./sitemap-and-robots.md))
- No loading skeleton (removed on purpose) and no "something went wrong" screen yet for a page that fails
- No booking functionality — enquiries go through the contact form and WhatsApp
- The app has no support page yet, and its address must be connected in Vercel and at the domain registrar (see [members-app-page.md](./members-app-page.md))

## All docs in this folder

- [entry-point-and-routing.md](./entry-point-and-routing.md) — the outer frame, the page list, how web addresses work
- [header.md](./header.md) — logo, menu, language switch, dark mode button, search button
- [search.md](./search.md) — the site search: pages, race reports, wins, team and horses
- [footer.md](./footer.md) — the bottom of every page
- [homepage.md](./homepage.md) — the hero slideshow, the scrolling marquee, and Featured Wins
- [loading-screen.md](./loading-screen.md) — the starting-gate brand animation on first visit
- [images-and-speed.md](./images-and-speed.md) — how photos are kept fast, which load first, and the white-background browser icons
- [page-loading-and-transitions.md](./page-loading-and-transitions.md) — the page fade-in transition (and why there's no loading skeleton)
- [design-system.md](./design-system.md) — colors, fonts, spacing, dark mode
- [animations.md](./animations.md) — everything that moves, and how we keep it comfortable for people sensitive to motion
- [translations.md](./translations.md) — English/Arabic text, and how switching language works
- [shared-pieces.md](./shared-pieces.md) — small reusable parts used in several places
- [leith-jumping-page.md](./leith-jumping-page.md) — the Leith Jumping page and its photo gallery
- [members-app-page.md](./members-app-page.md) — the app page at app.al-leithracing.com, its 3D phones, and why three.js
- [seo-and-metadata.md](./seo-and-metadata.md) — how the site describes itself to Google
- [sitemap-and-robots.md](./sitemap-and-robots.md) — the page list for Google and what search engines may visit
- [not-found-page.md](./not-found-page.md) — the custom 404 page
- [cookie-banner.md](./cookie-banner.md) — the cookie notice and the footer's "Cookie notice"
- [legal-pages.md](./legal-pages.md) — the Terms, Privacy and Cookies pages
- [delete-account-page.md](./delete-account-page.md) — how a member asks for their app account to be deleted, and what happens to a request
- [contact-page.md](./contact-page.md) — the Contact page: the form, its checks, and what still needs connecting
- [testing.md](./testing.md) — how we check nothing broke before calling a change "done"
- [security-headers.md](./security-headers.md) — what a visitor's browser may load on our pages, and why
- [config-files.md](./config-files.md) — behind-the-scenes settings files
