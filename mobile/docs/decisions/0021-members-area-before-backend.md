# 0021 — Build the members' area before real sign-in, open only in the development build

**State:** Replaced by [0028](./0028-real-sign-in.md) (2026-11-09). First accepted (asked for by the owner, 2026-11-07)   **Date:** 2026-11-07

**In plain words:** the screens for signed-in members and owners are built now, before our server exists, so the owner can see and judge them on a phone. Until real sign-in works, the Sign in button opens this area **only in our development build** (the test version on our own phones). In an app released to the stores, the button does nothing and the members' area sends anyone back to the public app.

## What we decided
- The members' area lives at `src/app/members/` with four tabs: Home, Races, Horses and Account (the owner's choice).
- `src/app/sign-in.tsx` passes "open the members' area" to the Sign in button only when `__DEV__` is true (the development build).
- `src/app/members/_layout.tsx` redirects to the public Home when `__DEV__` is false, so a link to `/members/...` cannot open it in a released app.
- Until members can post, Home shows **sample posts built from real data**: a real trainer from the team, about a real win of a horse they train. Nothing is invented.
- Account has a Sign out button that goes back to the public app.

## Pros
- The owner sees the real screens on a phone now, and changes are cheap before the server is built.
- Released apps cannot reach unfinished screens or fake data (OWASP MASVS: no debug paths in release builds).

## Cons and risks
- This is not security for real accounts: there are none yet. When real sign-in is built, the `__DEV__` checks must be replaced by a real session check. The member data will come from our server, which decides who may see what.
- Like and the photo swipe work on the phone only; nothing is saved yet.

## Other options we turned down
- **Wait for the server:** safer to build in order, but the owner could not review the screens for weeks.
- **A hidden switch in settings:** easier to forget and could ship by mistake.

## Reconsider when
Real sign-in is built (decision 0013). Then remove the `__DEV__` shortcut and gate the area by the signed-in session.
