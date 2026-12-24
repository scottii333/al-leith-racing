# 0126 — Android's recent-apps screen hides a member's pages, and screenshots keep working

**State:** Accepted, built; not tried on a phone yet   **Date:** 2026-12-24   **Builds on:** [0013](./0013-sign-in-and-biometrics.md) (the lock, and the iPhone's cover)

**In plain words:** Android keeps a picture of the last page of every app, and shows it on the screen where you switch between apps. While someone is signed in, Android now shows an empty page there instead. Members can still take their own screenshots. Visitors see no change: their pages are public.

## What we decided

- **Our own small Android module**, `modules/recents-cover/` (Kotlin, under 100 lines, no new package). `src/features/launch/recents-cover.ts` switches it on at sign-in and off at sign-out. A change to the module needs a new build.
- **It counts for every window of the app,** also the full-screen video, which is a window of its own. A window that Android closes and opens again gets it too.
- **What it does depends on the Android version** (the app runs on Android 7 and newer):

| Android | What the app does | What a member gets |
|---|---|---|
| 13 and newer | Tells Android never to keep a picture of our pages (`setRecentsScreenshotEnabled`) | An empty page in recent apps, however they leave. Screenshots, screen sharing and casting work as before |
| 12 and older | Has no such setting. The app forbids all pictures (`FLAG_SECURE`) from the moment it is left until it is back | An empty page when they leave with the Home button. After a swipe, and on some versions after the recent-apps button, the last page can still show: Android then takes its picture before it tells the app. Screenshots inside the app work as before |

- The empty page has the app's plain background, not the crest: Android draws it, not the app.
- The card can still show the live app while a finger holds the swipe, and on some phones for as long as the recent-apps screen is open straight after our app. That is the open app itself, not a kept picture.

## Pros (what we gain)

- Works with and without the fingerprint lock, and before the 60 seconds of the lock are over.
- Never blocks a member's own screenshot, and nothing flickers: there is no cover to draw.
- No package, no permission, no cost.

## Cons and risks (what it costs)

- Kotlin code of our own to look after, and a new build for each change.
- Android 12 and older are only partly covered.
- While the app is left on Android 12 and older, our half of a split screen can be black in a screenshot or on a TV.

## Other options we turned down, and why

- **Forbid all pictures the whole time someone is signed in (`FLAG_SECURE`):** covers every Android version and every way of leaving, but members could no longer take a screenshot of their own horse or race, or show the app on a TV or in a video call. It stays possible for Android 12 and older only, if the owner wants that.
- **Nothing on Android 12 and older:** the simplest, but the Home button would then keep the picture for no reason.
- **Forbid pictures when the window loses the focus:** reacts earlier on some phones, but also blocks screenshots while one of our own popups or the notification shade is open, and differs per phone maker.
- **The iPhone's way, a cover with the crest:** on Android the app is told too late to draw it.
- **The package `expo-screen-capture`:** on Android it only has the full block of the first option.
- **Leave the app out of the recent-apps screen:** members could not switch back to it.

## Sources

- [Android's own page on `setRecentsScreenshotEnabled`](https://developer.android.com/reference/android/app/Activity#setRecentsScreenshotEnabled(boolean)) and its page on [`FLAG_SECURE`](https://developer.android.com/security/fraud-prevention/activities).
- When Android 10 and 12 take the picture: read in Android's published code (`TaskSnapshotController`, `RecentsAnimationController`, and the swipe code of `Launcher3`), 2026-12-24. Phone makers may differ.

## Reconsider when

The app no longer runs on Android 12 and older (then the second row goes), or the owner wants screenshots of members' pages blocked.
