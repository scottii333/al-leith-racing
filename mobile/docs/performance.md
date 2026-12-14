# Performance budget

**In plain words:** a performance budget is a set of limits the app must stay inside, so it always opens fast and scrolls smoothly, even on a cheaper phone. It is the app's version of the website's Lighthouse scores. If a change goes over a limit, we fix the change instead of raising the limit.

**State:** the rules are in force. The numbers are standard targets, not yet measured on a real phone. They are checked by hand for now. EAS Observe is in the app ([decision 0055](./decisions/0055-eas-observe.md)) and starts sending real numbers with the first preview build.

## The limits

| What | Limit | Why |
|---|---|---|
| App start to first useful screen (cold start) | Under 2 seconds on a mid-range phone, release build | People leave slow apps. Google Play flags 5 seconds as "slow". |
| Scrolling and animation | 60 frames a second, no visible stutter | Stutter feels broken. Each frame has 16 milliseconds. |
| Response to a tap | Visible within 100 milliseconds (press state, haptic or the next screen) | Anything slower feels ignored. |
| Images | Sized for the space they fill (at most 2 times the shown size), loaded with `expo-image`, cached | Big images waste data, memory and battery. |
| App download size | Checked at each release. Any growth over 10% needs a reason in the release notes. | Big downloads put people off, and stores warn on mobile data. |
| New package | Its size and need are checked before adding (`docs/maintenance.md`) | Every package adds size and start time. |

## Rules that keep us inside the budget

- Long or growing lists use `FlatList` (or `FlashList` when a list is very long). A `ScrollView` is only for short, fixed content.
- Animations use Reanimated and only `transform` and `opacity`, so they run off the main JavaScript work.
- Do work once: no heavy sums inside a screen's drawing, no network call on every render.
- Load data only for what is on screen, with caching (see [data-flow.md](./data-flow.md)). Live data uses realtime, not repeated requests.
- Nothing slow runs before the first screen appears.

## Review of 2026-12-13

- **Small copies of photos:** list rows and avatars (64 to 96 points) used the full photos, up to 5 times their shown size. They now use small copies in `thumbs/` (`node scripts/make-thumbnails.mjs`), sized for the largest thumbnail on a phone with 3 pixels to a point. The copies add about 0.8 MB to the download.
- **Updates feed:** each post redraws when the posts on screen change, but the React Compiler (`reactCompiler` in `app.json`) reuses every part whose input did not change, so the cost is small. EAS Observe measures it from the first preview build; it changes only if the numbers show a slow screen.
- **Video play and pause:** a tap waits 300 milliseconds in case it is a double tap (a like), as in other photo and video apps. This is the one known exception to the 100-millisecond rule, kept on purpose.
- **Start-up:** the launch animation (about 1.9 seconds, decision 0024) and restoring sign-in (at most 3 seconds) are measured by EAS Observe before anything is changed. The switch to Cognito changes the sign-in part anyway.
- **Buttons:** every button now dims while pressed, including the Android bottom menu, comment Send, the horse and profile tabs and the password Show button.
- **Home on Android (issue #132):** the sideways rows keep every card drawn (`removeClippedSubviews={false}`), because Android's default could leave a photo blank until the row was scrolled. The team row draws its first 3 cards, not 10, so fewer photos load at once. Every Home photo fades in instead of popping in.

## Review of 2026-12-05

- **Feed videos:** a player is made only when someone taps Play. Before, every update in the list made its own player up front. If a video fails to load, the next tap loads it again.
- **Comments:** only newly added comments animate in, not every row each time the sheet opens.
- **A trainer's profile:** the Updates grid is a list, three photos to a row, so only the rows on screen are drawn. A trainer's updates grow every week. The Horses tab stays a simple grid, since a trainer has a few dozen horses at most.
- **Wins:** left as one scrolling page on purpose. It holds 22 short rows and gains a few rows a season, which fits the rule for short content. Each row now has a photo, so since 2026-12-13 the rows use the small copies (about 26 KB each). Reconsider a list that draws only the rows on screen when it passes about 50 rows.
- **Fonts at start-up:** left as they are. The heading font loads from the app itself, while start-up also waits for sign-in to be restored, so it does not slow the opening. Building the font into the app would need a new native build of both apps; it is reconsidered with the AWS sign-in work, which also shortens that wait.

## How to check

- **While building:** the React Native performance monitor in the developer menu (frames per second) on the simulator, and scrolling every list by hand.
- **Before a release:** a release build on a real mid-range phone: time the cold start, scroll every list, and note the download size from EAS.
- **EAS Observe** ([decision 0055](./decisions/0055-eas-observe.md)): times the start-up, each screen's opening and when it can be tapped, from real phones. It sends numbers only from release builds (preview and store), so it measures nothing until testers have the app.
  - Where it is set up: `src/lib/observe.ts`. The first screens (Welcome, Unlock, public Home, members' Home) render `<ScreenReady />` once they can be used.
  - Where to read the numbers: the Observe tab on the Expo dashboard, or `npx eas-cli@latest observe:metrics-summary` and `observe:routes` in the terminal.
  - A new screen that people can open first (from a link or a notification) also renders `<ScreenReady />`, or its sessions have no "ready" time.
