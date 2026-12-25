# Al Leith Racing — Mobile App Guide

A map of how the phone app is built. Every doc here says what a piece is, where it is, and what it connects to. A non-programmer can read it; an AI agent should read it first.

**The rule:** whenever a piece is added or changed in a real way, its doc and this page are updated in the same change.

> **In plain words:** this folder explains the phone app so that anyone, including non-technical readers, can understand it. New to a word? See the [glossary](./glossary.md).
>
> **Where things stand (2026-12-23):** the app's screens, navigation, both languages and both themes are built. Sign-in (and Face ID or fingerprint) uses Amazon Cognito in the development AWS account. Our own API in `backend/` ([decision 0049](./decisions/0049-nestjs-api-setup.md)) serves the members' area and the public content. It runs on this computer for development and on AWS for Preview; production is not set up yet ([decision 0035](./decisions/0035-aws-only.md)). Status per part: [system-overview.md](./system-overview.md).

## Start here (rules and decisions)

| Read this | When |
|---|---|
| [../CLAUDE.md](../CLAUDE.md) | Always first. Priorities and the rules in one screen. |
| [spec.md](./spec.md) | The single source of truth: what the app does, who may do what, the numbered business rules and their tests, and where every other part of the specification lives |
| [system-overview.md](./system-overview.md) | To see the whole system: parts, backend, environments, what is built vs planned |
| [data-flow.md](./data-flow.md) | To see what happens after a tap and where the data goes |
| [database.md](./database.md) | To see the database: every table, who may change it, and where data crosses a trust boundary |
| [architecture.md](./architecture.md) | Before adding a file or a feature: layers, folders, boundaries |
| [responsive.md](./responsive.md) | Before designing any screen: the phone rules (phones only, no tablets) |
| [design-system.md](./design-system.md) | Before styling a screen: tokens and the "modern, not generic" design review |
| [performance.md](./performance.md) | Before adding a list, image, animation or package: the speed limits |
| [standards.md](./standards.md) | To see which public standards we follow (security, accessibility, documentation…) |
| [maintenance.md](./maintenance.md) | To keep tools updated and secure |
| [glossary.md](./glossary.md) | Any word you don't know |
| [conventions.md](./conventions.md) | Before writing code: comments, functions, names, styling |
| [security.md](./security.md) | Before touching sign-in, data, keys or packages |
| [how-we-protect.md](./how-we-protect.md) | To see, in plain words, what someone could try against the app and what stops it. No technical background needed |
| [testing.md](./testing.md) | Before calling anything done |
| [test-status.md](./test-status.md) | What was tested, on which phone and when (made by `node scripts/what-to-test.mjs`) |
| [environments.md](./environments.md) | Before using a database or keys (development vs live) |
| [aws-setup.md](./aws-setup.md) | Before changing or checking anything in AWS: every setting made by hand, and why |
| [../../backend/docs/](../../backend/docs/architecture.md) | Before working on our API: how it is built, its security list and its tests |
| [deploy-flow.md](./deploy-flow.md) | To see who presses what from this computer to the stores, and how testers and reviewers are kept on the right data |
| [go-live.md](./go-live.md) | The one ordered list from "production does not exist" to both stores: every step with what to click or type, what you should see, the price, and done or not |
| [releasing.md](./releasing.md) | Before building for the stores |
| [store-review-access.md](./store-review-access.md) | Which system testers and store reviewers use, the sign-in texts to paste in both stores, and how the systems are kept apart |
| [store-listing.md](./store-listing.md) | The texts, form answers and screenshot list to paste in the App Store and Google Play, in English and Arabic, and what still waits for the owner |
| [privacy-facts.md](./privacy-facts.md) | What the app collects, why, where and for how long: the facts behind the Privacy page and the store privacy forms |
| [decisions/](./decisions/README.md) | Before proposing a different tool or structure |

## See it as a website (diagrams included, local only)

From `mobile/`, run `npm run docs`, then open `http://localhost:5173`. It always uses that address and works only on this computer: it is never published, because it describes how the system is built. The same pages and diagrams also show in GitHub and in the VS Code Markdown preview.

Two kinds of diagrams, both kept current by rule:

| Kind | Where | How it stays true |
|---|---|---|
| **Generated** screen map and layer map | [generated/app-map.md](./generated/app-map.md) | Built from the code by `npm run docs:generate`. `npm run check` fails if it is stale. |
| **Hand-drawn** system overview and data flow | [system-overview.md](./system-overview.md), [data-flow.md](./data-flow.md), and the "Flow" section of each feature doc | Updated in the same change as the code (rule in `CLAUDE.md`, part of "done"). |

## "Where do I find..." — about the app itself

