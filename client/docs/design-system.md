# Design system — colors, fonts, and overall look

[← back to the guide](./README.md)

**Main file:** `src/app/globals.css`

This is the one file that defines what the site looks like everywhere — every color, every font, every spacing choice used across every component ultimately traces back to this file. Nothing hardcodes a random color directly; everything pulls from this shared list, so changing a brand color here updates it site-wide.

## The brand palette ("old money" look)

| Color | Used for |
|---|---|
| Navy (deep blue, almost black) | The dominant color — headers, buttons, main text |
| Olive (muted green) | A supporting accent color |
| Burgundy red | Sparingly used — call-to-action buttons, highlights, alerts |
| Beige / warm off-white | The page background — intentionally not stark white, for a warmer, more premium feel |

Each color actually has a full range from very light to very dark (so there's always a shade that works), but components are told to reach for a named purpose (like "the main background color") rather than a specific shade, so the look stays consistent.

## Fonts

- **Headings** (page titles, section titles) use a serif font called Fraunces — elegant, editorial, intentionally not a generic "techy" font
- **Body text** uses a clean sans-serif font called Geist — easy to read at small sizes
- **Numbers/data** (times, dates) use a monospace font called Geist Mono — so numbers line up neatly in columns

## Sharp corners, everywhere

The site uses zero rounding on corners (buttons, cards, panels — all sharp-edged), a deliberate design choice that's defined once and applied everywhere.

## Light mode & dark mode

The site supports both a light theme and a dark theme (switched via the sun/moon button in the header — see [header.md](./header.md)). Dark mode only turns on if the visitor clicks the toggle; it never switches automatically based on their device/OS setting.

**The rule for dark mode: only the page background changes.** The page itself, the header and the footer all use the same deep navy (the footer's colour), and the text sitting directly on it turns light (a lighter coral red for the small red headings so they stay readable). Everything that is a "thing" on the page — cards, panels, buttons, form fields, dialogs, the search window, the mobile menu, pop-up lists — **stays exactly as light as in light mode** (the old-money white/beige with navy text), so nothing becomes hard to read.

How that is done (for whoever builds the next component): give the element the class `keep-light` and, where it has its own background, a light fill for dark mode (`dark:bg-beige-100` for cards, `dark:bg-beige-50` for outline buttons). `keep-light` puts the light-mode colours back for everything inside it. The colours themselves live in `src/app/globals.css`.

Every piece of text is also checked automatically in dark mode (contrast of at least 4.5 to 1) — see [testing.md](./testing.md).

## Small reusable interface pieces

A couple of generic, pre-built interface pieces (a dropdown menu and a slide-out panel) live in `src/components/ui/`. These are intentionally plain/generic — components elsewhere in the site dress them up with the brand's own colors and fonts rather than rebuilding dropdowns/panels from scratch each time. See [shared-pieces.md](./shared-pieces.md).

## Panels that flip with the theme (`invert-theme`)

Most cards and panels use `keep-light`: they stay old-money white in both themes. A panel marked `invert-theme` does the opposite of the page — it takes the dark (navy) colours in light mode and the light (old-money white) colours in dark mode — so it always stands out. Everything inside it (text, borders, badges, tables) switches with it automatically. The Team page's stable cards and its pinned side card use it. Defined in `src/app/globals.css` next to `keep-light`.

