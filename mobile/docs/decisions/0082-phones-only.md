# 0082 — Phones only: no tablets

**State:** Accepted (owner's choice, 2026-12-18)   **Date:** 2026-12-18

**Update 2026-12-23:** The tablet code was removed on 2026-12-20 (issue #360, now closed).

**In plain words:** the app is made for phones and will only be released for phones. We stop designing, building and testing for tablets (iPad and Android tablets). The app is always upright. This replaces [0010](./0010-tablet-rotation.md), which let tablets turn sideways.

## What we decided

- **No tablet work:** no tablet layout, no `tablet:` class, no tablet screenshot, no tablet device check.
- **One layout:** the phone layout, from the smallest phone (320 wide) to the largest (about 440 wide).
- **Always upright:** portrait on every device.
- **In the stores:** iPhone only on Apple (`ios.supportsTablet: false`; screenshots for iPhone only). On Google Play, tablets are left out of the device list in the Play Console when the app is released. Apple still lets an iPhone-only app run on an iPad as a small phone window; that is expected and not supported.
- **Rotation for video stays:** `app.json` keeps `orientation: default` and the app locks itself upright at start, so a full-screen video can still turn sideways ([0030](./0030-tap-to-play-videos.md)). With a portrait-only app setting the iPhone would never allow that.
- **The code does not change in this decision.** Taking out the tablet code (the `tablet:` classes, the `tablet` breakpoint, the rotation lock, the iPad checks in the Maestro flows, the iPad parts of the per-screen docs) is its own piece of work, issue #360.

## Pros

- Less to design, build and test: every screen has one layout.
- Smaller, simpler code: no second set of classes on every screen.
- Faster device checks before a release.

## Cons and risks

- A member who opens the app on an iPad sees a phone-sized window, and a tablet owner on Android may not find the app on Google Play.
- If tablets are wanted later, every screen needs a layout made for them. That is more work than keeping them from the start.

## Other options we turned down, and why

- **Keep tablets, but check them less:** still needs layouts and tests on every screen for a device nobody uses for this app.
- **Support tablets with the phone layout stretched:** looks broken on a large screen and still needs checking.

## Reconsider when

A real member group asks to use the app on a tablet.
