# 0071 — A short "saved" toast at the top

**State:** Accepted (owner's choice, 2026-12-16). Built the same day for Add a horse and Add a race; Correct name joins once its save is merged (PR #249).   **Date:** 2026-12-16

**In plain words:** after a form saves to our server, the sheet closes and the new item shows on the page, but nothing said "it worked". Now a small navy pill with a tick and two or three words ("Horse added", "Race added") slides down at the top of the screen, stays about 2.5 seconds, then slides away. A failed save never shows a toast: its reason stays inside the open form, where the person can fix it. The owner compared three choices on the design canvas on 16 December ("Saved toast: top or bottom") and chose B, the toast at the top.

## What we decided

- **Where:** at the top, just under the status bar or the Dynamic Island, centred, never wider than a form (480 points on iPad). It sits over the page title for a moment, never over the bottom menu.
- **Look:** the main colour (`primary`) with its text colour (`on-primary`): navy with white words in light mode, cream with navy words in dark mode. A tick in a circle, then the words. No new colours.
- **When:** only after our server kept the change. An unchanged form, a refusal or no internet never shows it.
- **How long:** 2.5 seconds (`TOAST_MS` in `src/lib/toast.ts`). A new toast replaces the last one and gets its own full time. A tap hides it early. It has no buttons, so nothing is missed when it goes.
- **Errors stay in the form:** the save problem line inside the sheet (`save-problem-text.tsx`) is unchanged. A toast disappears before everyone can read it, and the person still has to act, so a failure is never a toast ([Apple Human Interface Guidelines, Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)).
- **Screen readers:** VoiceOver and TalkBack read the words once as the toast appears ([WCAG 2.2, 4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)).
- **Motion:** it slides down and fades in, and slides up and fades out, using only movement and fading. With Reduce Motion on, it appears and goes without moving.
- **One shared piece:** `showToast(words)` from `src/lib/toast.ts`, drawn once at the root by `ToastHost` (`src/components/ui/toast.tsx`), so a toast shown as a sheet closes appears on the page below it ([shared-pieces.md](../shared-pieces.md)).

## Pros

- People see at once that the save worked ([Nielsen's first heuristic, visibility of system status](https://www.nngroup.com/articles/ten-usability-heuristics/)).
- The same message for every form that saves, written once.
- At the top it never covers the bottom menu or the last row of a long list, on iPhone or Android.

## Cons and risks

- It covers the page title for 2.5 seconds.
- A toast drawn by the app sits under a sheet that is still open, so it is shown only once the sheet has closed (which is when it is needed).
- One more thing to test in Arabic, dark mode and with larger text (up to two lines, then it stops growing).

## Other options we turned down, and why

- **C. At the bottom, above the menu:** where Android's own "snackbar" sits and close to the thumb, but it covers the last row of a list and the menu's space, and it is not where iPhone apps put such messages.
- **A. No toast (as before):** the closing sheet and the new item already say it worked, as in Apple's own apps, but the owner found that too quiet; people were not sure it saved.
- **A pop-up (alert) saying "Saved":** it must be tapped away, which slows every save down for no reason.

## Reconsider when

A save needs an "Undo" (a toast with a button would then need longer and a different design), or a later iOS gives apps a system toast of its own.
