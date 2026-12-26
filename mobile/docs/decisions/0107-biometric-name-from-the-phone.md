# 0107 — The unlock names the phone's own way: Face ID, Touch ID or fingerprint

**State:** Accepted (owner, 2026-12-20)   **Date:** 2026-12-20   **Related:** [0013](./0013-sign-in-and-biometrics.md), [0084](./0084-face-id-question-after-sign-in.md)

**In plain words:** the app said "Face ID" on every iPhone, but an iPhone SE has Touch ID, and Android phones have a fingerprint or a face unlock. The app now asks the phone which one it has and uses the right word in the Settings switch, the unlock screen and the "next time?" question.

## What we decided
- **One new package: `expo-local-authentication` (58.0.3, the version Expo SDK 58 picks).** The app only reads which kinds the phone has (`supportedAuthenticationTypesAsync`). It does not ask for the face or fingerprint itself: the unlock still goes through `expo-secure-store` as decided in 0013.
- **The words:** iPhone with a face: "Face ID". iPhone with a fingerprint: "Touch ID". Android: "fingerprint", "face unlock", or "fingerprint or face" when it has both. Anything unknown: "fingerprint or face". "Face ID" and "Touch ID" stay as written in Arabic too; the Android words are "بصمة الإصبع" and "التعرّف على الوجه".
- **One place:** `src/lib/auth/biometric-kind.ts` reads and remembers the answer; `src/hooks/use-biometric-name.ts` turns it into the word. The sentences use a `{type}` blank. Until the phone answers, an iPhone shows "Face ID" and an Android phone "fingerprint or face", as before.
- **No new permission text.** The Face ID permission text is already set through the `expo-secure-store` plugin in `app.json`. The new package's own plugin is not added, since it would only repeat it. Its Android permissions (`USE_BIOMETRIC`, `USE_FINGERPRINT`) come with the package.

## Pros (what we gain)
- The right word on every phone, and the right icon (face or fingerprint) on the Settings switch.
- A small, official Expo package that fits SDK 58.
- Tests cover every kind and the fallback.

## Cons and risks (what it costs)
- **It is a native module, so every build that is already installed must be rebuilt:** the development builds (`npx expo run:ios` and `npx expo run:android`) and the Preview and TestFlight builds. The package is loaded only when the name is asked for, so an old build still opens and keeps the old words (Face ID on iPhone, fingerprint or face on Android) until it is rebuilt.
- One more package to keep updated (Dependabot weekly).
- Android phones with both a fingerprint and a face show "fingerprint or face", since the phone does not say which one the person enrolled.

## Other options we turned down, and why
- **Guess from the phone model:** a list of iPhone models would need updating each year.
- **Keep "Face ID" everywhere:** wrong on iPhone SE and similar, and a reviewer may notice.
- **Ask the phone through `expo-secure-store` only:** it cannot say which kind there is.

## Reconsider when
Expo's secure store can say which kind of unlock the phone has, or Apple or Google change how the kinds are reported.
