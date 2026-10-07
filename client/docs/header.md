# The header

[← back to the guide](./README.md)

**Main file:** `src/components/layout/Header.tsx`
**Shown on:** every page (it's loaded once, in the outer frame — see [entry-point-and-routing.md](./entry-point-and-routing.md))

The header is the bar across the top of the site with the logo, the menu, and a few buttons. It's actually built from several smaller files working together:

| What you see | File | What it does |
|---|---|---|
| The logo + "Al Leith Racing" name (links back home) | Inside `Header.tsx` itself | Clicking it always takes you to the homepage |
| The sticky/floating behavior as you scroll | `src/components/layout/SiteHeaderShell.tsx` | Watches how far you've scrolled down the page. Near the top, the header is see-through. After scrolling a bit, it turns into a solid floating bar so it's always readable |
| The row of menu links (About, Team, Achievements, etc.) — desktop only | `src/components/layout/NavLinks.tsx` | Shows which page you're currently on by highlighting that link |
| The hamburger (☰) menu — mobile/phone only | `src/components/layout/MobileNav.tsx` | Opens a panel that slides in from the right with the same menu links, plus a language switcher |
| The magnifying-glass search button | `src/components/layout/SearchTrigger.tsx` | Opens a wide search window that finds pages, race reports, wins, trainers and horses as you type — see [search.md](./search.md) |
| The language button (desktop header — shows the *other* language: "العربية" on English pages, "English" on Arabic pages, with a translate icon) | `src/components/layout/LanguageSwitcher.tsx` | One click switches the whole site's language without losing your place — if you're on the Calendar page, you stay on the Calendar page, just translated. The starting-gate screen plays again as the new language loads |
| The language switch inside the mobile menu — two pills, both languages shown side by side, the current one filled navy | `src/components/layout/LanguageSwitcherMobile.tsx` | Same behaviour as the desktop button (keeps your page, replays the starting gate), just a different shape: tapping the *other* pill switches to it |
| The sun/moon button | `src/components/layout/ThemeToggle.tsx` | Switches between light and dark color themes (see [design-system.md](./design-system.md)) |

**On the smallest phones (under 360px wide, e.g. 320px)** the name "Al Leith Racing" beside the crest is hidden, so the crest, the search button, the sun/moon button and the menu button all fit in the bar. The crest still links home and keeps its name for screen readers. From 360px up the name shows again.

**The phone menu scrolls inside itself** when its content is taller than the screen (short phones such as 320 × 568), so every link, the social profiles and the language switch at the bottom can always be reached. Its close (×) button sits on the right in English and on the left in Arabic, never on top of the "Menu" title.

## How it adapts to screen size

On a wide screen (desktop/laptop), you see the full menu row and the language button directly in the header. On a narrow screen (phone), those are hidden and replaced with a single hamburger button that opens a slide-out panel containing the same options — this keeps the header from getting cramped on small screens.

## Where the menu links come from

The seven menu items (About, Team, Leith Jumping, Achievements, Calendar, News, Contact) are listed once inside `Header.tsx` and reused for both the desktop menu and the mobile slide-out panel, so there's only one place to add or rename a menu item.

## Social profiles in the menu

On a phone, the hamburger menu shows a "Follow us" row under the page links with Instagram, TikTok and Facebook (each opens in a new tab and is at least 44 px tall to tap), above the language switch.
