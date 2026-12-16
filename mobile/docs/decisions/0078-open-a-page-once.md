# 0078 — A page opens once, however fast the taps

**State:** Accepted (2026-12-16). Step 1, the members' updates, built. Step 2, every other page, waits for the owner's go.   **Date:** 2026-12-16

**In plain words:** on the owner's iPhone, a quick double tap on an update opened its page twice: two slide-ins, and Back had to be pressed twice. Now, once a tap opens a page, every other tap that would open a page is ignored for 0.6 seconds. A real second tap a moment later works as normal.

## What we decided

- **One lock for the whole app** in `src/hooks/use-open-screen.ts` ([shared pieces](../shared-pieces.md), "Taps that open a page"). After a page opens, any open in the next 0.6 seconds (`OPEN_LOCK_MS`) is dropped, whichever button it came from. A double tap takes about 0.3 seconds, so 0.6 seconds catches it without slowing a person who taps on purpose.
- **Buttons** open pages with `useOpenScreen()`. **Links** keep their `<Link>` and get `onPress={guardLinkPress}`, so screen readers still hear the same role and words.
- **Tested** with a clock the test moves by hand (`use-open-screen.test.ts`): the first tap opens, a second tap within the lock is ignored, a tap after the lock opens, and a different page inside the lock is ignored too.
- Expo Router 58.0.35 has no built-in way to ignore a second tap. Its only related option is `dangerouslySingular` (below).

## Pros

- Fixes the bug everywhere it is used, with one small piece of tested logic.
- Two different pages can never stack up from one quick double tap (for example the update and its author).
- Back history is untouched: Back always goes to the page you came from.

## Cons and risks

- A person who really wants a second page within 0.6 seconds must tap again. In practice nobody does that.
- Every tap that opens a page must go through the hook; a plain `router.push` still opens twice. Step 2 moves the rest, and a review checks new code.

## Other options we turned down, and why

- **Expo Router's `dangerouslySingular`:** removes the copy of the page from Back history instead of stopping the second tap. It is marked dangerous, it changes what Back does, and it filters history even when nothing opens. The second slide-in still plays.
- **A wait on each button (like `usePressOnce`):** each button would have its own lock, so a tap on the update and then on its author's name would still open two pages. It would also be repeated in every button.

## Step 2 (after the owner's go)

Move every other `router.push`, `router.navigate` and `<Link>` that opens a page to the same lock: sign-in, notifications, races, horses, admin, search, wins, team, settings, launch, community and the profile's updates and horses grid. The exact list is in the pull request of step 1.

## Reconsider when

Expo Router gains its own way to ignore a second tap without changing Back history.
