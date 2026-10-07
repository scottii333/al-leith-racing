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
| The homepage's big image slideshow, scrolling text, and featured wins | The hero slideshow, the marquee, and the achievements roadmap | [homepage.md](./homepage.md) |
| Every confirmed Al Leith Racing win, and which ones the homepage features | A saved data file | [achievements-data.md](./achievements-data.md) |
| The About page (the stable in short, its three countries) | The About page | [about-page.md](./about-page.md) |
| The Team page (each country's trainers and the horses they train) | The Team page | [team-page.md](./team-page.md) |
| The Achievements page (the big wins and every win, race by race) | The Achievements page | [achievements-page.md](./achievements-page.md) |
| The Calendar page (previous events month by month, and upcoming races) | The Calendar page | [calendar-page.md](./calendar-page.md) |
| Searching the site for a race report, a win, a trainer or a horse | The site search | [search.md](./search.md) |
| The News page (a race report for every win) | The News page | [news-page.md](./news-page.md) |
| The Leith Jumping page (photographs, in the menu) | The Leith Jumping page | [leith-jumping-page.md](./leith-jumping-page.md) |
| The list of Al Leith Racing's horses under each trainer (saved, not shown on the site yet) | A saved data file | [horses-data.md](./horses-data.md) |
| The brand animation that plays when you first visit | The starting-gate loading screen | [loading-screen.md](./loading-screen.md) |
| The fade-in when navigating between pages | Page transitions | [page-loading-and-transitions.md](./page-loading-and-transitions.md) |
| The site's colors, fonts, and overall look | The design system | [design-system.md](./design-system.md) |
| Anything that moves or animates on the site | Animations | [animations.md](./animations.md) |
| Small reusable building blocks (dropdowns, slide-out panels) | Shared pieces | [shared-pieces.md](./shared-pieces.md) |
| How the site shows up correctly in Google search results | SEO & metadata | [seo-and-metadata.md](./seo-and-metadata.md) |
| The list of pages for Google, and what search engines may visit | Sitemap and robots | [sitemap-and-robots.md](./sitemap-and-robots.md) |
| What visitors see on an address that isn't a page | The 404 page | [not-found-page.md](./not-found-page.md) |
| Asking visitors about cookies, and remembering the answer | The cookie banner | [cookie-banner.md](./cookie-banner.md) |
| The Contact page and its form | Contact page | [contact-page.md](./contact-page.md) |
| How we check the site still works before shipping changes | Testing | [testing.md](./testing.md) |
| Settings files that aren't really "features" but keep the project running | Config files | [config-files.md](./config-files.md) |

## How a page actually loads, step by step

1. A visitor opens the website. A traffic-director file (`src/proxy.ts`) checks the web address — if it doesn't already say `/en` or `/ar`, it sends them to `/en` (English is the default).
2. The site's outer frame loads (`src/app/[locale]/layout.tsx`). This is the part that's the same on *every* page: it loads the fonts, sets left-to-right or right-to-left text direction, and always shows the header, the footer, and (on a first visit) the starting-gate loading animation.
3. Inside that frame, the actual page content gets slotted in — the homepage, the About page, the Contact page, etc.
4. Right now, the homepage and the About, Team, Achievements and Contact pages have real content. The other pages in the header menu (Calendar, News) and the three legal pages linked from the footer (Terms, Privacy, Cookies) all exist and are correctly linked, but they're empty placeholders waiting to be filled in — see [entry-point-and-routing.md](./entry-point-and-routing.md) for the full list.

## Known gaps (things the site doesn't have yet)

So this map stays honest about what exists today, not just what's planned:

- The live site must set `NEXT_PUBLIC_SITE_URL` to its real address, or the sitemap lists the wrong one (see [sitemap-and-robots.md](./sitemap-and-robots.md))
- No loading skeleton (removed on purpose) and no "something went wrong" screen yet for a page that fails
- Every page except the homepage is an empty placeholder — including the Terms, Privacy, and Cookies pages, which still need real legal text written by whoever handles that side of the business
- No booking functionality yet — a few buttons (like the race cards in the upcoming races) still just show a "coming soon" message

## All docs in this folder

- [entry-point-and-routing.md](./entry-point-and-routing.md) — the outer frame, the page list, how web addresses work
- [header.md](./header.md) — logo, menu, language switch, dark mode button, search button
- [search.md](./search.md) — the site search: pages, race reports, wins, team and horses
- [footer.md](./footer.md) — the bottom of every page
- [homepage.md](./homepage.md) — the hero slideshow, the scrolling marquee, and the achievements roadmap
- [loading-screen.md](./loading-screen.md) — the starting-gate brand animation on first visit
- [images-and-speed.md](./images-and-speed.md) — how photos are kept fast, which load first, and the white-background browser icons
- [page-loading-and-transitions.md](./page-loading-and-transitions.md) — the page fade-in transition (and why there's no loading skeleton)
- [design-system.md](./design-system.md) — colors, fonts, spacing, dark mode
- [animations.md](./animations.md) — everything that moves, and how we keep it comfortable for people sensitive to motion
- [translations.md](./translations.md) — English/Arabic text, and how switching language works
- [shared-pieces.md](./shared-pieces.md) — small reusable parts used in several places
- [leith-jumping-page.md](./leith-jumping-page.md) — the Leith Jumping page and its photo gallery
- [seo-and-metadata.md](./seo-and-metadata.md) — how the site describes itself to Google
- [sitemap-and-robots.md](./sitemap-and-robots.md) — the page list for Google and what search engines may visit
- [not-found-page.md](./not-found-page.md) — the custom 404 page
- [cookie-banner.md](./cookie-banner.md) — the cookie banner and "Cookie settings"
- [contact-page.md](./contact-page.md) — the Contact page: the form, its checks, and what still needs connecting
- [testing.md](./testing.md) — how we check nothing broke before calling a change "done"
- [config-files.md](./config-files.md) — behind-the-scenes settings files
