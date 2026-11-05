# 0001 — Style the app with NativeWind

**State:** Accepted   **Date:** 2026-11-05

**In plain words:** we describe how things look using short class names such as `bg-primary` (main colour as background) instead of long style objects. All colours and sizes live in one file, so changing the brand means editing one place.

## What we decided
Use **NativeWind 4.2.7** (it brings **Tailwind CSS 3.4** to phone apps). Every design value comes from `src/constants/tokens.json`. Default Tailwind values (`p-4`, `bg-blue-500`) are switched off, so only our own values exist.

## Pros
- Quick to write and to read; the website also uses Tailwind, so it feels familiar.
- One file for design values: no colour or gap written twice.
- A value that is not in the design file simply does not work, so nobody can sneak in a random colour.
- Light and dark switch automatically, without extra classes in every component.
- A stable, released version (v4.2.7).

## Cons and risks
- One more tool to keep updated, and it adds a build step.
- NativeWind 5 (on Tailwind 4) is coming, so a move will be needed later.
- Some phone screens drawn outside the main view (certain pop-ups) do not get the light/dark colours automatically.
- Web builds needed a special setting (`darkMode: 'class'`) to avoid a crash. Found and fixed during testing.

## Other options we turned down
- **Plain React Native styles:** no extra tool, but every colour and gap is typed by hand and drifts.
- **NativeWind 5 release candidate:** newer, but not finished, so not safe for a real app.
- **Other styling libraries (Tamagui, Unistyles):** powerful, but heavier to learn and not what the website uses.

## Reconsider when
NativeWind 5 becomes a stable release (plan the move), or an Expo or React Native upgrade breaks NativeWind 4.
