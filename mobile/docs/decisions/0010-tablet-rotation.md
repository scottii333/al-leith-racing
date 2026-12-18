# 0010 — Phones stay upright, tablets may rotate

**State:** Replaced by [0082](./0082-phones-only.md) (2026-12-18). Was: Accepted (approved by the project owner, 2026-11-05)   **Date:** 2026-11-05

**In plain words:** on a phone the app always stays upright (portrait). On a tablet, the app may turn to any direction, because people use tablets sideways too.

## What we decided
- `app.json`: `orientation` is `default` (not locked) and `ios.supportsTablet` is on.
- A small piece of code (`src/hooks/use-orientation-lock.ts`) locks **phones** to portrait when the app starts. Devices known to be tablets, desktop or TV screens are left free. If the device type is not known, we treat it as a phone.
- Uses the package `expo-screen-orientation`.

## Pros
- Tablets get a proper landscape experience; phones keep the simpler upright layout.
- One rule for both iPhone and Android.
- No extra native settings to maintain.

## Cons and risks
- The lock happens after the app starts, so a phone held sideways may flash landscape for a moment. A launch-time setting exists (`initialOrientation` in the plugin) but needs a development build to check. **To verify.**
- On iOS 27, Expo says a lock "may have no effect" for apps that can be resized, so tablet windows may behave differently. **To verify.**
- Android 16 changes how large screens treat orientation locks. Not covered in the Expo docs we read. **To verify.**
- Every screen must also be checked in landscape on tablets.
- The runtime lock could not be tried in the simulator here (no way to rotate it from the command line), so only the decision logic is tested automatically.

## Other options we turned down
- **Everything rotates (including phones):** simplest, but small phones in landscape with the keyboard open are very cramped.
- **Portrait only everywhere:** simplest, but poor on tablets and against Apple's expectations for iPad apps.
- **Per-device native settings in `ios.infoPlist`:** Expo's docs mention the key but give no example; skipped to avoid guessing.

## Update

One exception (2026-11-09): a video in full screen may turn sideways on a phone, then the app goes back upright. See [0030](./0030-tap-to-play-videos.md).

## Reconsider when
A development build shows a launch flash on phones, or iOS 27 / Android 16 ignore the lock on tablets in a way that breaks layouts.
