# Al Leith Racing — Mobile App Guide

This is a plain-language map of how the phone app is built. You don't need to know how to code to read it. Every doc here explains what a piece of the app is, where to find it, and what it is connected to.

**Why this exists:** so anyone can answer "where is X?" or "what controls Y?" without digging through code.

**The rule going forward:** every time a piece is added to the app, or an existing piece changes in a real way, this folder is updated in the same change.

> **Where things stand:** the app is a **blank start**. The Expo starter's demo screens, pieces and pictures have all been removed. What is left is one empty screen and the frame around it. Nothing else is built yet.

## "Where do I find..." — quick lookup

| I'm looking for... | Short answer | Read more |
|---|---|---|
| What opens first, and how screens are found | The app's outer frame, plus one file per screen | [entry-point-and-routing.md](./entry-point-and-routing.md) |
| Settings files that aren't "features" but keep the project running | Config files | [config-files.md](./config-files.md) |

One doc is added here for every screen, piece or data file as it is built (same as the website guide in `client/docs/`).

## How the project is organised

All paths are inside `mobile/`. Only the first row exists today; the rest are where things go when they are built.

| Folder | What lives there | Exists now? |
|---|---|---|
| `src/app/` | The screens. One file = one screen. `_layout.tsx` is the frame around them. No facts or wording live here. | Yes: `index.tsx`, `_layout.tsx` |
| `src/components/<screen>/` | Sections that belong to one screen | Not yet |
| `src/components/shared/` | Pieces used on several screens | Not yet |
| `src/components/ui/` | Small building blocks | Not yet |
| `src/constants/` | The theme: colors, spacing, fonts | Not yet |
| `src/hooks/` | Small reusable helpers that read the phone's settings | Not yet |
| `src/lib/` | **The facts** (wins, horses, team, race days). Never imports from components. | Not yet |
| `src/messages/` | **Every word** in English and Arabic | Not yet |
| `assets/images/` | The app icon, launch picture, Android icon layers (and photos later) | Yes (icons only) |
| `.maestro/` | The automatic checks that tap through the app | Not yet |
| `docs/` | This guide | Yes |

## Common updates — what to edit

| To... | Edit |
|---|---|
| **Change what the one screen shows** | `src/app/index.tsx`. |
| **Add a screen** | Add a file in `src/app/` (its file name is its address, so `horses.tsx` becomes `/horses`). Add its words, a test, and a doc here. |
| **Change the app's name, icon or launch color** | `app.json`, and the pictures in `assets/images/`. See [config-files.md](./config-files.md). |
| **Add a package** | Always `npx expo install <package>` (never plain `npm install`), so the version matches the app's Expo version. |

After any change: run `npx tsc --noEmit`, and update the doc for what you changed.

## How the app actually opens, step by step

1. The phone starts the app and shows the launch picture set in `app.json`.
2. The outer frame loads (`src/app/_layout.tsx`).
3. The one screen (`src/app/index.tsx`) is shown: a centered line of text.

## How to run it

From the `mobile/` folder: `npm run start` (then scan the QR code with the Expo Go app, or press `i` for the iPhone simulator, `a` for Android, `w` for the browser).
