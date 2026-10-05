# The footer

[← back to the guide](./README.md)

**File:** `src/components/layout/Footer.tsx`
**Shown on:** every page (it's loaded once, in the outer frame — see [entry-point-and-routing.md](./entry-point-and-routing.md))

The footer is the dark bar at the very bottom of every page. It always shows:

- The logo and "Al Leith Racing" name (also links back to the homepage, same as the header logo)
- A short tagline
- A copyright line — the year shown there updates itself automatically every year, it's never hardcoded

The footer is intentionally dark-colored (navy background, light text) regardless of whether the visitor has light or dark mode turned on — it's a fixed design choice, not something that changes with the theme toggle.

## Why the footer logo looks different from the header logo

The header logo (`public/leith-logo.png`) is the full-color crest — red, black, and green. On the footer's dark navy background, that much color would look busy and clash with the quiet, "old money" feel the rest of the site goes for. So the footer instead uses a second version of the same logo, recolored to a single warm off-white tone (`public/leith-logo-white.png`, the same "old money white" used for text on dark backgrounds — see [design-system.md](./design-system.md)). It's the identical crest shape, just monochrome, so it reads as an elegant mark rather than a loud graphic.
