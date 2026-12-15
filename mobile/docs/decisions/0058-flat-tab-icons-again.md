# 0058 — Flat icons in the bottom menus again

**State:** Accepted (owner's choice, 2026-12-15). Replaces [0056](./0056-3d-tab-icons.md); the menus follow [0048](./0048-phosphor-icons.md) again.   **Date:** 2026-12-15

**In plain words:** the bottom menus go back to the flat Phosphor icons: an outline when a tab is not chosen, the solid version when it is. The small 3D pictures from 13 December are removed. The owner said the menus do not need 3D, while planning the new public menu (Home, Team, Wins, Sign in) that shrinks as people scroll.

## What we decided
- **Every bottom menu** (public, trainer, owner) uses the flat icons, so the whole app looks the same. The trainers' + stays the flat navy circle ([0040](./0040-icon-menus-and-trainer-plus.md)).
- **Made as before:** `scripts/make-tab-icons.mjs` draws each icon from Phosphor's own drawings as small white pictures that the menu colours itself. Blender is no longer needed; the 3D script was removed (it stays in git history, pull request #146).
- **Done by undoing pull request #146**, so the code and pictures are exactly what was checked on 2026-12-05.

## Pros
- One flat icon style everywhere, matching the rest of the app's icons.
- Lighter: two small pictures per icon instead of four larger ones.

## Cons
- On iPhone, the system's glass menu draws the tabs that are not chosen in black (white in dark mode), not grey. This goes away for the public menu when it is drawn by the app, the next planned step.

## Options not chosen
- **Keep 3D only in the members' menus:** two icon styles in one app would look unplanned.
