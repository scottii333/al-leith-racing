# Config files

**In plain words:** settings files that aren't features, but keep the project running. They live in `mobile/`.

| File | What it controls |
|---|---|
| **app.json** | The app's identity as the phone sees it: name, version, icon, launch picture and colour, screen rotation (always upright, see [decision 0082](./decisions/0082-phones-only.md)), automatic light/dark, the store answers (see [releasing.md](./releasing.md)), the router, language support (English and Arabic, right-to-left allowed), and two switches (below). |
| **app.config.ts** | Reads `app.json` and adds what differs per build type (name, ID, link start, Android permissions and the developer link start removed from store builds), and stops a build that points at the wrong server or sign-in pool. Expo loads only this file, so its rules live in it. Its test is `config/app-config.test.ts`. See [environments.md](./environments.md). |
| **eas.json** | The three build types for Expo's cloud builds (development, preview, production): their update channel, environment and `APP_VARIANT`. No secrets. See [releasing.md](./releasing.md). |
| **package.json** | The tools the app is built with, their versions, and the commands (`start`, `check`, `format`, `typecheck`, `lint`, `comments:check`, `words:check`). |
| **package-lock.json** | The exact version of every tool. Never edit by hand. |
| **tsconfig.json** | The strict code checker's settings, plus a shortcut: `@/` means the `src/` folder. |
| **tailwind.config.js** | Turns `src/constants/tokens.json` into style classes. Holds no values itself. See [design-system.md](./design-system.md). |
| **babel.config.js**, **metro.config.js** | Switch on NativeWind in the build. Rarely edited. `metro.config.js` also gives NativeWind's helper library a quiet copy of React Native (`metro-quiet-react-native.js`), so the console does not print "ImageBackground is deprecated" every start. Nothing in the app uses ImageBackground. Remove both when a newer NativeWind no longer does it. |
| **global.css** | The required Tailwind entry file. Never edited. |
| **nativewind-env.d.ts** | Lets the code checker understand `className`. Generated; commit it, don't edit it. |
| **eslint.config.js** | The code rules that fail `npm run check`: function and file length, no `any`, no hex colours, no left/right classes, layer boundaries. See [conventions.md](./conventions.md). |
| **.prettierrc**, **.prettierignore** | Automatic formatting and Tailwind class order (`npm run format`). |
| **expo-env.d.ts**, `.expo/` | Written by Expo itself. Leave them alone. |
| **AGENTS.md** | General Expo rules for AI helpers. |
| **CLAUDE.md** | The project rules and priorities. |
| **.claude/settings.json** | Turns on the official Expo helper plugin. |
| **scripts/generate-docs.mjs** | Builds `docs/generated/app-map.md` (screen map and layer map) from the code. See [README.md](./README.md). |
| **scripts/check-words.mjs**, **scripts/word-rules.js**, **scripts/words-to-shorten.json** | `npm run words:check`: fails when a word in `src/messages` is longer than its limit, has filler, or repeats another key ([conventions.md](./conventions.md) rule 9, [decision 0065](./decisions/0065-short-words-check.md)). `word-rules.js` holds the rules and its test sits next to it; `words-to-shorten.json` lists the older words still to shorten. |
| **scripts/check-comments.mjs**, **scripts/comment-rules.js** | `npm run comments:check`: fails when a code comment in `src/` has more than 2 sentences ([conventions.md](./conventions.md) rule 2, [decision 0041](./decisions/0041-comment-length-check.md)). `comment-rules.js` holds the sentence counter and its test sits next to it. |
| **docs/package.json**, **docs/.vitepress/** | The documentation website (VitePress with diagrams). Its own small package, never part of the app. It opens only at `http://localhost:5173`. The sidebar builds itself from the files. |
| **jest settings (in package.json)**, `*.test.ts` files (and `scripts/*.test.js`) | The automatic logic tests. See [testing.md](./testing.md). |
| **../.github/dependabot.yml** | The weekly robot that proposes tool updates. See [maintenance.md](./maintenance.md). |
| **.maestro/** | The automatic end-to-end checks (see [testing.md](./testing.md)), and `test-log.json`: what was tested on which phone, and when. |
| **scripts/what-to-test.mjs**, **scripts/what-to-test-rules.js** | Reads that log and says what to test again, writes new results and `docs/test-status.md` ([decision 0124](./decisions/0124-a-log-of-what-was-tested.md)). Run by hand; not a command in `package.json`, because a change there counts as a new build. |
| **LICENSE**, **README.md** | Starter license; the short project intro. |

## Two switches in app.json worth knowing

- **typed routes:** a misspelled screen address is caught while writing.
- **React Compiler:** the app speeds itself up automatically, so there is no need to hand-tune.

## What is *not* in the folder: `ios/` and `android/`

The phone-specific projects are generated by Expo from `app.json` and `app.config.ts` when needed. Change native settings in `app.json` (or `app.config.ts` when they differ per build type), never in those folders.

## Adding a package

Always `npx expo install <name>`, never plain `npm install`, so the version matches this Expo release. Read [security.md](./security.md) first. If a package contains phone-native code, Expo Go may not run it and a development build is needed (see [releasing.md](./releasing.md)).
