# Config files

**What they are:** settings files that aren't features, but keep the project running. They live in the `mobile/` folder.

| File | What it controls |
|---|---|
| **app.json** | The app's identity and look as the phone sees it: name, version, icon, splash picture and color, portrait-only, automatic light/dark, Android icon layers, the router, and two switches (see below). |
| **package.json** | The list of tools the app is built with, their versions, and the short commands (`npm run start`, `npm run ios`, `npm run android`, `npm run web`). It still lists tools the starter came with (animation, images, icons) that the blank app does not use yet; they are kept for the real screens. |
| **package-lock.json** | The exact version of every tool, so everyone gets the same thing. Never edit by hand. |
| **tsconfig.json** | The strict code checker's settings, plus a shortcut: `@/` means the `src/` folder, so imports stay short. |
| **expo-env.d.ts**, `.expo/` | Files Expo writes by itself. Leave them alone. |
| **AGENTS.md** | General Expo rules for AI helpers working on the app. |
| **CLAUDE.md** | The Al Leith Racing rules for the app (structure, design, languages, testing). |
| **.claude/settings.json** | Turns on the official Expo helper plugin. |
| **LICENSE**, **README.md** | Starter license; the short project intro. |

## Two switches in app.json worth knowing

- **typed routes:** a misspelled screen address is caught while writing, not after the app is running.
- **React Compiler:** the app speeds itself up automatically, so there is no need to hand-tune.

## What is *not* in the folder: `ios/` and `android/`

The phone-specific projects are not stored. Expo builds them from `app.json` when needed. So native settings are changed in `app.json`, never in those folders.

## Adding a package

Always use `npx expo install <name>`, never plain `npm install`. It picks the version that matches this app's Expo release. If a package contains phone-native code, Expo Go may not run it and a "development build" is needed.
