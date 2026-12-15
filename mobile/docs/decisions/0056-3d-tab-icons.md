# 0056 — 3D icons in the bottom menus

**State:** Replaced by [0058](./0058-flat-tab-icons-again.md) on 2026-12-15 (owner's choice: flat icons again). Was accepted on 2026-12-13 (option A, navy). Updates the menu part of [0048](./0048-phosphor-icons.md).   **Date:** 2026-12-13

**In plain words:** the icons in the bottom menus are now small 3D pictures instead of flat outlines, in the same style as the Midline Hub app but in Al Leith colours. An icon is matte grey when its tab is not chosen, and glossy navy when it is (cream in dark mode, where navy would disappear). The shapes are the same Phosphor drawings as before, so each tab still means the same thing. The owner compared flat (today), navy and gold on the App UI canvas ("3D tab icons (13 Dec)") and chose navy.

## What we decided
- **Only the bottom menus change.** Every other icon in the app stays a flat Phosphor icon ([0048](./0048-phosphor-icons.md)), and the trainers' + stays the flat navy circle ([0040](./0040-icon-menus-and-trainer-plus.md)).
- **Made in Blender from Phosphor's solid drawings.** `scripts/tab-icons-3d.py` gives each drawing depth and rounded edges, lights it the same way every time and renders it. `scripts/make-tab-icons.mjs` starts Blender, then crops each render and saves it in every size the phones need (`src/assets/icons/tabs/`). So a new tab icon is made the same way in one command.
- **Four pictures per tab:** not chosen and chosen, in light and in dark mode. `tabIcon(name, scheme)` in `src/constants/tab-icons.ts` picks them, used by both menus on both phones.
- **Shown in their own colours** (`renderingMode="original"`), so the phone's bar does not paint them. On iPhone this also ends the black icons for tabs that are not chosen, which the glass bar drew before; they are now the same grey as on Android.
- **Colours:** not chosen `#7d8796` (light) and `#9aa6b8` (dark), both at least 3 to 1 against the page as WCAG 2.2 asks for icons; chosen navy `#1d3456` (the `primary` colour) and cream `#f0e6d2` (dark `primary`). The chosen tab also keeps its pill, so it is never told apart by colour alone.
- **Size:** each picture is 28 points, the same as before, with the 3D shape 26 points wide.

## Pros (what we gain)
- A richer, more finished menu that matches the Midline Hub style the owner likes.
- The same look on iPhone and Android, including the tabs that are not chosen.
- The shapes people know stay the same.

## Cons and risks (what it costs)
- **Making an icon needs Blender** (free, 5.3 or later) on the computer; a flat icon only needed the Phosphor name.
- **More pictures:** 160 small files instead of 80 (about 1 MB in all, against the app's 20 MB budget). They stay in the app, so the menu shows at once.
- **The bar no longer recolours them,** so a new theme colour means making the pictures again.
- On iPhone the glass bar shows the pictures as they are, without its own tint; a little less "Apple" than its own icons.

## Other options we turned down, and why
- **Keep the flat icons** (0048): the owner wants the 3D style.
- **Gold when chosen (option B):** fewer files (one chosen colour for both modes), but the owner chose navy, the app's main colour.
- **Draw the 3D look in code** (shadows and gradients on the flat icons): it never looks like real depth, and the phone's bar only takes pictures.

## Reconsider when
- A tab is added or its icon changes (run `node scripts/make-tab-icons.mjs`).
- The theme colours change.
- People find the grey icons hard to see over photos in the glass bar.
