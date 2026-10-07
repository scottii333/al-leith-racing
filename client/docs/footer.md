# The footer

[← back to the guide](./README.md)

**File:** `src/components/layout/Footer.tsx`
**Shown on:** every page (it's loaded once, in the outer frame — see [entry-point-and-routing.md](./entry-point-and-routing.md))

The footer is the dark bar at the very bottom of every page. It's organized into three parts side by side on a wide screen (and stacked, one under another, on a phone):

1. **Brand block** — the logo, the "Al Leith Racing" name (links home), a short tagline, and Instagram, TikTok and Facebook links (icon + the word "Instagram")
2. **Quick Links** — the same seven menu items from the header (About, Team, Leith Jumping, Achievements, Calendar, News, Contact), so visitors can jump to any page from the bottom of the site too
3. **Legal** — links to the Terms & Conditions, Privacy Policy, and Cookies Policy pages

Below all three, a thin divider line and a copyright notice — the year there updates itself automatically every year, it's never hardcoded.

Everything in the footer is left-aligned (right-aligned in Arabic), at every screen size — it doesn't switch to centered text on phones.

The footer is intentionally dark-colored (navy background, light text) regardless of whether the visitor has light or dark mode turned on — it's a fixed design choice, not something that changes with the theme toggle.

## Why the footer logo sits on a white square

The footer background is dark navy, but the logo itself is the same full-color crest used everywhere else on the site (`public/leith-logo.png` — red, black, and green). Placed directly on dark navy, a busy multi-color crest can look a little harsh, so it sits on a small "old money white" plate (the same warm off-white used for the page background — see [design-system.md](./design-system.md)) — like a badge. The logo's own colors are untouched; only the small square behind it is white.

## The legal links

"Terms & Conditions", "Privacy Policy" and "Cookies Policy" open the real pages described in [legal-pages.md](./legal-pages.md); "Cookie settings" reopens the cookie banner.

## The social links (Instagram, TikTok, Facebook)

Links out to the stable's real Instagram profile (`instagram.com/alleithracing`), opening in a new tab. Shows both the icon and the word "Instagram" next to it, styled the same way as the Quick Links and Legal links so it reads as part of the same list rather than a mystery icon on its own. The icon is drawn to match Instagram's actual brand colors (the yellow-to-pink-to-purple gradient), not a plain single-color icon — it's built directly in code (a small SVG), not an image file, so it stays sharp at any size.

The same goes for TikTok (`tiktok.com/@.al.laith.stables`) and Facebook (`facebook.com/profile.php?id=61575973918382`); all three are also listed in the site's structured data as the stable's official profiles, and their addresses live in `src/lib/contact.ts`.

## The Legal pages

**Files:** `src/app/[locale]/terms/page.tsx`, `src/app/[locale]/privacy/page.tsx`, `src/app/[locale]/cookies/page.tsx`

Same situation as the other placeholder pages (see [entry-point-and-routing.md](./entry-point-and-routing.md)) — Terms & Conditions, Privacy Policy, and Cookies Policy are real, linked, correctly-titled pages, but nobody has written the actual legal text yet, so they currently show as empty. The real wording for these needs to come from whoever handles the stable's legal/compliance side — this is content no one should guess at or invent.
