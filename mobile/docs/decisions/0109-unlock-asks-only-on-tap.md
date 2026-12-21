# 0109 — The unlock screen asks for Face ID only when the button is pressed

**State:** Accepted (owner, 2026-12-21)   **Date:** 2026-12-21   **Updates:** [0013](./0013-sign-in-and-biometrics.md) (what the unlock screen does when it opens)   **Related:** [0084](./0084-face-id-question-after-sign-in.md)

**In plain words:** when the app opens with Face ID (or fingerprint) turned on, the unlock screen waits. The phone's Face ID question appears only after the person presses **Unlock with Face ID**. Before, it appeared by itself the moment the screen opened.

## What we decided

- The unlock screen no longer asks by itself. The button is the only way to start the question.
- This holds both when the app is opened and when it comes back after 60 seconds or more in the background, because both use the same screen.
- Nothing else changes: **Use another account** is still on the screen, a cancel keeps the lock, and a changed face or fingerprint still signs the person out.

## Pros

- The person decides when the phone looks at their face, so it does not run while the phone is in a pocket, on a table or in someone else's hands.
- No surprise prompt over the app when it is opened for a second only.

## Cons and risks

- One extra tap to get in, compared with other apps that ask at once.
- The unlock screen must make the button easy to find (it already is the main button, under "Welcome back").

## Security

No weaker than before: the screen still hides the members' area until the phone confirms a face or fingerprint. Only the moment of asking moves.

## Other options we turned down, and why

- **Keep asking at once (decision 0013 as written):** the owner chose to press the button.
- **A setting to choose between the two:** one more switch for a choice nobody asked to make.

## Reconsider when

Testers say the extra tap is a nuisance, or the stores' review notes ask for the prompt to appear at once.
