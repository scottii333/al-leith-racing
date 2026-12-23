# 0113 — Browse as visitor from the unlock screen

**State:** Accepted (owner, 2026-12-23)   **Date:** 2026-12-23   **Updates:** [0109](./0109-unlock-asks-only-on-tap.md) (what is on the unlock screen)   **Related:** [0013](./0013-sign-in-and-biometrics.md)

**In plain words:** the unlock screen has a close button (X) at the top. It opens the public pages without signing out. The members' area stays locked until Face ID or the fingerprint unlocks it.

## What we decided

- The X sits at the top of the unlock screen; a screen reader calls it "Browse as visitor". The owner chose it over a text link or a second button.
- It opens the public Home. Account (or any link into the members' area) leads back to the unlock screen.
- Sheets that were open over the members' pages are closed, so none stays on top of the public pages.

## Why

Before this, the only ways off the unlock screen were unlocking or signing out, although the public pages need neither.

## Cons and risks (what it costs)

- Something typed in an open form is lost if the person leaves with the X. Unlocking keeps it.
- An X does not say where it goes.

## Other options we turned down, and why

- A third link or an outline button in the card: it competes with Unlock and the password way in.
- A link under the card, or a pill with words at the top: the owner preferred the plain X.

## Reconsider when

People do not understand where the X leads.
