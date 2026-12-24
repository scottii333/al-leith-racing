# 0023 — An English / Arabic switch inside the app

**State:** Accepted (chosen by the owner, 2026-11-07), partly replaced by [0044](./0044-language-switch-keeps-session.md): only an English / Arabic switch reloads now, and the person stays signed in   **Date:** 2026-11-07

**In plain words:** members can choose the app's language in Settings: the same as the phone, English, or Arabic. The choice is remembered, and the app restarts once so the layout turns right to left for Arabic.

## What we decided
- Settings › Language offers three choices: **Same as my phone** (the default), **English**, **العربية**.
- The choice is saved with `expo-sqlite`'s simple key-value store (`src/lib/language-choice.ts`). It is not private, so it does not go in the secure store.
- Changing it asks first, saves, sets the layout direction (`I18nManager.forceRTL`) and restarts the app with `reloadAppAsync()` from the `expo` package. The phone only flips the layout when the app starts.
- When the app opens, `src/hooks/use-language-direction.ts` checks the layout matches the language in use, and restarts once if it does not. Since 2026-12-24 this includes "Same as my phone": an earlier choice stays saved in the phone's own layout switch, so Arabic words could show left to right. It never restarts twice in a row: a small note on the phone stops it until the layout fits, and if the restart did not help, the layout is asked for again at the next start.

## Pros (what we gain)
- The owner's choice: members switch without leaving the app.
- Both packages are official Expo ones. `reloadAppAsync` is part of `expo` itself, so no extra package is needed for the restart.
- A choice that cannot be read (an old or damaged value) falls back to the phone's language.

## Cons and risks (what it costs)
- The app restarts once when the language changes (a second of white screen).
- `expo-sqlite` has native code, so the development build had to be rebuilt once.

## Other options we turned down, and why
- **The phone's own per-app language setting** (iPhone and Android 13+): the most native and needs no code, but the owner wanted the switch in the app.
- **`expo-updates` to restart:** it cannot restart a development build, and `reloadAppAsync` already does the job. We will add `expo-updates` when over-the-air updates are set up.
- **AsyncStorage:** a community package; `expo-sqlite`'s store is official and gives the same simple API.
- **Switching without a restart:** the words could change at once, but the layout direction would stay wrong for Arabic until the next start.

## Reconsider when
A third language is added, or members ask for the language to follow their account on every device (then it is saved on our server).
