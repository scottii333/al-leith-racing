# 0062 — On newer iPhones the public menu is Apple's own tab bar, used on its own

**State:** Accepted, built (owner's choice, 2026-12-15: "go step 4"; seen on the owner's iPhone: "ok na"). Updates [0061](./0061-public-menu-shrinks-on-scroll.md) on iPhone with iOS 26 or newer.   **Date:** 2026-12-15

**Update 2026-12-23:** The members' menu now uses the trainers' + ([0069](./0069-members-menu-floats.md)).

**In plain words:** the shrinking menu from 0061 was drawn by the app, so on iPhone it did not feel like Apple's own: no glass lens following the finger. Apple's own menu can shrink, but then it keeps only one icon. So the app now uses Apple's real tab bar on its own, outside the part of iOS that shrinks it, and shrinks it the same way as before. Every icon stays, and the glass, the lens and the screen-reader tabs are Apple's.

## What we decided
- **Our own small iPhone module**, `modules/glass-tab-bar/` (Swift, made with Expo's module tool `create-expo-module` 58.0.5): one native view that holds Apple's `UITabBar` with our Phosphor pictures, our navy for the chosen tab (beige in dark mode; Apple draws the other tabs black, white in dark mode), the app's reading direction, and each tab's name for screen readers. It tells the app which tab was tapped.
- **Used only on iPhone with iOS 26 or newer** (`isLiquidGlassAvailable`), and only when the module is in the app's build (`requireOptionalNativeModule`), so an older build shows the capsule instead of an empty box. Older iPhones and Android keep the app's capsule from 0061, with its own hold-and-slide.
- **Apple sizes the bar:** full width and Apple's own height (62 on an iPhone 17 Pro Max), at the bottom, as in Apple's apps. An earlier try that squeezed it into our 64-high capsule looked too small (owner, 2026-12-15).
- **Screen-reader names are set again** each time the bar redraws its buttons, because Apple's bar drops them.
- **The shrink is still ours:** the same spring and rule as 0061, applied to Apple's bar from the outside.
- **Sign in** still opens its screen; the bar then shows the tab people were on again.
- **A tab can have its own size and keep its own colours (since 2026-12-15, issue #230, step 1).** The bar shows each picture at the size it was drawn (28 points for a tab) and tints it, unless the picture is marked `renderingMode: 'original'`, which is shown as drawn. This is for the trainers' +, a ready-coloured 44-point circle ([0040](./0040-icon-menus-and-trainer-plus.md)); no menu uses it yet, the members' menu will (issue #230). An app built before this change ignores the two new fields and shows every picture at 28 points, tinted. Checked on the iPhone 17 Pro Max simulator (iOS 26.5) with a trial trainer menu, light and dark: the + is navy and 44 points, a tap opens New update, and Updates stays chosen after Cancel. The public menu is unchanged: `.maestro/tabs.yaml` passes on the iPhone 18 Pro simulator (iOS 27).

## Pros
- Apple's real glass and its lens that follows the finger, as on Instagram, with every icon still there while it shrinks.
- VoiceOver hears Apple's own tabs ("Home, tab, 1 of 4").
- No new package from outside: only Expo's module tools, already part of Expo.

## Cons
- Swift code of our own to look after; a change to it needs a new build of the app, not just a reload.
- Apple may change how its bar looks on its own in a later iOS; it must be checked with each iOS release.
- Two ways to draw the public menu (Apple's bar on newer iPhones, the app's capsule elsewhere).

## Options not chosen
- **Apple's menu with its own shrink:** least code, but only one icon stays (the owner said no).
- **Make the app's highlight look like glass:** no new build, but still not Apple's lens.

## Checked (2026-12-15)
- iPhone 17 Pro Max simulator (iOS 26), light and dark: Apple's bar with all four icons, shrinking while scrolling and growing back. Maestro `tabs.yaml`, `search.yaml`, `team.yaml` and `wins.yaml` pass (`team.yaml` once failed on the welcome slide's timing and passed when run again).
- The owner's iPhone: a new build with the module, checked by the owner.
- Pixel 8 emulator (Android): the app's capsule as before; the same four Maestro flows pass.
- Arabic, on the same simulator: the bar is mirrored (Home on the right, Sign in on the left), and the tabs have their Arabic names for screen readers. Tapping Wins opens it and moves the highlight; it shrinks while scrolling; Sign in opens the Arabic sign-in screen, and after closing it the highlight stays on Wins.
- `npm run check` passes.
- iPad Pro 11-inch simulator (iPadOS 26.5), portrait and landscape: Apple draws the bar compact and in the middle at the bottom, with all four icons. Team and Wins open and the highlight follows; Sign in opens its screen and the highlight stays on Wins after closing it; it shrinks while scrolling. Maestro's `tabs.yaml` cannot be used on iPad as it is: its welcome-slide swipe starts beside the handle, which is narrower there, so the welcome slide was passed by hand.
- iPhone 17 Pro Max simulator with Reduce Motion on: the bar stays full size while the page scrolls. With Reduce Transparency on: Apple makes the bar solid by itself, and nothing shows through it, even over a dark card.
- **Not checked yet:** VoiceOver on a real phone.

## Reconsider when
- Apple's own menu can shrink while keeping every icon; then the public menu could go back to the system bar.
