# 0004 — Testing: Jest for logic, Maestro for screens

**State:** Accepted   **Date:** 2026-11-05 (updated the same day: Jest installed now)

**In plain words:** we check the app in two ways. Small automatic tests prove the logic gives right answers (fast, run on every change). A "robot user" taps through the real screens and checks what appears. Both are required so testing never disappears while we build.

## What we decided
- **Jest** (with `jest-expo`) for logic. Installed now, with 18 tests: translations, colour readability (accessibility) and sizes. `npm test`, and it runs inside `npm run check`.
- **Maestro** (v2.12.1, installed 2026-11-05 with Homebrew; it brings its own Java) for end-to-end screen flows in `.maestro/`. The sign-in flow passed on the iPhone 18 Pro simulator on 2026-11-05.
- A change is not done without tests (see "Definition of done" in [testing](../testing.md)).

## Pros
- Jest is quick, so it runs on every change; mistakes are found in seconds.
- Colour tests turn an accessibility rule into something automatic.
- Maestro tests what a person sees, in both languages, without depending on how the code is arranged.
- Both are widely used and recommended for Expo apps.

## Cons and risks
- Tests must be maintained as the app changes.
- Maestro flows are slower and can be flaky, and it needs installing and a simulator.
- Jest does not see how a screen really looks; looks still need checking on simulators.
- Jest adds many dependency findings in `npm audit` (all in test tools, none high).

## Other options we turned down
- **Detox:** powerful but heavy to set up. **Appium:** broad but slow and complex. **Only manual testing:** does not scale and people forget steps.

## Reconsider when
Maestro proves too slow or flaky, or we need to test real devices in the cloud (then add a device service).
