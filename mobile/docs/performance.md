# Performance budget

**In plain words:** a performance budget is a set of limits the app must stay inside, so it always opens fast and scrolls smoothly, even on a cheaper phone. It is the app's version of the website's Lighthouse scores. If a change goes over a limit, we fix the change instead of raising the limit.

**State:** the rules are in force. The numbers are standard targets, not yet measured on a real phone. They are checked by hand for now, and automatically once EAS Observe is added (approved, waiting for the first preview build).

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

## Review of 2026-12-05

- **Feed videos:** a player is made only when someone taps Play. Before, every update in the list made its own player up front. If a video fails to load, the next tap loads it again.
- **Comments:** only newly added comments animate in, not every row each time the sheet opens.
- **A trainer's profile:** the Updates grid is a list, three photos to a row, so only the rows on screen are drawn. A trainer's updates grow every week. The Horses tab stays a simple grid, since a trainer has a few dozen horses at most.
- **Wins:** left as one scrolling page on purpose. It holds 21 short rows of text with no photos, and gains a few rows a season, which fits the rule for short content.
- **Fonts at start-up:** left as they are. The heading font loads from the app itself, while start-up also waits for sign-in to be restored, so it does not slow the opening. Building the font into the app would need a new native build of both apps; it is reconsidered with the AWS sign-in work, which also shortens that wait.

## How to check

- **While building:** the React Native performance monitor in the developer menu (frames per second) on the simulator, and scrolling every list by hand.
- **Before a release:** a release build on a real mid-range phone: time the cold start, scroll every list, and note the download size from EAS.
- **Later: EAS Observe** (approved by the owner 2026-11-06, added with the first preview build). It reports start time, time until a screen is usable, and slow screens from real phones. It cannot be added yet because:
  1. it is a native library, so it does not work in Expo Go (see [decision 0011](./decisions/0011-expo-go-until-needed.md));
  2. it needs the app linked to an Expo account (`eas init`, done by the owner);
  3. it only sends numbers from release builds, so it measures nothing until testers or users have the app.

  When those are in place: `npx expo install expo-observe`, wrap the root layout in `ObserveRoot`, mark each first screen as ready, and turn on per-screen numbers for Expo Router. Free up to 10,000 active users a month. It does not report crashes: that needs a separate tool, decided with the backend.
