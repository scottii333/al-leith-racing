# 0048 — One icon set on both phones: Phosphor

**State:** Accepted (owner's request, 2026-12-05). The bottom menus were 3D from 2026-12-13 ([0056](./0056-3d-tab-icons.md)) and are flat again since 2026-12-15 ([0058](./0058-flat-tab-icons-again.md)). Replaces the icon parts of [0014](./0014-bottom-navigation.md) and [0040](./0040-icon-menus-and-trainer-plus.md).   **Date:** 2026-12-05

**In plain words:** the app now draws every icon from one set, [Phosphor](https://phosphoricons.com), so an icon looks the same on iPhone and Android. Before this, iPhone used Apple's icons and Android used Google's, so the same button looked different on each phone. Icons are outlines (Phosphor "Regular"), and turn solid (Phosphor "Fill") when something is chosen or switched on, such as the chosen tab or a liked post.

## What we decided
- **One set, one name per icon.** Every icon in the app's own screens is drawn by `Icon` in `src/components/ui/icon.tsx`, with a name like `bell` or `share`. The list of names is the only place that says which Phosphor drawing is used. Icons come from `phosphor-react-native`, which draws them with `react-native-svg`.
- **Outline, solid when chosen** (owner's choice): Regular everywhere, Fill for a chosen tab, a liked heart, and the trainer's + (always solid so it stands out, as before). Small badges that sit on photos (play, several photos) are also solid, because thin outlines disappear on a busy photo.
- **The bottom menus** are still the phone's own bars (Liquid Glass on iPhone, Material on Android). The phone's bar only takes pictures, not drawn icons, so each tab has two white pictures made from Phosphor's own drawings (outline and solid), in every size the phones need (`src/assets/icons/tabs/`, listed in `src/constants/tab-icons.ts`), drawn by `scripts/make-tab-icons.mjs`. The bar tints them, with the colours of [0040](./0040-icon-menus-and-trainer-plus.md). The iPhone + stays a ready-coloured navy picture (beige in dark mode), now Phosphor's solid plus in a circle.
- **The horse** is Phosphor's horse head everywhere: in the Horses tab, on profiles and on the "Slide to start" handle. Our own horse picture and Google's Material pictures are removed.
- **Face ID row:** Phosphor has no Face ID mark, so iPhone shows a face in a scan frame (`face-scan`) and Android a fingerprint, because that row is called "Face ID" on iPhone and covers fingerprints on Android.
- **Contact page:** WhatsApp and Instagram now show their own logos (Phosphor has both), instead of a speech bubble and a camera.
- **Only the icons we use are in the app:** each icon is imported on its own, so the other Phosphor icons are not added to the app.

## Pros (what we gain)
- The same look on every phone, closer to the brand than each phone's default.
- One name per icon instead of an Apple name and a Google name, so adding an icon is simpler and cannot go wrong on one phone only.
- A real horse icon on both phones, and real WhatsApp and Instagram logos.
- Phosphor is free to use (MIT licence) and has about 1,500 icons in six weights, so new icons will match.

## Cons and risks (what it costs)
- **Less "native" feel.** Apple's and Google's icons follow the phone's text settings (bigger or bold text) on their own. Phosphor icons keep the size we set.
- **Tab icons are pictures.** The bar tints them, but the small built-in icon animations of the system bar are lost, and a new tab needs its pictures made (see "To add or change a tab icon" in [navigation.md](../navigation.md)).
- **Two new packages** (`phosphor-react-native`, `react-native-svg`). `react-native-svg` has native code, so the development build had to be built again. Two more are for development only, to draw the menu pictures (`@phosphor-icons/core`, `sharp`); they are not in the app.
- `expo-symbols` stays installed: Expo Router needs it.

## Other options we turned down, and why
- **Keep each phone's own icons** (0014): the owner wants one look on both phones.
- **Draw our own bottom bar** so it could use drawn icons: we would lose the real Liquid Glass bar and the system's accessibility (0014).
- **Load all of Phosphor at once** (`import { Bell } from 'phosphor-react-native'`): simpler imports, but it would add every icon to the app.

## Reconsider when
- Expo Router lets the phone's bar draw icons straight from a drawing (not a picture).
- People find icons too small with large text turned on.
