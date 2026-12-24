# Responsive design (phones only)

**In plain words:** the app is for phones only ([decision 0082](./decisions/0082-phones-only.md)). Every screen must look right and be easy to use from the smallest phone to the largest one. Nothing may overlap, be cut off, or need sideways scrolling. Tablets (iPad and Android tablets) are not supported: we do not design, build or test for them.

## Rules

1. **Smallest phone first.** The smallest width we support is **320 points** (a very small Android phone). If it works there, it works everywhere larger.
2. **No fixed-width content.** Content fills the width (`w-full`) and stops at a maximum width from the tokens (`max-w-form` = 480). Fixed heights are only for controls (`min-h-control`).
3. **No width breakpoints.** The phone layout is the only layout: no `tablet:` classes and no layout that changes by screen width. The widths we support run from 320 (a very small Android phone) to about 440 (the largest iPhone).
4. **Bigger text must still work.** Many people raise the text size in their phone settings. Controls grow with the text (minimum heights, not fixed heights) and nothing is cut off.
5. **Touch targets at least 44×44 points.** Tokens `touch` (44) and `control` (48).
6. **Safe areas.** Respect the notch, camera hole, home bar and tab bar on every screen, on all four sides. Read the sizes from `useSafeAreaInsets` (they differ per phone), never type a number for them. Photos may run under the notch; words and buttons may not.
7. **Right-to-left.** Use start/end classes (`ms-`, `ps-`…), never left/right, so Arabic mirrors. Lint enforces it.
8. **Both light and dark** are checked at every size.

## Android rules (learned on the Pixel 8 emulator, 2026-11-12)

Android draws the app edge to edge, under the status bar and under the keyboard, and does not move pages out of the way the way iPhone does. So:

- **Forms move above the keyboard on both phones.** Every `KeyboardAvoidingView` uses `behavior="padding"` on iPhone and Android. The sign-in page, which relies on the iPhone's own keyboard spacing, gets a `KeyboardAvoidingView` on Android only. Before the fix the keyboard covered the email and password boxes.
- **Sheets keep clear of the status bar.** Sheets and slide-up pages (Likes, Comments, Seen by, Add a horse, Add a race, New update, Edit profile) open as full pages on Android, so their top adds the status bar's height there (`src/hooks/use-sheet-top.ts`). Before the fix, Cancel and Add sat under the clock and could not be tapped.
- **Sheets keep clear of the tab bar.** On Android the tab bar stays over a sheet opened from a tab, so the comment box and the last rows of Likes and Seen by sit above it (`src/hooks/use-tab-bar-space.ts`, 80dp, Material 3), except while the keyboard covers it. Before the fix the comment box was hidden and nobody on Android could comment.
- **The clock follows the page.** Dark clock and battery on light pages, white on dark mode, photos and the navy profile top, on both phones. Every screen sets it with the `StatusBar` component (`FocusedStatusBar` for a screen that can sit hidden behind another), never with the navigator's `statusBarStyle` option: Android kept that white clock after Sign in closed, so the members' pages had a nearly invisible clock (fixed 2026-11-14).
- **Close a sheet with the Back button** on Android; swiping down is the iPhone way.
- **Added after the full Android check (2026-12-23):**
  - **Words never pass under the clock.** Every page that scrolls and has no fixed header and no photo at its top ends with `AndroidStatusBarStrip` (`src/components/ui/status-bar-strip.tsx`), a strip in the page's colour behind the clock. iPhone shows its pull-down spinner in that space, so there the strip is only on Home, Team and Wins, which have no pull-down.
  - **Forms end above the menu.** The last box or button of a form leaves room for the floating menu with `useSheetBottom()` (`src/hooks/use-sheet-bottom.ts`).
  - **A box people type in is a view with the text inside.** Android drops a `TextInput`'s own padding when its edge or shadow changes, so the edge belongs to the view around it. Its colours come from `useInputColors()`, or the cursor is teal.
  - **A save closes only its own page.** Someone can press Back while a save runs, so a page closes itself through `use-close-page.ts`, never with a plain "go back" after waiting. That file also says which page to show when nothing is under the closed one.
  - **An alert's title is one short line.** Android cuts it after two; what to do next goes in the message under it. An alert with a Cancel also closes with Back.
  - **Titles are not cut.** Fraunces reaches below its line, and Android cuts what leaves it, so `font-display` lets it show (`tailwind.config.js`).
  - **A photo's size is read from the saved copy.** Android makes the chosen photo smaller but reports the first one's size, and our storage refuses a file whose size does not match (`src/lib/pick-photo.ts`).
  - **Not in our hands:** the calendar dialog's own words ("Select date", the month) follow the phone's language, not the app's; its two buttons follow the app. The buttons of a system alert are still teal: that needs a new build.
