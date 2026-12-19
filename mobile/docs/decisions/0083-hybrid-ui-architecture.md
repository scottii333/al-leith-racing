# 0083 — How the app's screens are built: our own design, with the phone's own controls

**State:** Accepted (owner's choice, 2026-12-19). Writes down what the app already does; no code changes.   **Date:** 2026-12-19

**In plain words:** most of the app is our own design, the same on iPhone and Android. Where people expect the phone's own control (a menu, a date picker, a sheet, a switch), we use the real one from the phone: Apple's on iPhone, Google's Material 3 on Android. This page is the one rule for choosing between the two. Before it, the rule was spread over decisions 0001, 0009, 0048, 0062, 0069 and 0074.

## What we decided

| Part | What we use | Where |
|---|---|---|
| **Core screens and pieces** | Our own React Native components, styled with NativeWind ([0001](./0001-styling-nativewind.md)) | `src/components/ui/`, `src/features/` |
| **iPhone's own controls** | SwiftUI through Expo UI (`@expo/ui`) | `more-menu.tsx`, `date-field.tsx` |
| **Android's own controls** | Jetpack Compose (Material 3) through Expo UI (`@expo/ui`) | `more-menu.android.tsx`, `date-field.tsx` |
| **Animations** | Reanimated (`react-native-reanimated`) | Across the app |
| **Theme** | One file of design values: colours, spacing, sizes, fonts | `src/constants/tokens.json`, read by NativeWind |
| **Icons** | Phosphor on both phones ([0048](./0048-phosphor-icons.md)) | `src/components/ui/icon.tsx` |

**The rule for choosing:**

1. **Use the phone's own control** when people know it from their phone: menus, date and time pickers, sheets, switches, alerts. The order is: React Native's or Expo Router's built-in native piece first (the switch, the sheet), then `@expo/ui`, and our own Swift or Kotlin module only when neither can do what the owner chose.
2. **Everything else is our own component** built from the design values: cards, feed, profiles, buttons, input fields, lists, empty screens. It looks the same on both phones, so the brand is the same everywhere.
3. **No colour, space or size is typed into a screen.** It comes from `tokens.json`. Default Tailwind values are not used ([0001](./0001-styling-nativewind.md)).
4. **A control that differs by phone gets two files:** `name.tsx` (iPhone) and `name.android.tsx`, with the same props, so a screen never checks which phone it is on.
5. **Native controls wear our brand where the phone allows it.** Material takes its colours from the phone's wallpaper unless we set them, so our Android menu sets our card colour ([0074](./0074-trainer-edits-and-removes-a-race.md)).

**Where the bottom menu and Liquid Glass come from** (the one exception to rule 1, because the phone's own bar could not do what the owner chose):

- **iPhone with iOS 26 or newer:** Apple's real `UITabBar` with Liquid Glass, held in our own small Swift module `modules/glass-tab-bar/` ([0062](./0062-apple-tab-bar-on-its-own.md)). Not Expo Router's native tabs, because those lose their icons when the bar shrinks.
- **Android and older iPhones:** the app's own floating capsule ([0053](./0053-android-floating-capsule.md), [0069](./0069-members-menu-floats.md)).
- **Floating glass buttons and chips:** `GlassView` from `expo-glass-effect`, with a solid look on Android, older iPhones and when "Reduce Transparency" is on ([0009](./0009-liquid-glass.md)).
- **Sheets:** Expo Router's sheet (`presentation: 'formSheet'`); the iPhone adds the glass itself.

**Versions on 2026-12-19** (installed, then the latest on npm with its date): `@expo/ui` 58.1.1 (58.2.0, 18 December 2026), `react-native-reanimated` 4.7.1 (4.8.1, 18 December 2026), `nativewind` 4.2.7 (4.2.7, 15 December 2026), `expo-glass-effect` 58.0.6 (58.0.6, 10 December 2026). Updates come through Dependabot and the Expo upgrade ([maintenance.md](../maintenance.md)).

## Pros

- Feels right on each phone: the controls people already know behave exactly as on their phone, with the phone's own accessibility (VoiceOver, TalkBack, larger text).
- One brand on both phones: the screens people look at most are ours, not a library's default look.
- No UI component library to depend on: Expo UI is Expo's own, already part of the app.
- One clear rule, so a new screen (or an AI helper) does not have to guess.

## Cons and risks

- Some pieces have two versions (iPhone and Android) to build and check on both phones.
- Expo UI is new and still changing; an Expo upgrade can change how a native control looks. Each one is checked after an upgrade.
- Our own Swift module for the bottom menu needs a new build of the app for any change, and is checked with every new iOS.
- Our own components mean we build and test them ourselves, instead of getting them from a library.

## Other options we turned down, and why

- **React Native Paper:** Material only, so the iPhone would look like an Android app, and it imitates Material in JavaScript instead of using the phone's real controls.
- **React Native Reusables** (shadcn style): a library's default look, against our own brand design, and it does not use the phone's real controls.
- **Native controls everywhere** (whole screens in SwiftUI and Compose): two apps to build, and the brand would differ on each phone.
- **Our own design everywhere, even for menus and pickers:** would feel foreign on both phones and lose the phone's own accessibility.

## Reconsider when

Expo UI offers a control we built ourselves (such as the bottom menu), or a new iOS or Android changes how its own controls should look.

## Standards

- [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/): use the system's controls where people expect them.
- [Material Design 3](https://m3.material.io/): Android's controls and their colour roles.
- [Expo UI](https://docs.expo.dev/versions/latest/sdk/ui/): SwiftUI on iPhone and Jetpack Compose on Android from React Native.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/), level AA: our own components meet the same contrast and size rules as the native ones.
