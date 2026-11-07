# 0024 — The launch: the crest glides into the Welcome screen

**State:** Accepted (option A, chosen by the owner, 2026-11-07)   **Date:** 2026-11-07

**In plain words:** when the app opens, people see the crest on cream (navy in dark mode), then "Al Leith Racing" appears, then the crest glides into its place on the Welcome screen. It takes about two seconds, and a tap skips it.

## What we decided
- The phone's still launch screen is the brand's, not Expo's default blue: the crest on a cream tile, 120 points wide, on cream (light) or navy (dark). `app.json`, `assets/images/splash-icon.png`.
- The app then draws exactly the same picture (`src/features/launch/launch-overlay.tsx`), so the hand-over has no flash, and animates with Reanimated: only position, size and see-through (transform and opacity), as our motion rule says.
- Timing (`launch-motion.ts`): the name fades in (0.25 s), the crest holds until 1 s, glides for 0.76 s onto the brand mark, then fades; the background fades between 1.15 s and 1.6 s. A test checks it ends within 2 seconds.
- A tap skips it; it plays once per start; "Reduce Motion" and screen readers get no animation.

## Pros (what we gain)
- The brand from the first moment, and one continuous movement into the app.
- No extra package: Reanimated and expo-splash-screen are already in the app.

## Cons and risks (what it costs)
- Two seconds is longer than most apps; a tap skips it, and returning members may tap through.
- Changing the still launch screen needs a new app build (not an over-the-air update).
- On Android 12 and newer the phone shows its own launch screen with the app icon in a circle; the hand-over there may not be as exact. To check on an Android phone.

## Other options we turned down, and why
- **B, a finish line with a running horse:** striking, but there is no running-horse artwork yet, and the logo's colours do not show on navy.
- **C, a photo wipe** and **D, a quiet fade:** shorter, but less brand.
- **A video or Lottie animation:** heavier, another library, and harder to keep sharp on every screen.

## Reconsider when
Members say the launch feels slow, or real running-horse artwork is made.
