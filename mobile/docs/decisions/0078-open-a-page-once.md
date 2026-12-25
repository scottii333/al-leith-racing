# 0078 — A page opens once, however fast the taps

**State:** Accepted (2026-12-16). Step 1, the members' updates, built. Step 2, every other page, built 2026-12-18, and its last places 2026-12-24 (issue #317). Going back once, built 2026-12-24.   **Date:** 2026-12-16

**In plain words:** on the owner's iPhone, a quick double tap on an update opened its page twice: two slide-ins, and Back had to be pressed twice. Now, once a tap opens a page, every other tap that would open a page is ignored for 0.6 seconds. A real second tap a moment later works as normal.

## What we decided

- **One lock for the whole app** in `src/hooks/use-open-screen.ts` ([shared pieces](../shared-pieces.md), "Taps that open a page"). After a page opens, any open in the next 0.6 seconds (`OPEN_LOCK_MS`) is dropped, whichever button it came from. A double tap takes about 0.3 seconds, so 0.6 seconds catches it without slowing a person who taps on purpose.
- **Buttons** open pages with `useOpenScreen()`. **Links** keep their `<Link>` and get `onPress={guardLinkPress}`, so screen readers still hear the same role and words.
- **Tested** with a clock the test moves by hand (`use-open-screen.test.ts`): the first tap opens, a second tap within the lock is ignored, a tap after the lock opens, a different page inside the lock is ignored too, and a page that is already in the app (`navigate`) is held by the same lock. A second test file (`scripts/open-guard-rules.test.js`) proves that the lint rules refuse an unguarded `router.push`, `router.navigate` and `<Link>`.
- Expo Router 58.0.35 has no built-in way to ignore a second tap. Its only related option is `dangerouslySingular` (below).

## Pros

- Fixes the bug everywhere it is used, with one small piece of tested logic.
- Two different pages can never stack up from one quick double tap (for example the update and its author).
- Back history is untouched: Back always goes to the page you came from.

## Cons and risks

- A person who really wants a second page within 0.6 seconds must tap again. In practice nobody does that.
- Every tap that opens a page must go through the hook; a plain `router.push` still opens twice. ESLint now refuses it (step 2).

## Other options we turned down, and why

- **Expo Router's `dangerouslySingular`:** removes the copy of the page from Back history instead of stopping the second tap. It is marked dangerous, it changes what Back does, and it filters history even when nothing opens. The second slide-in still plays.
- **A wait on each button (like `usePressOnce`):** each button would have its own lock, so a tap on the update and then on its author's name would still open two pages. It would also be repeated in every button.

## Step 2 (built 2026-12-18, issue #317)

Every other tap that opens a page now uses the same lock: sign-in, notifications, the bell and Search, races, horses, trainers, the admin pages, wins, team, settings, the unlock screen and the profile's updates and horses. Three things were added with it:

- **`{ navigate: true }`** for a page that already sits in the app (the Team tab, "See all" on Home): it goes there instead of stacking a copy, and the same lock still applies.
- **A check that keeps it true.** ESLint refuses `push` and `navigate` on the router or the navigation, and a `<Link>` without `onPress={guardLinkPress}`, so new code cannot bring the double-open bug back. This replaces "a review checks new code" in the risks above.
- **Left out on purpose:** a tap on a phone notification or a link from outside the app (`src/app/_layout.tsx`, and `src/features/launch/held-page.ts` when the page waited for Face ID). It cannot be a double tap, and the lock could wrongly drop it right after another page opened.
- **`claimAppOpen()`** (2026-12-24) takes the same lock for a tap that opens a page in another way: a notification that switches to a tab, the links between Sign in and Forgot password, "Sign in again" on Set your password, and the privacy policy and terms in Settings. ESLint does not refuse `router.replace`, because most of them follow a save or a sign-out and must never be dropped: a review checks one that sits on a tap.

## Going back once (built 2026-12-24)

**In plain words:** one tap on Back, Close or Cancel now goes back one step, also when the finger taps twice by accident.

**It could really happen,** read from the code of our app, Expo Router 58.0.35 and React Native Screens 4.31.0:

1. **The same button twice.** Every Back is one more order in Expo Router's waiting line, and nothing there drops a second one. A second tap before the page has gone takes the page under it away too.
2. **The button under it.** On Android the page that slides away no longer takes taps, so a second tap falls on the page under it, where Back sits in the same place. The same goes for Cancel on a form over a horse or a race. In Add a race, the horse list's Back sits where the form's Add button is, so a second tap could save the race.

**What we did:** `backOnce()` in `src/hooks/use-back.ts`, one lock for every Back, Close and Cancel button that leaves a page, sheet or list. After one of them, the others are ignored for half a second (`BACK_LOCK_MS`), the same wait as a quick save button. The main button at the top of a form (`SheetHeader`) shares the lock.

- **Never a dead Back:** a second, separate tap after half a second goes back again. The lock is its own, so Back works right away on a page that just opened.
- **Only our buttons.** Android's own Back, the swipe from the edge and a page that closes itself after a save do not pass through it.
- **Kept true by** tests with a clock moved by hand (`use-back.test.ts`), an ESLint rule against `onPress={() => router.back()}`, and a test that finds every button with a back arrow or a cross and checks that it is guarded (`scripts/open-guard-rules.test.js`).
- **Not chosen:** the lock inside `useBack` itself (the game and Android's Back use it too, and a form's Cancel does not), and one shared lock with opening pages (Back would be dead for 0.6 seconds after each page opened).

## Reconsider when

Expo Router gains its own way to ignore a second tap without changing Back history.
