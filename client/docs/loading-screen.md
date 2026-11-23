# The starting-gate loading screen

[← back to the guide](./README.md)

**File:** `src/components/layout/StartingGateReveal.tsx`
**Shown:** on the first visit, and again every time someone moves to another page (see "It plays on every page change" below)

This is the brief brand animation that plays the very first time a visitor loads the site. It's designed to feel like a horse-racing starting gate:

1. Two dark navy panels fully cover the screen, meeting in the middle, with the Al Leith Racing logo centered on top — on an old-money white square, like the logo in the header — and the name "Al Leith Racing" in capital letters beneath it
2. It holds like that for a little over half a second
3. The two panels then slide apart — left panel to the left, right panel to the right — like starting-gate doors opening, revealing the actual page underneath
4. The whole thing is done in about 1.3 seconds total, then disappears completely

## Refreshing doesn't replay it

The browser remembers (for that tab, until it's closed) that the visitor already saw it, using a small note saved in the browser called `sessionStorage`. So refreshing the page, or opening it again, doesn't play the animation again — only the first load of the visit does. Moving between pages is different, see below.

## It never gets in the way

Even while it's visible, it's technically "invisible" to clicks and to screen readers (tools blind/low-vision visitors use to browse by sound) — so if someone tries to click something on the page the instant it loads, the click still goes through to the real button underneath. The animation is purely a visual flourish, never a barrier.

## If someone prefers less motion

Some visitors turn on a device setting to reduce animations (often for motion sensitivity). For them, the panels don't slide — instead, the whole thing just gently fades away after a brief moment. Still a nice touch, just without the sliding motion.

## How it was built

This doesn't use any animation library — it's done with plain CSS (the site's existing styling language), which keeps it fast and avoids adding extra code the visitor's browser has to download. The actual animation recipe lives in `src/app/globals.css` (see [animations.md](./animations.md) and [design-system.md](./design-system.md)).

## It plays on every page change

**Files:** `src/components/layout/GateOnNavigation.tsx`, `src/lib/starting-gate.ts` (closes, waits, opens)

Every time a visitor moves to another page — a menu or footer link, a button, a search result, or the browser's back button — the gate plays in three beats: it **closes first** over the current page (the two panels slide together and the logo fades in), the **page changes behind it**, then the logo rests in view for about half a second and the gate **opens** on the new page. The new page is never seen before the gate opens. Switching between dark and light mode plays the same three beats, with the theme changing while the screen is covered. The gate never blocks clicks. (Technically the gate is its own layer in the browser's page-transition, so the page's cross-fade can't hide it.) Jumping to a spot on the page you're already on (like a "Race report" link going to a report further down the same page) does not replay it. The "reduce motion" fade applies here too.

## It also plays on the app page

The app page at app.al-leithracing.com uses the same gate, in the same way: on the first visit, around a theme switch, and when switching language (see [members-app-page.md](./members-app-page.md)). Its logo closes the gate before coming to the website, so a visitor arriving from the app page always sees the gate open here, even if it already played earlier in the visit.

## It also plays when switching language

Normally the gate only plays once per visit. Switching language with the header's language button is the exception: the button tells the gate to play again (`replayStartingGate` in `src/components/layout/StartingGateReveal.tsx`), so the new language opens behind the same branded curtain.
