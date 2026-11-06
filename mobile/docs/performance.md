# Performance budget

**In plain words:** a performance budget is a set of limits the app must stay inside, so it always opens fast and scrolls smoothly, even on a cheaper phone. It is the app's version of the website's Lighthouse scores. If a change goes over a limit, we fix the change instead of raising the limit.

**State:** the rules are in force. The numbers are measured by hand for now and automatically once EAS Observe is added (planned, needs the owner's yes).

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

## How to check

- **While building:** the React Native performance monitor in the developer menu (frames per second) on the simulator, and scrolling every list by hand.
- **Before a release:** a release build on a real mid-range phone: time the cold start, scroll every list, and note the download size from EAS.
- **Later:** EAS Observe reports start times and slow screens from real phones (to be proposed with the first release).
