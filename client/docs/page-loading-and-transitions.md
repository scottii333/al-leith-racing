# Loading skeleton & page transitions

[← back to the guide](./README.md)

Two separate things live here, both automatically applied to **every page on the site** — nobody has to remember to add them to a new page individually, because of how they're set up (explained below).

## The loading skeleton

**File:** `src/app/[locale]/loading.tsx`

This is a placeholder screen — navy-blue, frosted-glass-style rectangles standing in for where real content will appear — shown automatically while a page is being prepared, before its real content is ready.

It's styled to match the brand: navy-tinted glass panels (translucent, blurred) with a soft glowing highlight behind them, on top of the site's normal light/dark background. It respects "reduce motion" settings — the soft shimmer pauses for visitors who've asked for less animation.

**Why it's one file instead of one per page:** Next.js (the framework this site is built on) treats a file named exactly `loading.tsx` as the default "please wait" screen for every page below it in the folder structure. Since this one lives at the top level that every page sits under, every current page — and every page added later — automatically gets this same loading screen, with zero extra work. Nobody needs to copy it into new page folders.

**An important, honest caveat:** because every page on this site is pre-built in advance ("static generation" — see [config-files.md](./config-files.md) and the SEO rules), and because the menu links are preloaded in the background before a visitor even clicks them, this loading screen will rarely — maybe never — actually be seen by a real visitor clicking around the site normally. It's still correctly wired up and costs nothing to have in place, and it'll matter:
- During local development, when pages are being compiled on the fly
- If any future page starts pulling in live/slow data instead of pre-built content

## The page transition

**File:** `src/app/[locale]/template.tsx`

Every time a visitor clicks to a new page, the new page's content gently fades and rises into place instead of snapping in instantly. The header and footer stay completely still — only the actual page content underneath them animates, so the site doesn't feel like it's "flashing" between pages.

Like the loading skeleton, this is one file that automatically wraps every page's content — Next.js treats a file named `template.tsx` as something that re-runs itself fresh on every single navigation, which is exactly the hook needed to trigger a "just arrived" entrance animation each time.

This is pure CSS (no extra code/library loaded), and — consistent with every other animation on this site — it's skipped entirely for visitors who've turned on "reduce motion": the page just appears normally, no fade.
