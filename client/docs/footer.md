# The footer

[← back to the guide](./README.md)

**File:** `src/components/layout/Footer.tsx`
**Shown on:** every page (it's loaded once, in the outer frame — see [entry-point-and-routing.md](./entry-point-and-routing.md))

The footer is the dark bar at the very bottom of every page. It always shows:

- The logo and "Al Leith Racing" name (also links back to the homepage, same as the header logo)
- A short tagline
- A copyright line — the year shown there updates itself automatically every year, it's never hardcoded

The footer is intentionally dark-colored (navy background, light text) regardless of whether the visitor has light or dark mode turned on — it's a fixed design choice, not something that changes with the theme toggle.

## Why the footer logo sits on a white square

The footer background is dark navy, but the logo itself is the same full-color crest used everywhere else on the site (`public/leith-logo.png` — red, black, and green). Placed directly on dark navy, a busy multi-color crest can look a little harsh, so it sits on a small "old money white" plate (the same warm off-white used for the page background — see [design-system.md](./design-system.md)) — like a badge. The logo's own colors are untouched; only the small square behind it is white.
