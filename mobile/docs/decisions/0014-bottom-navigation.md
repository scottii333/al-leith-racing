# 0014 — Bottom navigation: the system's native tab bar

**State:** Accepted (built 2026-11-05, owner asked for a Liquid Glass bar). **Partly updated by [0040](./0040-icon-menus-and-trainer-plus.md)** (2026-11-14): icons only, a trainer's +, an Android horse icon. **Icons replaced by [0048](./0048-phosphor-icons.md)** (2026-12-05): Phosphor on both phones. **Public tabs updated by [0059](./0059-public-menu-sign-in-and-search.md)** (2026-12-15): Home, Team, Wins, Sign in; Search moves to Home. **The public menu's system bar is replaced by [0061](./0061-public-menu-shrinks-on-scroll.md)** (2026-12-15): an app-drawn glass capsule that shrinks while scrolling.   **Date:** 2026-11-05

**Update 2026-12-23:** The members' menu is now the same floating menu as the public one ([0069](./0069-members-menu-floats.md)).

**In plain words:** the main places of the app (Home, Team, Achievements and Search) sit in a bar at the bottom of the screen, within thumb reach. On new iPhones the bar is drawn by the phone itself as a floating "Liquid Glass" pill, so it looks and behaves like the apps people already know.

## What we decided
- Use the **native tab bar** from Expo Router (`expo-router/native-tabs`). No new package.
- **Four tabs,** each with an icon and a short word: Home, Team, Achievements and Search (changed from five on 2026-11-05 at the owner's request). On iPhone with iOS 26 or newer the system draws Search as its own round glass button beside the bar, as in the owner's reference picture. Search uses the system's own search bar (`Stack.SearchBar`), not a box we draw, so it behaves like Apple's apps. Horses, Calendar and News will be pages opened from Home.
- On iPhone with iOS 26 or newer the system draws it as Liquid Glass. On Android it is the Material bottom bar. On the web there is a built-in fallback.
- It stays full size while scrolling (`minimizeBehavior="never"`). The system's folding option collapses the bar into a single icon, which the owner does not want. A gentle shrink that keeps all five icons is not possible with the system bar.
- **Each phone uses its own icons** (owner approved): Apple's SF Symbols on iPhone, Google's Material icons on Android. *Replaced by [0048](./0048-phosphor-icons.md): Phosphor on both phones.*
- Decided after trying a bar we drew ourselves: its glass could not be made identical to the real iOS Liquid Glass, and Android has no Liquid Glass at all. The owner chose the real glass over the gentle shrink.
- The selected tab uses the brand colour.
- Native tabs draw no title bar. Screens will draw their own top bar (logo, buttons). When a tab needs detail screens (for example one horse), that tab gets its own stack of screens so the bar stays visible.
- Screens that are not main places (sign-in, later About, Achievements, Contact) open above the tabs and hide the bar.

## Pros
- Real Liquid Glass with no extra code; follows future iOS changes.
- Icons, labels, selected state and screen-reader support come from the system.
- Four tabs fit the Android limit (three to five), so the same bar works on both phones.
- Words come from the translation files, so Arabic works (the bar mirrors by itself).

## Cons and risks
- Less freedom to restyle than a bar we draw ourselves (no custom centre button, limited colour control).
- Tabs must be fixed: adding or hiding a tab while the app runs restarts the navigator.
- Android has no glass; it gets the plain Material bar.
- Fewer tabs means Horses, Calendar and News need another way in, which the Home design must provide.

## Other options we turned down
- **A bar we draw ourselves with `GlassView`:** full control and a gentle shrink, but the glass is only an approximation of the real one, and we would carry the work for safe areas, accessibility and every future iOS change. We built and tried it, then removed it.
- **One icon family on both phones (Phosphor):** identical icons, but they would have to be pictures, which the system tints less cleanly. The owner chose each phone's own icons.
- **Classic JavaScript tabs (`Tabs`):** works everywhere, but no real Liquid Glass.
- **A side menu (hamburger):** hides the main places; people tap it less.
- **Four tabs plus "More":** keeps the bar light but hides one main place.

## Reconsider when
We need a custom centre button or a very custom look, or the native bar blocks a design the owner wants.
