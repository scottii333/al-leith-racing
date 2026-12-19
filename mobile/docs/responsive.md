# Responsive design (phones and tablets)

**In plain words:** every screen must look right and be easy to use on the smallest phone and on a tablet. Nothing may overlap, be cut off, or need sideways scrolling. We design for the small phone first and then let wider screens use the extra room.

## Rules

1. **Smallest phone first.** The smallest width we support is **320 points** (a very small Android phone). If it works there, it works everywhere larger.
2. **No fixed-width content.** Content fills the width (`w-full`) and is limited by a maximum width from the tokens (`max-w-form` = 480), so it never stretches across a tablet. Fixed heights are only for controls (`min-h-control`).
3. **One breakpoint: `tablet` (744).** Classes starting with `tablet:` apply from 744 points wide, which is the smallest iPad (mini) held upright. It was 768 until the device check of 2026-11-05 showed the iPad mini was treated as a phone. Nothing else changes the layout by width. Write the phone layout first, then add `tablet:` classes only where a tablet really needs a different layout.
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
- **See-through headers are iPhone only.** On Android the Search header is solid and the page starts below it. Before the fix the result chips sat over the search box.
- **Search opens its search box at once** on both phones (on Android it is otherwise folded into a header icon; iPhone focuses it when the page has slid in).
- **Name things the way each phone does:** "Face ID" on iPhone, "fingerprint or face" on Android.
- **Boxes with a label and a value get one spoken name** ("Racecourse, Marseille"). iPhone joins them by itself; Android's TalkBack does not.
- **Rebuild the Android development build** (`npx expo run:android`) after any package with native code is added, as for iPhone. An old build crashes with "Cannot find native module".

## Devices we check (before a release, at a milestone, or when the owner asks)

The app is for iPhone, iPad and Android only. The web build is not a product, so it is not part of this set. While building, each change is seen on one simulator (iPhone 18 Pro) and must follow the rules above so other phones do not break. The whole set below is checked before a release, at a milestone, or when the owner asks, so a phone with a different shape never ships a defect we missed. Anything not checked is named in the report. See [testing.md](./testing.md), "When each check runs".

| Device class | Width (points) | Where we check |
|---|---|---|
| Smallest phone | 320 | Not checked yet: no small Android emulator is installed. Until one is made, say "not checked" in the report. |
| Small iPhone with a notch | about 390 | iPhone 17e simulator |
| iPhone with Dynamic Island | about 402 | iPhone 18 Pro simulator |
| Large iPhone | about 440 | iPhone 18 Pro Max simulator |
| Android phone with a punch-hole camera | about 412 | Pixel 8 emulator (`Pixel_8_API_35`) |
| Small tablet, portrait and landscape | 744 and up (iPad mini is 744 upright) | iPad mini simulator, turned both ways |
| Large tablet, landscape | 1024 and up | iPad Pro 13-inch simulator |

For every screen, check: nothing hidden behind the notch, camera hole or home bar; no sideways scrolling; nothing overlapping or cut off; text readable; buttons reachable with a thumb; both languages; both themes; larger text size.

## Larger text (issues #159 and #160)

At the largest accessibility text size, a word must never break in the middle and a title must never end in "…". Three tools, in this order:

- **Big display titles** (a horse's name, a race report's headline) grow at most 1.3 times (`DISPLAY_MAX_SCALE` in `src/constants/theme.ts`), so they still fit their cover. They also shrink a little more when one word is wider than the screen, with one line per word at most (`wordLines` in `src/lib/word-lines.ts`).
- **Page titles and names** (Notifications, Home, a trainer's name) shrink, down to half, before anything is cut.
- **Boxes side by side** become one column from text size 1.5 up (the race report's facts).

## Device check of 2026-11-05 (welcome screen, Home, sign-in sheet)

- **Passed:** iPhone 17e (small, notch), iPhone 18 Pro (Dynamic Island), iPhone 18 Pro Max, iPad mini (portrait), Pixel 8 emulator, web at 320 and 744 wide with no sideways overflow.
- **Found and fixed:** the iPad mini counted as a phone (breakpoint 768 was above its 744 width); the old and new words overlapped for a moment when photos changed; the clock stayed white on Android Home; the glass pills' shadow was cut off by the page below; the web crashed on a setting that only exists on iPhone; the photos' slow zoom made the web page 7 points too wide.
- **Not checked:** iPad landscape, Arabic on screen, dark mode, larger text size, VoiceOver and TalkBack. On the web build the system tab bar sits at the top and covers the Back and Sign in pills at 320 wide; the web is only used for checks, not shipped.

## Earlier check (2026-11-05, sign-in screen, web build)

Widths 320, 375, 768 and 1024 (before the breakpoint moved to 744), light and dark: **no sideways overflow at any size**, form fills the small screens and stops at 480 wide on tablets. Not yet checked on a real iPad or Android tablet, and not with a larger system text size.

## Settings that matter

- `app.json` → `ios.supportsTablet: true` (set 2026-11-05). Without it, an iPad runs the app as a small phone window.
- **Decided and built 2026-11-05:** phones stay portrait, tablets may rotate to any direction. `app.json` has `orientation: default`, and `src/hooks/use-orientation-lock.ts` locks phones. Reasons, risks and what is still unverified: [decisions/0010-tablet-rotation.md](./decisions/0010-tablet-rotation.md). Check tablets in landscape too.
