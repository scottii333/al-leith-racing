# 0009 — Liquid Glass: use the system's, with a solid fallback

**State:** Accepted (approved by the project owner, 2026-11-05), updated by [0042](./0042-buttons-over-a-scrolling-cover.md); rule 1 partly updated by [0061](./0061-public-menu-shrinks-on-scroll.md) (2026-12-15): the public menu is a `GlassView` capsule the app draws, because the system bar cannot shrink and keep every icon   **Date:** 2026-11-05

**Update 2026-12-23:** Cards under choice, year, date and time boxes are no longer glass: see [0103](./0103-popup-cards-match-the-input-boxes.md).

**In plain words:** "Liquid Glass" is Apple's new look for iPhones (iOS 26 and newer): bars and buttons that look like clear glass. It comes from the iPhone's own system, not from Expo. We use the system's glass wherever the iPhone provides it, and we add our own glass only for a few floating controls.

## What we decided
1. Use the glass the system draws by itself: tab bars, title bars (headers) and sheets.
2. Use `GlassView` (from `expo-glass-effect`, already installed) only for custom floating controls.
3. Always have a solid fallback for Android, older iPhones and anyone who turns on "Reduce Transparency". Check that setting ourselves (`AccessibilityInfo.isReduceTransparencyEnabled`), because `isLiquidGlassAvailable()` does not cover it.
4. Glass is for the "chrome" (bars, buttons, sheets). Never over body text, and never on the logo or the running-horse artwork, which stay flat and solid.
5. Text on glass must pass the contrast rule (WCAG AA) over the busiest photo behind it.
6. Floating glass buttons must stay readable at every scroll position. Over a scrolling photo or cover they live in `ScrollHeader`, which fades in a bar behind them once the photo has gone ([decision 0042](./0042-buttons-over-a-scrolling-cover.md)).

## Update 2026-12-20: popup cards are not glass any more
The cards of the choice, year, time and date boxes now use the fill and edge of the input boxes ([0103](./0103-popup-cards-match-the-input-boxes.md)). The text below is what was true on 2026-12-19.

## Update 2026-12-19: popup cards
The floating cards of the choice, year, time and date boxes (`PopupCard`, rule R30) are custom floating controls, so they use `GlassView` too, matching the iPhone 26 menu they replaced. The glass sits behind the content as a sibling, never around it, so the fading wheel rows do not lower the glass's own opacity. The solid card stays for Android, older iPhones and "Reduce Transparency".

## Pros
- The app looks native and current on new iPhones, with almost no extra code (the system does the work).
- Following the system keeps us in step with future iOS versions.
- A fallback means nobody gets a broken screen.

## Cons and risks
- iOS 26 and newer only. Android and older iPhones need a matching solid look, so there are two looks to design and test.
- Glass over photos can make text hard to read.
- Expo's docs warn: do not lower opacity below 1 on glass, and some early iOS 26 betas crash (`isGlassEffectAPIAvailable()` checks for that).
- Too many glass pieces cost performance.
- It can clash with our flat, minimal brand if overused.

## Other options we turned down
- **Glass everywhere, always:** conflicts with the flat brand, hurts readability and leaves Android without a plan.
- **No glass at all:** safest, but the app would look dated next to other iPhone apps.

## Reconsider when
Apple changes the design again, or testing shows glass hurting readability or speed.
