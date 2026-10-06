# Page transitions

[← back to the guide](./README.md)

There is **no loading skeleton** (placeholder boxes shown while a page loads). There used to be one, but it was removed on purpose: it looked unpolished, and since every page is pre-built and preloaded it almost never showed anyway. The brand starting-gate screen ([loading-screen.md](./loading-screen.md)) is the only loading visual.

## The page transition

**Files:** `src/app/[locale]/template.tsx` (wraps every page), the `page-in` / `page-out` styles in `src/app/globals.css`

Every time a visitor moves to another page (for example Home → Contact Us, or back with the logo), the change is a smooth hand-over instead of a cut: the old page drifts up slightly and fades out while the new page rises and fades in, overlapping a little so there is never a blank flash. The header stays completely still the whole time; only the page content moves.

It uses the browser's built-in "View Transitions" feature (through React's `<ViewTransition>`), so there's no extra animation library to download. `template.tsx` is a Next.js file that is re-created on every page change, which is what lets the browser see "old page out, new page in". Every page, including ones built later, gets this automatically.

- **Every page change:** the page cross-fade described here happens underneath the starting-gate curtain, which also plays on each page change (see [loading-screen.md](./loading-screen.md)).
- **First visit:** nothing animates. The starting-gate curtain already covers the screen, and fading the page would only delay the hero photo (see [images-and-speed.md](./images-and-speed.md)).
- **Reduce motion:** pages swap instantly, with no movement.
- **Older browsers** without View Transitions simply swap pages instantly; nothing breaks.
