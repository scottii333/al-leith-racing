# The starting-gate loading screen

[← back to the guide](./README.md)

**File:** `src/components/layout/StartingGateReveal.tsx`
**Shown:** once per visit (the first time someone opens the site in a browser tab/session), on every page

This is the brief brand animation that plays the very first time a visitor loads the site. It's designed to feel like a horse-racing starting gate:

1. Two dark navy panels fully cover the screen, meeting in the middle, with the Al Leith Racing logo centered on top
2. It holds like that for a little over half a second
3. The two panels then slide apart — left panel to the left, right panel to the right — like starting-gate doors opening, revealing the actual page underneath
4. The whole thing is done in about 1.3 seconds total, then disappears completely

## Why it only shows once

The browser remembers (for that tab, until it's closed) that the visitor already saw it, using a small note saved in the browser called `sessionStorage`. So if someone navigates around the site or refreshes the page, they won't see the animation play again and again — only on that very first load.

## It never gets in the way

Even while it's visible, it's technically "invisible" to clicks and to screen readers (tools blind/low-vision visitors use to browse by sound) — so if someone tries to click something on the page the instant it loads, the click still goes through to the real button underneath. The animation is purely a visual flourish, never a barrier.

## If someone prefers less motion

Some visitors turn on a device setting to reduce animations (often for motion sensitivity). For them, the panels don't slide — instead, the whole thing just gently fades away after a brief moment. Still a nice touch, just without the sliding motion.

## How it was built

This doesn't use any animation library — it's done with plain CSS (the site's existing styling language), which keeps it fast and avoids adding extra code the visitor's browser has to download. The actual animation recipe lives in `src/app/globals.css` (see [animations.md](./animations.md) and [design-system.md](./design-system.md)).

## It also plays when switching language

Normally the gate only plays once per visit. Switching language with the header's language button is the exception: the button tells the gate to play again (`replayStartingGate` in `src/components/layout/StartingGateReveal.tsx`), so the new language opens behind the same branded curtain.
