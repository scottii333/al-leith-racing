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

The site supports both a light theme and a dark theme (switched via the sun/moon button in the header — see [header.md](./header.md)). Dark mode isn't just "the same colors, inverted" — it's a separate, intentionally designed set of colors (e.g. the page background becomes deep navy instead of beige). Dark mode only turns on if the visitor clicks the toggle; it never switches automatically based on their device/OS setting.

## Small reusable interface pieces

A couple of generic, pre-built interface pieces (a dropdown menu and a slide-out panel) live in `src/components/ui/`. These are intentionally plain/generic — components elsewhere in the site dress them up with the brand's own colors and fonts rather than rebuilding dropdowns/panels from scratch each time. See [shared-pieces.md](./shared-pieces.md).
