# 0052 — Quick fixes over the air: expo-updates

**State:** Accepted (owner's request, 2026-12-10). Ready in the code; linked to Expo on 2026-12-11 (`app.json` has the project number and update address).   **Date:** 2026-12-10

**In plain words:** once the app is in the stores, a small fix (a word, a picture, screen code) can reach people's phones in minutes, without a new store download and without waiting for Apple or Google to review it again. The app checks for a fix when it starts and uses it the next time it opens. This needs Expo's `expo-updates` package.

## What we decided
- **Add `expo-updates`** and send fixes with EAS Update (`eas update`), as planned in [releasing.md](../releasing.md).
- **A fix only reaches phones that can run it.** `runtimeVersion` uses Expo's "fingerprint" rule: Expo reads the phone-side parts of the app and gives them a code. A fix is only sent to builds with the same code. When a phone-side part changes (a new library, a new permission), the code changes too, so old builds never get a fix they cannot run. That change needs a new store build instead.
- **Only screen code, words and pictures** go over the air, never new phone features (root `CLAUDE.md`, DevOps). The store app gets only fixes, words and pictures this way: a new feature or game ships in a store build ([releasing.md](../releasing.md), rule 7, 2026-12-26).
- **The address of the update server** is added by `npx eas-cli@latest update:configure` after `eas init`, because it contains the project ID.

## Pros (what we gain)
- Fixes reach people in minutes instead of days, without a store review for small changes.
- A bad fix can be rolled back on Expo's dashboard: phones go back to the previous version.
- The fingerprint rule makes mistakes hard: a fix that needs new phone-side code cannot reach a build without it.

## Cons and risks (what it costs)
- **One more package** with phone-side code: the development build must be built again once.
- **One more part to look after:** each fix is a release of its own. It is checked in a preview build first, like any release.
- **Apple and Google rules:** a fix may not change what the app is for. Small fixes are fine; new features go through a store review.
- **The fingerprint code is not readable by people.** The version people see (`version` in `app.json`) is still the one we change by hand.

## Other options we turned down, and why
- **No over-the-air fixes:** every typo would need a store review (often one to two days on iPhone).
- **The "appVersion" rule** (a fix reaches every build with the same version number): simpler to read, but a person must remember to raise the version after every phone-side change. If they forget, a fix can reach a build that cannot run it and crash it.
