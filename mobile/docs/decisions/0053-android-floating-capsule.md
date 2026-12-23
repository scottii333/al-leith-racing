# 0053 — Android's bottom menu is a floating capsule

**State:** Accepted (owner's choice, 2026-12-12, after the preview on the App UI canvas, page "Android tab bar options (12 Dec)"). Built. The public menu uses the capsule on both phones since [0061](./0061-public-menu-shrinks-on-scroll.md) (2026-12-15).   **Date:** 2026-12-12

**Update 2026-12-23:** The members' menu is now the same floating menu as the public one ([0069](./0069-members-menu-floats.md)).

**In plain words:** on Android the bottom menu is no longer Google's full-width bar. It is a white capsule (deep navy in dark mode) that floats a little above the bottom of the screen, like the iPhone's glass bar. iPhone does not change. Midline Hub, the company's other app, uses the same shape.

## What we decided
- **Android draws its own menu**, `FloatingTabBar` in `src/components/navigation/floating-tab-bar.tsx`, with Expo Router's JavaScript tabs (`expo-router/js-tabs`). iPhone keeps the system's Liquid Glass bar (`NativeTabs`).
- **The menus' files:** the public menu is `src/app/(tabs)/_layout.tsx` for both phones since [0061](./0061-public-menu-shrinks-on-scroll.md) (it was an Android-only file before), and the members' Android menu is `src/features/members/members-navigator.android.tsx` (Updates, Races, + or Trainers, Horses, Account). The members' gate, the Face ID lock and Android Back stay in one place, `src/app/members/_layout.tsx`, for both phones.
- **The look:** 64 high, 16 from each side, 12 above the gesture bar, at most 480 wide on tablets. Icons only, in navy (beige in dark mode). The chosen tab is its solid icon on a soft pill. The trainers' + is a larger navy circle in the middle and never stays chosen.
- **The page ends above the capsule**, instead of scrolling under it. No screen needs extra room at the bottom, and nothing can hide behind the menu.
- **While the keyboard is open the capsule steps aside**, as Android's own bar did.
- **Screen readers** still hear each tab's name and whether it is chosen (`role="tab"`).

## Update 2026-12-15 ([0061](./0061-public-menu-shrinks-on-scroll.md))
- The **public** menu now uses this capsule on iPhone too, with Apple's glass, so for it "iPhone keeps `NativeTabs`" and "two menu files per area" no longer hold. The members' iPhone menu still uses `NativeTabs`.
- The public pages scroll **under** the capsule, and leave room at the bottom for it. The members' Android pages still end above it.
- On iPhone the capsule tells VoiceOver it is a tab bar with the older `tabbar` role, because `tab` means nothing to VoiceOver there.

## Pros (what we gain)
- The same floating shape on both phones, in the brand's colours, instead of Android's default look.
- Fixes the Android build of 2026-12-12, where the system bar drew its icons white on cream, so they could not be seen.
- One shared shape with Midline Hub, so the company's apps look like one family.

## Cons and risks (what it costs)
- **More of our own code:** the system no longer draws the Android menu, so its look, taps and screen-reader names are ours to keep working. Tested in `src/components/navigation/capsule-tabs.test.ts`.
- **Two menu files per area:** a tab added on iPhone must be added to the Android file too.
- **The page does not show under the capsule**, so the see-through effect of the iPhone glass is not copied.
- **A new route file needs a restart of the dev server** (`npx expo start --clear`) before Android uses it.

## Other options we turned down, and why
- **Keep Google's bar (option A):** least code, but the owner wants the floating shape on both phones.
- **Let pages scroll under the capsule:** closer to the iPhone glass, but more than 15 screens would each need extra room at the bottom, and a missed one hides its last row.
- **Expo UI's Material navigation bar:** still Google's full-width bar, so not the shape the owner chose.

## Reconsider when
Expo Router's native tabs can draw a floating capsule on Android, or Google's Material guidance adds one, so the system could draw it again.