- **See-through headers are for iOS 26 or newer only.** On older iPhones and on Android the Search header is solid and the page starts below it. Before the fix the result chips sat over the search box.
- **Search opens its search box at once** on both phones (on Android it is otherwise folded into a header icon; iPhone focuses it when the page has slid in).
- **Name things the way each phone does:** "Face ID" on iPhone, "fingerprint or face" on Android.
- **Boxes with a label and a value get one spoken name** ("Racecourse, Marseille"). iPhone joins them by itself; Android's TalkBack does not.
- **Rebuild the Android development build** (`npx expo run:android`) after any package with native code is added, as for iPhone. An old build crashes with "Cannot find native module".

## Devices we check (before a release, at a milestone, or when the owner asks)

The app is for iPhone and Android phones only. The web build is not a product, so it is not part of this set. While building, each change is seen on one simulator (iPhone 18 Pro) and must follow the rules above so other phones do not break. The whole set below is checked before a release, at a milestone, or when the owner asks, so a phone with a different shape never ships a defect we missed. Anything not checked is named in the report. See [testing.md](./testing.md), "When each check runs".

| Device class | Width (points) | Where we check |
|---|---|---|
| Smallest phone | 320 | Not checked yet: no small Android emulator is installed. Until one is made, say "not checked" in the report. |
| Small iPhone with a notch | about 390 | iPhone 17e simulator |
| iPhone with Dynamic Island | about 402 | iPhone 18 Pro simulator |
| Large iPhone | about 440 | iPhone 18 Pro Max simulator |
| Android phone with a punch-hole camera | about 412 | Pixel 8 emulator (`Pixel_8_API_35`) |

For every screen, check: nothing hidden behind the notch, camera hole or home bar; no sideways scrolling; nothing overlapping or cut off; text readable; buttons reachable with a thumb; both languages; both themes; larger text size.

## Larger text (issues #159 and #160)

At the largest accessibility text size, a word must never break in the middle and a title must never end in "…". Three tools, in this order:

- **Big display titles** (a horse's name, a race report's headline) grow at most 1.3 times (`DISPLAY_MAX_SCALE` in `src/constants/theme.ts`), so they still fit their cover. They also shrink a little more when one word is wider than the screen, with one line per word at most (`wordLines` in `src/lib/word-lines.ts`).
- **Page titles and names** (Notifications, Home, a trainer's name) shrink, down to half, before anything is cut.
- **Boxes side by side** become one column from text size 1.5 up (the race report's facts).
- **Two short form boxes in a row** (`Pair`) become one per row when half the row cannot hold a date at the phone's text size, or sooner in Arabic: `fitsTwoToARow`, see [shared-pieces.md](./shared-pieces.md#pair--srccomponentsuipairtsx).
- **Cards with a fixed look** (the Team and Wins top cards, the horse picker's name bar, the choice list rows) have a minimum height, so they grow with the text and the photo still fills them. Rows that must stay equal (the time and year wheels, the trainer order list) keep their height and stop their words at 1.2 and 1.3 times instead.
- **A small pill beside words** ("Invited" in Members) goes under them above text size 1.3, and the pill grows with its word. On a member's page two pills stand side by side and wrap to a second line when they do not fit.
- **A post's name line** (name, "is feeling", the feeling) wraps: the feeling moves to a second line before the name is ever cut.

## Device check of 2026-11-05 (welcome screen, Home, sign-in sheet)

- **Passed:** iPhone 17e (small, notch), iPhone 18 Pro (Dynamic Island), iPhone 18 Pro Max, iPad mini (portrait), Pixel 8 emulator, web at 320 and 744 wide with no sideways overflow.
- **Found and fixed:** the iPad mini counted as a phone (breakpoint 768 was above its 744 width); the old and new words overlapped for a moment when photos changed; the clock stayed white on Android Home; the glass pills' shadow was cut off by the page below; the web crashed on a setting that only exists on iPhone; the photos' slow zoom made the web page 7 points too wide.
- **Not checked:** iPad landscape, Arabic on screen, dark mode, larger text size, VoiceOver and TalkBack. On the web build the system tab bar sits at the top and covers the Back and Sign in pills at 320 wide; the web is only used for checks, not shipped.

## Earlier check (2026-11-05, sign-in screen, web build)

Widths 320, 375, 768 and 1024 (before the breakpoint moved to 744), light and dark: **no sideways overflow at any size**, form fills the small screens and stops at 480 wide on tablets. Not yet checked on a real iPad or Android tablet, and not with a larger system text size.

## Settings that matter

- **Decided 2026-12-18 ([decision 0082](./decisions/0082-phones-only.md)):** phones only, always upright. `app.json` has `ios.supportsTablet: false`. `orientation` stays `default` on purpose: a full-screen video may turn sideways on a phone ([0030](./decisions/0030-tap-to-play-videos.md)), and iPhone only allows that when the app setting is not locked to portrait. `src/hooks/use-orientation-lock.ts` locks every phone upright at start.
- The device checks of 2026-11-05 below include an iPad and a 744-wide check. They are history; the tablet part no longer applies.
