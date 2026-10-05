# Page transitions

[← back to the guide](./README.md)

There is **no loading skeleton** (placeholder boxes shown while a page loads). There used to be one, but it was removed on purpose: it looked unpolished, and since every page is pre-built and preloaded it almost never showed anyway. The brand starting-gate screen ([loading-screen.md](./loading-screen.md)) is the only loading visual.

## The page transition

**File:** `src/app/[locale]/template.tsx`

Every time a visitor clicks to a new page, the new page's content gently fades and rises into place (except on the very first load of a visit, where the starting-gate curtain already covers the screen — see [images-and-speed.md](./images-and-speed.md)) instead of snapping in instantly. The header and footer stay completely still — only the actual page content underneath them animates, so the site doesn't feel like it's "flashing" between pages.

This is one file that automatically wraps every page's content — Next.js treats a file named `template.tsx` as something that re-runs itself fresh on every single navigation, which is exactly the hook needed to trigger a "just arrived" entrance animation each time.

This is pure CSS (no extra code/library loaded), and — consistent with every other animation on this site — it's skipped entirely for visitors who've turned on "reduce motion": the page just appears normally, no fade.
