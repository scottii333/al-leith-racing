# 0080 — The Welcome screen starts the app by sliding only

**State:** Accepted (owner's choice, 2026-12-18, option A). It keeps what the owner chose on 2026-11-12 and answers issue [#161](https://github.com/scottii333/al-leith-racing/issues/161).

**In plain words:** the "Explore Al Leith Racing" handle on the Welcome screen opens the app only when it is slid (a long drag, or a quick flick). A tap does not open it; the handle just nudges to show that it slides. People who use a screen reader still open it with their own double-tap.

## What we decided

1. **Slide only.** A tap or a second button does not start the app.
2. **Why the owner keeps it:** the slide is the first thing people do in the app, and it is part of how the brand looks and feels.
3. **Screen readers keep an "activate" action** on the handle, so VoiceOver and TalkBack users are not shut out.

## The rule this goes against, and what it costs

[WCAG 2.2 success criterion 2.5.7 Dragging Movements](https://www.w3.org/TR/WCAG22/#dragging-movements) (level AA) says anything done by dragging should also work with a single tap, unless dragging is essential. Opening the app is not essential dragging. So this choice is **a known gap against WCAG 2.2 AA**, accepted by the owner. It affects people who can neither drag nor use a screen reader, for example with a tremor or a head pointer. They cannot open the app.

Apple and Google do not reject an app for this, but the gap would show up in any accessibility audit, and a tap would be the fix.

## What we checked on 2026-12-18 (issue #161)

- **iPhone 17 Pro Max simulator:** a swipe of 100, 250 and 700 milliseconds all opened the app.
- **Pixel 8 emulator:** a swipe of 250 milliseconds and more opened the app. A swipe of 100 milliseconds, and sometimes 150, did not: the handle did not move. The same 150 millisecond swipe gave different answers on the same code, so it comes down to timing on a slow emulator, not to the thresholds in `slide-to-start.tsx`. A real finger sends many more moves than these test swipes.
- **Not checked:** a real Android phone, and the iPad. The track on the iPad is narrower (the content is at most the form width), so a swipe that crosses the whole screen overshoots it; that is by design.
- The screen tests drag for 1.5 seconds, not the 2.5 seconds the issue mentions.

## What we turned down

- **Tap to open, in addition to sliding (option B).** It closes the WCAG gap, but the owner prefers the slide.
- **A second plain button under the slide.** Same gap closed, with a busier screen.

## Reconsider when

- A real phone still misses quick flicks (then change `FLICK_SPEED` and `FLICK_AT` in `slide-to-start.tsx`, with a test).
- An accessibility audit, or a store reviewer, asks for a tap.
