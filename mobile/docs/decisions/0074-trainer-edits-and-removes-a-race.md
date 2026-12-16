# 0074 — A trainer edits or removes their own race from its page

**State:** Accepted (owner's choice, 2026-12-16). Remove race and Edit race built 2026-12-16 (issue #284).   **Date:** 2026-12-16

**In plain words:** on the page of one of their own races, a trainer has a round "…" button at the top, opposite Back. It opens the phone's own menu with **Edit race** and **Remove race** (in red). Remove asks first ("Remove this race?", "Owners will no longer see it.") and then returns to the list with the short message "Race removed". There is no Undo. Owners and the system admin see no "…": only the trainer changes their own races. The owner compared three places for these buttons and two kinds of Undo on the design canvas on 16 December ([Edit and remove a race](https://claude.ai/artifact/T9q72H8x9QbG1yrc373ubE#page-editrace)) and chose A, the "…" menu, with no Undo.

## What we decided

- **Where:** a "…" glass button at the top right of the race page, like Back on the left. Only for the trainer whose race it is (`ownsAsTrainer`); our server checks again on every request.
- **The menu:** the phone's own menu, opening from the "…": SwiftUI's pull-down menu on iPhone and Material 3's drop-down menu on Android (see the update of 2026-12-16 below). One shared piece, `MoreMenu` (`src/components/ui/more-menu.tsx`, with `more-menu.android.tsx` for Android), so later menus look the same.
- **Remove:** asks first with the phone's alert, then `DELETE /race-entries/<id>`. Our server hides the race (it is not erased), so the system admin can bring it back. A race already gone counts as removed. If it fails, the alert says why (signed out, no connection, server busy or refused), and the race stays.
- **No Undo:** the question before removing is the safety. Only the system admin can bring a race back, so an Undo for the trainer would need our server to change, or a wait of a few seconds before removing.
- **Edit:** the Add a race form, titled "Edit race" and filled in with the race, with Save off until a box changes. Save sends the whole race (`PATCH /race-entries/<id>`; a box left empty clears it), and the page shows the change after "Race updated". The same checks and messages as Add a race. A race whose day has passed offers only Remove, because our server refuses a past date. No notification on an edit: owners were told when the race was added, and the race page shows the change.

## Pros

- The race page stays clean; the actions are where iPhone and Android people look for them.
- The phone's own menu and alert: familiar, read by VoiceOver and TalkBack, right to left in Arabic, with no new design to keep.
- One shared menu for every "…" in the app.

## Cons and risks

- The two choices are one tap further away than buttons on the page.
- A race removed by mistake needs the system admin to bring it back.

## Other options we turned down, and why

- **B. Edit and Remove buttons under the ticket:** seen at once, but they crowd the page and put a red button next to the race.
- **C. Rows at the bottom, like iPhone Settings:** clear, but far down the page and out of place on a page that is not settings.
- **Undo for 5 seconds:** the app would wait before telling our server, so closing the app in those seconds would keep the race. It needs a toast with a button, which decision 0071 kept out.

## Reconsider when

Our server lets a trainer bring back their own race.

## Update 2026-12-16: a menu that opens from the "…"

**What changed:** the "…" now opens the phone's own menu right next to the button: SwiftUI's pull-down menu on iPhone (Remove race in red, with a bin symbol; Edit race with a pencil), and Material 3's drop-down menu on Android (Remove race in red). Both come from `@expo/ui`, already in the app for the date field, so nothing new was installed: its `MenuView` on iPhone, and its Material pieces on Android. The shared piece is `MoreMenu` (`src/components/ui/more-menu.tsx` and `more-menu.android.tsx`); the old `showActionMenu` is gone.

**Android's colours:** Material menus take their colours from the phone's wallpaper (Material You), or from Material's own lavender. On the emulator the menu came out lavender, which clashed with the cream and navy app. So Android's menu is built from `@expo/ui`'s Material pieces, and only this menu is given our colours: the menu is our card colour (`surface`: white, or `#0f1a2e` in dark mode), the words are our text colour (`foreground`), and Remove race is our error red (`error`). `MenuView` itself cannot take colours, so it is used on iPhone only.

**Why:** on Android the old menu was the phone's alert with three buttons. Android put Edit race, Remove race and Cancel in one row of plain words, and Remove race was not red. It looked broken, and the owner turned it down.

**Pros:**

- The menu opens from the button that was tapped, the way both phones' own apps do it.
- Red for removing on both phones, and room for more than two choices.
- No Cancel to show: a tap outside closes the menu.
- One piece for every "…" in the app (the horse page is next).

**Cons:**

- Android shows no icons: they would need small image files added to the app, and words alone are clear. Material's own symbols (`@expo/material-symbols` 0.1.1, 10 December 2026) could add them later, with the owner's go.
- The menu is drawn by `@expo/ui`, so its look follows that package. An Expo upgrade can change it; we check it after each upgrade.
- On Android we keep a small copy of how `MenuView` builds its menu, to give it our colours. If a later `@expo/ui` lets `MenuView` take colours, the copy can go.
- Screen tests reach the button by its id (`race-more`), because the phone's menu wraps it.
