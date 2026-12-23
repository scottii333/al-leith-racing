# 0016 — Sign in as a bottom sheet, with rounded fields

**State:** Partly replaced: Sign in is full screen since 2026-11-07, and the field shape is in [0070](./0070-filled-input-fields.md). First accepted (owner's request)   **Date:** 2026-11-05

**In plain words:** tapping "Sign in" on Home now slides a panel up from the bottom instead of opening a whole new page. The boxes and buttons in it have fully rounded ends.

## What we decided
- The sign-in screen opens as a **native sheet** (`presentation: formSheet` in Expo Router). It can sit at three-quarters of the screen height or be pulled to full height. Close, or a swipe down, puts it away.
- The sheet has a logo, a "Welcome back" heading, a short line, the two boxes, "Forgot password?" (looks only for now) and the Sign in button, so it never looks empty.
- **Boxes and buttons are rounded** (`rounded-full`) to match the pills elsewhere in the app. This replaces the square corners that matched the website, because the app's look is its own (see the owner's note that the app must not copy the website).
- The sheet keeps a **solid** background, not glass: it holds typing boxes, and text over glass is hard to read.

## Pros
- The person stays on Home, so it feels light, like Instagram or Apple apps.
- It is the phone's own sheet: swipe to close, keyboard handling and screen-reader support come with it.
- One shape language: rounded boxes, pills and buttons.

## Cons and risks
- Opening the sheet straight from a link while the app is starting did not work in our test, so no outside link should point to Sign in until that is solved. Taps inside the app work.
- Sheets on very small phones leave little room above the keyboard. The form scrolls, and the full-height size is available.
- "Forgot password?" does nothing yet and must be built before launch, or removed.

## Other options we turned down
- **A full page that pushes in (what we had):** simple, but feels heavy and leaves empty space.
- **A glass sheet:** closer to Liquid Glass, but lower contrast behind typing boxes.
