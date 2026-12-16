# 0061 — The public menu shrinks while scrolling, like Instagram

> **Update 2026-12-15:** on iPhone with iOS 26 or newer the capsule is replaced by Apple's own tab bar, used on its own and shrunk the same way ([0062](./0062-apple-tab-bar-on-its-own.md)). Everything below still applies to Android and older iPhones.

> **Update 2026-12-16:** the members' menus no longer stay as before: they use this floating menu too ([0069](./0069-members-menu-floats.md)).

**State:** Accepted, built (owner's choice, 2026-12-15: option A in the preview, "the whole bar gets smaller"). Replaces the public menu's system bar from [0014](./0014-bottom-navigation.md); uses the capsule from [0053](./0053-android-floating-capsule.md) on both phones; follows [0009](./0009-liquid-glass.md) (glass for custom floating controls, solid fallback).   **Date:** 2026-12-15

**In plain words:** the bottom menu on the public pages now gets smaller while people scroll down, and comes back when they scroll up, like Instagram's. All four icons stay. The iPhone's own menu cannot do this (its shrink hides every icon but one), so the app draws the menu itself on both phones. On newer iPhones it still uses Apple's real Liquid Glass material.

## What we decided
- **One menu for both phones:** `src/app/(tabs)/_layout.tsx` uses the app's capsule (`FloatingTabBar` with `floating`); the Android-only public menu file was removed. The members' menus look and behave as before: the iPhone keeps the system bar, and the Android capsule keeps its highlight that moves at once.
- **It floats over the page,** so photos scroll behind it. The pages already leave room at the bottom for it.
- **Glass:** Apple's `GlassView` (`expo-glass-effect`, already in the app) on iPhone with iOS 26 or newer; the solid capsule with Reduce Transparency, on older iPhones and on Android.
- **The shrink:** 84% of full size, toward the bottom, with a soft spring (Reanimated, already in the app). It shrinks after the page moves down more than 8 points past the first 40, and grows back when it moves up more than 8 or reaches the top (`nextShrink`, tested). A new tab starts full size. Reduce Motion keeps it still.
- **The chosen-tab highlight slides** to the new tab with a spring, like the iPhone's own menu (`SlidingPill`).
- **Press and slide (owner's request, 2026-12-15):** hold the menu for a quarter of a second and the highlight grows a little and follows the finger; letting go opens the tab under the finger, as on the iPhone's own glass menu. A quick tap works as before. Letting go on Sign in opens Sign in and the highlight goes back. Arabic mirrors it. The rules (where the highlight goes, which tab is under the finger) are `dragOffset` and `tabAtFinger` in `pill-offset.ts`, with tests; the gesture is `useMenuDrag` (`menu-drag.ts`, React Native Gesture Handler, already in the app).
- **Tap the chosen tab again** to scroll its page back to the top, as the system menu did (`useTabPageScroll`).
- **Screen readers and large text:** on iPhone VoiceOver hears the menu as a tab bar ("Home, tab, 1 of 4"), which needs the older `tabbar` role there (React Native gives the newer `tab` role no meaning on iPhone); Android keeps `tablist` and `tab`. With large text, holding a tab shows its name in large type (iPhone's Large Content Viewer). Each tab's tap area is the full height of the menu, so it stays above 44 points when the menu is small.
- **Tablets:** the same capsule at the bottom, at most 480 wide; the trainer and race-report side panels leave room under it. On iPad the system bar used to sit at the top.

## Pros
- The look the owner asked for, the same on both phones.
- More room for photos while reading, and the menu is one flick away.
- No new packages: Apple's glass and the animation library were already used.

## Cons
- On iPhone it is no longer the system's own menu: the glass reacts to touch, but there is no system "bubble" that lifts the icon, and new iOS menu features will not appear by themselves.
- No small vibration (haptic tick) while sliding between tabs: that needs a new package (`expo-haptics`), not added without the owner's yes.
- On iPad the public menu is at the bottom while the members' menu is at the top, so it moves after signing in.
- Three pages (Home, Team, Wins) must pass their scrolling to the menu; a new public page must do the same to shrink it.

## Options not chosen
- **The iPhone's own shrink (option B):** less code, but only the chosen icon stays, so it does not look like Instagram.
- **No shrink:** simplest, but not what the owner asked for.

## Checked
- 2026-12-15, iPhone 17 Pro Max simulator and Pixel 8 emulator: the shrink and grow, the sliding highlight, light and dark; screen tests `tabs`, `search`, `team` and `wins` pass on both. Press and slide checked on the Pixel 8 with a simulated finger (Home to Wins, and onto Sign in and back); tap again to the top checked on the iPhone.
- 2026-12-15, Pixel 8 emulator with Remove animations on (Android's Reduce Motion): the capsule stays full size while the page scrolls. The same check on iPhone is in [0062](./0062-apple-tab-bar-on-its-own.md).

## Reconsider when
- Apple's own menu can shrink while keeping every icon; then the public menu could go back to the system bar.
