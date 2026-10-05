# The footer

[← back to the guide](./README.md)

**File:** `src/components/layout/Footer.tsx`
**Shown on:** every page (it's loaded once, in the outer frame — see [entry-point-and-routing.md](./entry-point-and-routing.md))

The footer is the dark bar at the very bottom of every page. It always shows:

- The logo and "Al Leith Racing" name (also links back to the homepage, same as the header logo)
- A short tagline
- A copyright line — the year shown there updates itself automatically every year, it's never hardcoded

The footer is intentionally dark-colored (navy background, light text) regardless of whether the visitor has light or dark mode turned on — it's a fixed design choice, not something that changes with the theme toggle.
