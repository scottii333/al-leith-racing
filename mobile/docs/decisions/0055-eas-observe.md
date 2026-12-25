# 0055 — Speed numbers from real phones: EAS Observe

**State:** Accepted (approved by the owner 2026-11-06, confirmed and added 2026-12-13)   **Date:** 2026-12-13

**In plain words:** EAS Observe is Expo's service that measures how fast the app really is on people's phones. It times how long the app takes to open, when each screen first shows, and when it can be tapped. So "the app is smooth" becomes a number we can compare from one release to the next. It plays the role Lighthouse plays for the website.

## What we decided
- **Add `expo-observe`** (Expo's own package). All of its set-up lives in one file, `src/lib/observe.ts`, and ESLint stops any other file from importing it (the provider rule in [architecture.md](../architecture.md)).
- **The whole app is wrapped** (`withObserve` in `src/app/_layout.tsx`), so the start-up times are recorded.
- **Per-screen times are on** (the Expo Router integration), so every screen has its own opening time.
- **The first screens say when they are ready** (`<ScreenReady />` on Welcome, Unlock, the public Home and the members' Home). The first one in a session marks the whole app as ready to use.
- **Animation errors are reported** (the Reanimated integration), so a broken animation on someone's phone shows up.
- **Privacy:**
  - What a page is opened with (its `key`, `id`, `kind` or `name`) is never sent. Only the page's pattern is, such as `/member/[key]`. A test reads every page and fails when a new one is not on the list.
  - Network traces stay off, so no record is kept of the addresses the app calls.
  - We send no events of our own.
- **Numbers come only from release builds** (preview and store), never from the development build, which is much slower and would mix up the numbers.

## Pros (what we gain)
- Real numbers for the budget in [performance.md](../performance.md) (open in under 2 seconds, screens usable quickly), from real phones and networks.
- Each release can be compared with the one before, so a slow change is caught early.
- JavaScript errors and crashes on people's phones are recorded as well ([Expo: error reporting](https://docs.expo.dev/eas/observe/errors/)).
- Free on Expo's Free plan up to 100,000 events a month (about 10,000 active users). The Free plan cannot run up extra charges: collection simply stops for the month ([Expo Observe](https://docs.expo.dev/eas/observe/introduction/)).
- It is part of Expo, which we already use, so there is no new company and no new account.

## Cons and risks (what it costs)
- **A new package with phone-side code:** the development build had to be built again on iPhone and Android.
- **The data goes to Expo's servers**, not to our AWS. It holds no personal data: each install gets a random ID that changes when the app is reinstalled, and it is deleted after 90 days.
- **The store privacy answers grow:** performance data, crash data and other diagnostic data, with a random install ID (see [releasing.md](../releasing.md), "Privacy answers").
- **The quota is shared** with Midline Hub, which uses the same Expo organization.
- **Nothing is measured until testers have a preview build.** Until then, speed is checked by hand ([performance.md](../performance.md), "How to check").

## Other options we turned down, and why
- **Flashlight:** gives a Lighthouse-like score, but only on Android and only for one test run on our own phone, not from real people.
- **Sentry or another monitoring company:** a second company, a second account and a cost, for what Observe already covers at our size.
- **Only checking by hand:** cannot see real phones, networks or how releases compare.

## Reconsider when
- The app has more than about 10,000 active users a month (the free quota), or the owner wants the data kept in the UAE.
- Native crash reports need readable stack traces, which Observe does not give yet. A crash tool is then decided with the backend.
