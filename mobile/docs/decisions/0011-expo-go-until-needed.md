# 0011 — Use Expo Go until a development build is needed (switched 2026-11-06)

**State:** Replaced on 2026-11-06: the app now runs as a development build (see "The switch" below). First accepted 2026-11-05.   **Date:** 2026-11-05

**In plain words:** for now we test the app inside Expo Go, a ready-made app from the App Store. We switch to our own developer version of the app (a "development build", using `expo-dev-client`) only when something we are building truly cannot work in Expo Go.

## The switch (2026-11-06)

The owner approved moving to a development build now, before sign-in is built, because most triggers below were close: Face ID for sign-in (6), the app's own name and ID (4), real Arabic checks (2), EAS Observe (7) and push (1). Expo's own advice is a development build for any app headed to the stores. Waiting longer would leave more screens unchecked in the real setup.

- **Name:** Al Leith Racing. **ID (iOS and Android):** `com.alleithracing.app`, from the website `al-leithracing.com` (Android does not allow `-`, so it is left out on both). **Link name (scheme):** `alleithracing`. These are permanent once the app is in a store.
- The Apple and Google developer accounts belong to the parent company, Midline Investment (it01@midline-investment.com), so the stores will show Midline Investment as the seller. That does not change the ID.
- Built on this Mac with `npx expo run:ios` (needs Xcode and CocoaPods, both installed). No Expo account is needed for this. Cloud builds with EAS come with the first preview build.
- Daily work is unchanged: `npx expo start`, then `i`. Instant reload still works. A rebuild is needed only after adding a library with native code, changing native settings in `app.json`, or upgrading Expo.
- `ios/` and `android/` are generated from `app.json` (Continuous Native Generation), never edited by hand and never committed.
- Maestro flows now open `com.alleithracing.app` instead of Expo Go.

## What we first decided (2026-11-05)
- Stay on **Expo Go** by default.
- Move to a **development build** (`expo-dev-client`, built on this Mac with `npx expo run:ios`) only when one of these happens:
  1. We build **push notifications** (`expo-notifications`).
  2. We must check the **real right-to-left Arabic layout**.
  3. We add a **library with native code** that Expo Go does not include.
  4. The app needs its **own name, icon or ID** (for release, or to point Maestro at the real app).
  5. We must verify the **orientation lock at launch** (see [0010](./0010-tablet-rotation.md)).
  6. We build **Face ID or fingerprint unlock** (see [0013](./0013-sign-in-and-biometrics.md)). Face ID likely does not work in Expo Go. To verify in the docs.
  7. We make the first **preview build for testers**, which also brings **EAS Observe** (speed numbers from real phones, see [performance.md](../performance.md)).
- The owner is told first, with the reason, before the switch (see "Tell first, then change" in `CLAUDE.md`).
- The app name, bundle ID and scheme in `app.json` are chosen at the moment of the switch, not before.

## Pros
- Fastest daily work: nothing to rebuild, no Xcode or CocoaPods needed yet.
- No early decisions about the app's permanent ID.
- Fewer tools and packages to keep secure and updated in the meantime.

## Cons and risks
- Until the switch, **real Arabic layout and the rotation lock at launch are not verified.** The longer we wait, the more screens might need fixing.
- Native problems are found later, when they cost more to fix.
- Maestro flows point at Expo Go and must be updated at the switch.

## Other options we turned down
- **Switch now:** finds native problems earlier, but costs a slow first build, a new tool (CocoaPods) and permanent decisions that nothing needs yet.

## Reconsider when
Any trigger above happens, or the owner wants the Arabic layout checked earlier.