| I'm looking for... | Short answer | Read more |
|---|---|---|
| What opens first, and how screens are found | The outer frame plus one file per screen | [entry-point-and-routing.md](./entry-point-and-routing.md) |
| What visitors see on Home: latest result, latest wins, numbers, team, our story, the policy links | `src/features/home/` | [home-screen.md](./home-screen.md) |
| The page for one win: photo, facts, a short note | `src/features/wins/` | [race-report.md](./race-report.md) |
| The trainers by country, and a trainer's sheet with a short bio and horses | `src/features/team/` | [team-screen.md](./team-screen.md) |
| Wins: results at a glance, filters, every win by season | `src/features/wins/` | [wins-screen.md](./wins-screen.md) |
| The public wins, Team trainers, horses and stable numbers as one answer from our server (reader, loader, bundled snapshot) | `src/lib/content/`, `src/lib/api/client.ts` (`createPublicClient`), `scripts/content-snapshot.mjs` | [data-flow.md](./data-flow.md#9-reading-the-public-wins-team-and-horses-reading-and-the-public-screens-built-2026-12-20), [decision 0092](./decisions/0092-cms-for-public-content.md) |
| The first screen with the photos and the slide to start | `src/features/home/` | [welcome-screen.md](./welcome-screen.md) |
| The public bottom menu (Home, Team, Game, Wins, Sign in) and the top of Home | `src/app/(tabs)/` | [navigation.md](./navigation.md) |
| The horse game: the Game tab, and the race itself (made in the top folder `game/`) | `src/features/game/`, `src/app/(tabs)/game-tab.tsx`, `src/app/game.tsx` | [decision 0118](./decisions/0118-horse-game-in-the-app.md), `game/README.md` |
| Search: quick picks (horses, trainers, places) before typing; wins and trainers as photo cards, with All / Wins / Team chips | `src/app/search.tsx`, `src/features/search/` | [search-screen.md](./search-screen.md) |
| The sign-in screen, and real sign-in (role from the pass, pass kept in secure storage) | `/sign-in`, `src/features/sign-in/`, `src/lib/auth/`, `src/lib/config.ts` | [sign-in.md](./sign-in.md), [decision 0028](./decisions/0028-real-sign-in.md) |
| The Community rules screen before the members' area, and the rules' version | `src/features/community-rules/`, `src/app/members/_layout.tsx`, `src/messages/*.json` (`communityRules.*`) | [sign-in.md](./sign-in.md#community-rules-before-the-members-area), [decision 0076](./decisions/0076-community-rules.md) |
| Members' Races tab: a trainer's own races and Add a race; an owner sees every trainer's races, with search, filter and sort; one race on its own page | `src/features/races/`, `src/lib/api/races.ts`, `src/lib/api/trainer-races.ts`, `src/lib/data/trainer-races.ts` | [races-screen.md](./races-screen.md) |
| The members' area after sign-in: Home feed, Races, Trainers (owners), Horses, Account, and which menu items each role gets | `src/app/members/`, `src/features/members/` | [members-area.md](./members-area.md) |
| Members' Horses tab, a horse's page, profiles (Account), Edit profile, the Trainers row and page | `src/features/horses/`, `src/features/horse-wins/` (a horse's Record), `src/features/profile/`, `src/features/community/` | [horses-and-profiles.md](./horses-and-profiles.md) |
| A post's own page, comments and likes, Notifications, New post, Settings (password, Face ID, language, contact, sign out, delete account) | `src/features/post/`, `src/features/notifications/`, `src/features/new-post/`, `src/features/settings/` | [posts-notifications-settings.md](./posts-notifications-settings.md) |
| The system admin's tools: Members, a member's page, Invite, Correct name, Remove access, Admin record | `src/features/admin/`, `src/app/members/(home,races,trainers,horses,account)/admin-*` | [admin.md](./admin.md) |
| Opening a tapped notification (the Test notifications page was removed 2026-12-20), and telling our server about this iPhone for push | `src/lib/notifications/`, `src/lib/api/devices.ts` | [posts-notifications-settings.md](./posts-notifications-settings.md), [decision 0102](./decisions/0102-real-push-notifications-iphone-first.md) |
| The development test accounts (admin, owner, trainer) and the roles | The development Cognito pool; roles in our API's database (`backend/`) | [local-accounts.md](./local-accounts.md) |
| Colours, spacing, text sizes | One JSON file | [design-system.md](./design-system.md) |
| The button and text box | `src/components/ui/` | [shared-pieces.md](./shared-pieces.md) |
| The public bottom menu and the members' Android menu, their shrink and hold-and-slide | `src/components/navigation/` | [navigation.md](./navigation.md) |
| Apple's own tab bar for both bottom menus on newer iPhones (our Swift code; a change needs a new build) | `modules/glass-tab-bar/` | [navigation.md](./navigation.md), [decision 0062](./decisions/0062-apple-tab-bar-on-its-own.md) |
| What Android's recent-apps screen shows of a member (our Kotlin code; a change needs a new build) | `modules/recents-cover/`, `src/features/launch/recents-cover.ts` | [security.md](./security.md), [decision 0126](./decisions/0126-android-recent-apps-hide-members-pages.md) |
| The words in English and Arabic | `src/messages/` | [translations.md](./translations.md), review tool: [words-review.md](./words-review.md) |
| Settings files (not features) | Config files | [config-files.md](./config-files.md) |

## How the project is organised

All paths are inside `mobile/`. Full rules in [architecture.md](./architecture.md).

| Folder | What lives there | Exists now? |
|---|---|---|
| `src/app/` | Screens. One file = one address. `_layout.tsx` is the frame. | Yes |
| `src/features/<name>/` | Everything for one feature | Yes, one folder per feature |
| `src/components/ui/` | Small blocks used by several features | Yes: button, text field |
| `src/components/navigation/` | The bottom menu (`FloatingTabBar`), its shrink while scrolling, the sliding highlight and hold-and-slide, with their tested rules | Yes ([decisions 0053](./decisions/0053-android-floating-capsule.md), [0061](./decisions/0061-public-menu-shrinks-on-scroll.md), [0062](./decisions/0062-apple-tab-bar-on-its-own.md) and [0069](./decisions/0069-members-menu-floats.md)) |
| `modules/` | Our own small native modules. `glass-tab-bar/` (Swift): Apple's tab bar for both bottom menus. `recents-cover/` (Kotlin): Android's recent-apps screen. A change here needs a new build (`npx expo run:ios` or `run:android`) | Yes (decisions [0062](./decisions/0062-apple-tab-bar-on-its-own.md) and [0126](./decisions/0126-android-recent-apps-hide-members-pages.md)) |
| `src/components/shared/` | Larger shared pieces | Not yet |
| `src/hooks/` | Shared helpers that read the phone's settings | Yes |
| `src/lib/` | Facts and types, sign-in, storage, data access, config. The only place that knows the cloud provider. | Yes |
| `src/constants/` | `tokens.json` (every design value) and `theme.ts` | Yes |
| `src/i18n/`, `src/messages/` | The words, English and Arabic | Yes |
| `assets/images/` | App icon, launch picture (photos later) | Yes (icons only) |
| `src/assets/` | Pictures used on screens: logo, photos, the profile cover (`profile/cover.jpg`), and our own menu icons (`icons/`, the Android horse). The win and team photos have small copies in `thumbs/`: after adding or changing one of those photos, run `node scripts/make-thumbnails.mjs` and add its `thumb` next to its `photo` in `src/lib/data/` | Yes |
| `.maestro/` | Automatic checks that tap through the app | Yes, one flow file per feature |
| `docs/` | This guide | Yes |

## Common updates — what to edit

| To... | Edit |
|---|---|
| **Change a colour, gap or text size** | `src/constants/tokens.json` (then [design-system.md](./design-system.md)) |
| **Change any wording** | `src/messages/en.json` and `ar.json` together |
| **Add a screen** | A new file in `src/app/` (the name is the address), its feature folder, words, a Maestro flow, a doc, and a row here. A members' page that belongs to Trainers, Horses or Account also goes in `src/features/launch/link-tab.ts`, so links open it in its tab |
| **Change the app's name, icon or launch colour** | `app.json` and `assets/images/`. See [config-files.md](./config-files.md). |
| **Point the app at a different Cognito pool or API address** | `mobile/.env.development.local` (copy `.env.example`), then restart the dev server. See [environments.md](./environments.md). |
| **Add a package** | `npx expo install <package>`, never plain `npm install`. Read [security.md](./security.md) first. |

## Commands (from `mobile/`)

| Command | Does |
|---|---|
| `npm run start` | Start the dev server, then press `i` (iPhone simulator) or `a` (Android) to open our development build |
| `npx expo run:ios` | Build and install the development build. Only the first time, after adding a library with native code, or after changing native settings in `app.json`. After an `app.json` change, run `npx expo prebuild --platform ios` first: once the `ios/` folder exists, `run:ios` does not rewrite it, so the new setting would be missing (seen 2026-12-05 with the Face ID message) |
| `npm run check` | Types, lint rules, formatting, comment length (`npm run comments:check`), short words said once (`npm run words:check`), the automatic tests and "is the generated map current". Run before saying "done". |
| `npm run words:review` | Manual only, needs the OpenAI key: asks an AI whether the Arabic words match the English and writes a report to `.words-review/` ([words-review.md](./words-review.md)). Never part of `npm run check` |
| `npm test` | Only the automatic logic tests |
| `node scripts/what-to-test.mjs` | What to test again on a phone, and what is still good ([testing.md](./testing.md#before-you-test)) |
| `npm run deps:check` | Are the packages the right versions, and any serious security findings? |
| `npm run docs` | Open the documentation website with diagrams |
| `npm run docs:generate` | Rebuild the generated screen and layer maps from the code |
| `npm run format` | Fix formatting and Tailwind class order |
| `npx expo-doctor` | Check packages and config |
