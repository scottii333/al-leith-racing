# 0072 — Forms move the typing box above the keyboard (react-native-keyboard-controller)

**State:** Accepted (owner's choice, 2026-12-16). Built the same day for every form.   **Date:** 2026-12-16

**In plain words:** on some forms the phone's keyboard covered the box being typed in, so people could not see what they wrote. React Native's own "keyboard avoiding" view does not work well inside sheets (the forms that slide up from the bottom) or on Android, where the app now draws under the system bars. We added a small library, `react-native-keyboard-controller`, which Expo recommends for this. Every form scrolls inside one shared piece, `FormScroll`, which keeps the box being typed in just above the keyboard, the same way on iPhone and Android.

## What we decided

- **Library:** `react-native-keyboard-controller` 1.22.7, the version Expo SDK 58 lists for itself (`npx expo install`). The newest release is 1.25.1 (12 December 2026); it waits for the next Expo upgrade so it stays matched with the SDK ([Expo, Keyboard handling](https://docs.expo.dev/guides/keyboard-handling/)).
- **One wrapper at the root:** `KeyboardProvider` in `src/app/_layout.tsx`, so every screen knows where the keyboard is.
- **One shared form body:** `FormScroll` (`src/components/ui/form-scroll.tsx`) used by Add a horse, Add a race, New update, Change password and the admin's sheets (Invite, Correct name). It leaves a small gap between the box and the keyboard, lets a tap on a button go through while the keyboard is open, and closes the keyboard when the form is dragged.
- **Comments:** the comment box sits at the bottom of its sheet, so it uses the library's own `KeyboardAvoidingView`, which lifts the box with the keyboard. It has `automaticOffset` on: the sheet starts below the top of the screen, and without it the box stopped short, half behind the keyboard (seen on the owner's iPhone, 2026-12-16).
- **Sign in stays as it is:** it already worked with the iPhone's own setting and Android padding, so it was not changed.
- **Saving closes the keyboard first** (pull request #253, `use-press-once.ts`), so the toast and the closing sheet are not hidden behind it.

## Pros

- The box being typed in is always visible, inside sheets too, on both phones.
- One shared piece instead of a different fix on each form.
- The keyboard and the form move together, frame by frame, instead of jumping.
- Recommended by Expo, widely used, actively released.

## Cons and risks

- It has native code, so the development build on each phone had to be rebuilt once (iPhone and the Android emulator).
- One more package to keep updated with each Expo release.

## Other options we turned down, and why

- **React Native's own `KeyboardAvoidingView` (as before):** no new package, but it misjudges the space inside sheets and with Android drawing under the bars, which is the problem we had.
- **iPhone's own "adjust for the keyboard" setting on every scroll view:** works on iPhone only, so Android would still need its own fix.

## Reconsider when

React Native's own keyboard handling works inside sheets on both phones, or the library stops being kept up to date.
