# Testing and "done"

**In plain words:** testing never stops while we build. Every change comes with checks that prove it works, and a change is **not finished** until those checks pass. If something fails, we say so plainly instead of hiding it. Many small fast checks catch most mistakes; a few slow checks that tap through the real app catch the rest (the "test pyramid").

## The layers of checking

| Layer | What it catches | Command | State |
|---|---|---|---|
| Type, rule and style checks | Wrong types, broken structure rules, hard-coded colours or words, long or tangled functions, stale diagrams | `npm run check` (includes the next row) | Built |
| Logic tests (Jest) | Wrong answers in logic: translations, colour readability, sizes, rotation rule, later sign-in checks and data handling | `npm test` | Built: 22 tests |
| Package health | Wrong versions, bad settings | `npx expo-doctor`, `npm run deps:check` | Built |
| Screen flows (Maestro) | What a person sees and does, in both languages | `maestro --device <simulator-id> test --env EXPO_URL=exp://localhost:8081 .maestro/sign-in.yaml` | Installed (v2.12.1). Sign-in flow **passed on the iPhone 18 Pro simulator, 2026-11-05**. English only so far. A second flow, `.maestro/tabs.yaml`, checks the welcome screen, the three tabs, Sign in and Back, and passed the same day. |
| Look on devices | Layout on small phone and tablet, light/dark, Arabic | Simulators and emulators. See [responsive.md](./responsive.md). | Manual |

## What the logic tests check today

- **Translations:** English and Arabic words come back right, and a missing word shows its name instead of a blank.
- **Colours:** every text and background pair in light **and** dark meets the accessibility contrast level (WCAG AA, at least 4.5 to 1; box edges at least 3 to 1).
- **Sizes:** buttons and fields are at least 44 points tall, and the form is narrower than a tablet.

## Testing realtime and push notifications while developing (planned)

| What | How we test it in development | Needs |
|---|---|---|
| **Realtime** | Run the local Supabase copy, open the app on two simulators (or simulator plus web), change a row in the local dashboard or with SQL, and watch the other screen update. Also test: lose the connection, go to the background and come back. | Docker + Supabase CLI |
| **Push: the app's reaction** (permission asked, token saved, tapping opens the right screen) | Local notifications and, on the iOS simulator, a test message dropped in with `xcrun simctl push` | Development build, no Apple account |
| **Push: the full trip** server to phone | **Android emulator with Google Play** plus a free Firebase project (FCM) works end to end. **iOS needs a real iPhone and a paid Apple Developer account**, or Expo's docs list the iOS Simulator (Xcode 14+) as a test target: we will check which parts work when we build it. | `expo-dev-client`, `expo-notifications`, and Firebase for Android |

Both are planned, not built. Maestro can check what appears on screen after the event arrives.

## Definition of done

A change is done only when **all** of these are true:

1. `npm run check` and `npx expo-doctor` pass. (`npm run check` runs the logic tests too.)
2. New or changed **logic** has logic tests. New or changed **screens** have a Maestro flow.
3. Seen on one simulator (iPhone 18 Pro) while building, in light **and** dark and in Arabic if it shows words. The whole device set in [responsive.md](./responsive.md) is checked once the system is ready, before a release, or on request.
4. Checked at the smallest phone and at tablet width. See [responsive.md](./responsive.md).
5. The docs and diagrams are updated: the feature doc, its **Flow** diagram, `data-flow.md` and `system-overview.md` if data or parts moved, and `docs/README.md`. Then run `npm run docs:generate`.
6. Anything that failed or was skipped is reported honestly, not hidden.

## Rules for tests

- Tests sit next to the file they test and end in `.test.ts`. Write them in plain words: the name says what should happen ("shows the key itself when a word does not exist").
- Test what a person can see and do, not how the code is arranged inside.
- A bug fix starts with a test that fails because of the bug.
- Never delete or weaken a test just to make it pass. If a rule was wrong, change it on purpose and explain why.

## Device checklist for a screen

- Smallest phone, large phone and tablet: nothing overlaps, nothing is cut off, no sideways scrolling.
- Larger system text size: still readable and usable.
- Screen reader: every control has a role and a spoken label.
- Reduced motion: animated things show a still state.
- Touch targets at least 44×44.

## Notes

- Expo Go cannot show the real right-to-left switch. Arabic layout must be rechecked in a development build.
- Maestro flows use `appId: host.exp.Exponent` (Expo Go) until the app has its own bundle ID.
