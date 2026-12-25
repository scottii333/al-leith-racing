# Navigation: the bottom tab bar

**In plain words:** the bottom bar is how people move between the main places of the app: Home, Team, **Game** (since 2026-12-24, [decision 0118](./decisions/0118-horse-game-in-the-app.md)) and Wins, plus **Sign in** (since 2026-12-15, [decision 0059](./decisions/0059-public-menu-sign-in-and-search.md)). Tap an icon to switch, or hold the menu and slide a finger to the tab you want; Sign in opens the full-screen sign-in instead of switching. Search is a button at the top of Home. The bars show icons only; screen readers still say each tab's name (2026-11-14, [decision 0040](./decisions/0040-icon-menus-and-trainer-plus.md)). On iPhones with iOS 26 or newer the public menu is Apple's own glass tab bar. Why we built it this way, with pros and cons: [decisions/0014-bottom-navigation.md](./decisions/0014-bottom-navigation.md).

## The tabs

| Tab | Address | File | State |
|---|---|---|---|
| Home | `/home` | `src/app/(tabs)/home.tsx` | Latest result, latest wins, numbers, team, our story, and links to the privacy policy, the terms and Contact us. See [home-screen.md](./home-screen.md). |
| Team | `/team` | `src/app/(tabs)/team.tsx` | The trainers by country; a trainer opens a sheet. See [team-screen.md](./team-screen.md). |
| Game | `/game-tab` | `src/app/(tabs)/game-tab.tsx` | A picture from the horse game, **Play**, the best time on this phone and how to play (`src/features/game/game-page.tsx`). Play opens the race full screen and sideways at `/game`, outside the menu; the X comes back here. Controller icon (`game-controller`). |
| Wins | `/achievements` | `src/app/(tabs)/achievements.tsx` | Results at a glance, filters, every win by season. Renamed from "Achievements" on 2026-11-06 (approved design); the address stays `/achievements`, as on the website. See [wins-screen.md](./wins-screen.md). |
| Sign in | (opens `/sign-in`) | `src/app/(tabs)/sign-in-tab.tsx` | Never shown: the menu catches its tap (`preventDefault`) and opens the full-screen [Sign in](./sign-in.md), so the tab people were on stays chosen (the same way as the trainers' +). Person icon (`user-circle`). **While signed in (since 2026-12-21, [#583](https://github.com/scottii333/al-leith-racing/issues/583)) it is named Account, and a tap goes back to the members' area** (to the tab the person left; Updates if nothing is under) instead of opening Sign in (`leavePublicPages`, `src/features/members/leave-public-pages.ts`). |

Horses, Calendar and News are not tabs. They will be pages opened from Home (for example from cards or sections), like on the website. The bar itself is `src/app/(tabs)/_layout.tsx`. The temporary pages use one shared piece, `src/components/ui/screen-placeholder.tsx`. Each real screen replaces its temporary page when it is designed.

## The top of Home

The header (`src/features/home/home-header.tsx`) has today's date, the name, a **bell** (Notifications) and a **Search** button beside it (since 2026-12-15). Search opens its own page over Home (`src/app/search.tsx`), with the keyboard ready; Back returns to Home. Team and Wins have no buttons at the top any more, because Sign in is in the menu.

**Public pages for a signed-in person (since 2026-12-21, [#583](https://github.com/scottii333/al-leith-racing/issues/583), owner's choice):** the members' Updates header (trainer, owner and admin) has a globe button, **Public pages**, beside the bell. It opens this Home on top of the members' area (`PublicPagesButton`, `src/features/members/public-pages-button.tsx`); the menu's last tab then says Account and returns, and Back does too. The bell on this Home still opens the public list. Closing the app and opening it again lands in the members' area as before. Maestro: `.maestro/public-pages.yaml`.

**The end of Home (since 2026-12-24):** Privacy policy, Terms and Contact us (since 2026-12-26), for anyone without signing in. They open our website's pages in the phone's own browser sheet over the app; closing it returns to the same place on Home. Members also have Privacy policy, Terms and their own Contact us screen in Settings. Why there: [home-screen.md](./home-screen.md#why-the-policy-links-are-at-the-end-of-home).

The round buttons are glass on iPhone with iOS 26 or newer, and plain white circles with a soft shadow elsewhere (`src/components/ui/glass-pill.tsx`). In Arabic the header mirrors.

## How it behaves

- **Public menu (since 2026-12-15, [decisions 0061](./decisions/0061-public-menu-shrinks-on-scroll.md) and [0062](./decisions/0062-apple-tab-bar-on-its-own.md)):** it floats over the page, so photos scroll behind it (`ShrinkingCapsule` in `src/components/navigation/shrinking-capsule.tsx`, used by `src/app/(tabs)/_layout.tsx`).
  - **iPhone with iOS 26 or newer:** Apple's real tab bar, used on its own so every icon stays when it shrinks. Its glass, its sliding highlight and the glass lens under the finger are Apple's. It is our own small iPhone module, `modules/glass-tab-bar/` (Swift), placed by `NativeTabButtons` (`src/components/navigation/native-tab-buttons.tsx`). With Reduce Transparency Apple makes it solid by itself. A change to the Swift code needs a new build (`npx expo run:ios`), not just a reload; an older build without the module shows the app's capsule instead.
  - **Older iPhones and Android:** a capsule drawn by the app (`CapsuleButtons` in `floating-tab-bar.tsx`), solid white (deep navy in dark mode).
- **Shrinks while scrolling, like Instagram:** scrolling a main page down (Home, Team, Game or Wins; and for members Updates, Races, Horses, Trainers or Account) makes the whole bar smaller (84%), every icon still there; scrolling up, or reaching the top, brings it back with a soft spring. Switching tabs starts full size. In the app's capsule the chosen-tab highlight glides to the new icon with a spring, as on Apple's bar (`SlidingPill`, position rule `pillOffset` with tests; Arabic mirrors it). With Reduce Motion on, the menu stays still and the highlight moves at once. The rule (when to shrink) is `nextShrink` in `src/components/navigation/shrink-on-scroll.ts`, with tests; the pages pass their scrolling to it with `useTabPageScroll` (`tab-bar-shrink.tsx`), which also scrolls a page back to the top when its chosen tab is tapped again.
- **Hold and slide:** on Apple's bar this is Apple's own: press, slide to a tab and let go, with the glass lens following the finger. The app's capsule copies it: hold for a quarter of a second and the highlight grows a little and follows the finger; letting go opens the tab under it. In both, a quick tap works as before, and letting go on Sign in opens Sign in and the highlight goes back. The capsule's gesture is `useMenuDrag` (`menu-drag.ts`); the rules for where the highlight goes and which tab is under the finger are `dragOffset` and `tabAtFinger` (`pill-offset.ts`, with tests). Both menus have it (members' since 2026-12-16).
- **Members' menu (since 2026-12-16, [decision 0069](./decisions/0069-members-menu-floats.md)):** the same floating menu as the public pages, on iPhone and Android, for the trainer, the owner and the admin (`src/features/members/members-navigator.tsx`, one file for both phones). The trainers' + keeps its own colours. For owners and the admin the Updates tab carries a red number of new updates (since 2026-12-16, issue #296, [members-area.md](./members-area.md)): the app's capsule draws `CountBadge` from the tab's `tabBarBadge`, and Apple's bar shows the same number as its own badge in the bell's red (`badge` and `badgeColor` in `modules/glass-tab-bar`; a new build is needed). Apple reads that number out itself, so its bar gets the tab's plain name (`title`), while the capsule's name carries the number ("Updates, 3 new"). It shrinks like the public menu while the five main pages scroll (Updates, Races, Horses, Trainers, Account; trainer's Account is their profile); the pages opened from them keep it full size.
- **Android (owner's choice 2026-12-12, [decision 0053](./decisions/0053-android-floating-capsule.md)):** a floating capsule drawn by the app (`FloatingTabBar` in `src/components/navigation/floating-tab-bar.tsx`, used by both menus; described above). White in light mode, deep navy in dark mode, 64 high, 16 from each side and 12 above the gesture bar. Since 2026-12-16 the members' capsule floats over the page too ([decision 0069](./decisions/0069-members-menu-floats.md)). While typing (since 2026-12-16): on Android both menus fade and drop a little as the keyboard starts to rise, and come back the same way (only a fade with Reduce Motion), instead of vanishing at once. On iPhone and iPad the menu stays and the keyboard simply covers it, as in Apple's apps: fading Apple's glass bar made its glass disappear when it came back (seen on the owner's iPhone). Checked on the Pixel 8 emulator (light and dark, visitor, trainer and owner) on 2026-12-12.
- **Capsule colours:** the capsule (both menus on Android and older iPhones) uses the brand's colours: navy icons (beige in dark mode), the chosen one solid on a soft navy pill. Set in `FloatingTabBar`. Apple's public bar shows the chosen icon solid in navy (beige in dark mode) on Apple's glass pill, and draws the others black (white in dark mode) (`NativeTabButtons`), in both menus.
- **Search (since 2026-12-15, [decision 0059](./decisions/0059-public-menu-sign-in-and-search.md)):** no longer in the menu. The Search button beside the bell on Home opens it as a page over Home, with the phone's own search bar (`Stack.SearchBar`; at the bottom on iPhone with iOS 26, in the header on Android) and the keyboard ready. Before typing, quick picks (horses, trainers, places) show what can be found; a tap puts the pick's words in the bar. People type or tap, and the wins and trainers that match appear as photo cards, with All / Wins / Team chips; if none match, it says "No Search Results" ([search-screen.md](./search-screen.md)).
- **Icons (since 2026-12-05, [decision 0048](./decisions/0048-phosphor-icons.md)):** both phones use the same Phosphor icons. The chosen tab shows the **filled** (solid) version of its icon and the others the outline (owner's request, 2026-12-05). The bar only takes pictures, so each icon is a pair of small white pictures (`src/assets/icons/tabs/`) that the bar tints, drawn from Phosphor's own drawings by `scripts/make-tab-icons.mjs`. The list of icons is `src/constants/tab-icons.ts`, used by both menus.
- **To add or change a tab icon:** pick it on [phosphoricons.com](https://phosphoricons.com), put its name in the list at the top of `scripts/make-tab-icons.mjs`, run `node scripts/make-tab-icons.mjs` from `mobile/`, and add the pair to `src/constants/tab-icons.ts`.
- **Icon colours (owner's choice 2026-12-05, replacing the grey of 2026-11-14):** the chosen tab is a filled icon in the website's navy (`primary`, `#1d3456`; beige in dark mode, where navy would disappear) on a pill: Apple's glass pill in Apple's bar (both menus on iPhone with iOS 26 or newer), a soft navy pill in the capsule (both menus on Android and older iPhones). In the capsule the other icons are navy outlines. In Apple's bar, the glass bar ignores our colour for the tabs that are not chosen and draws them black (white in dark mode), as in Apple's own apps; checked on the iPhone 18 Pro Max, and for the public bar on the iPhone 17 Pro Max and iPad Pro 11-inch (2026-12-15). Pressing a tab on a newer iPhone shows the system's glass bubble. Apple's bar takes its colour from `NativeTabButtons`; the capsule's is set in `FloatingTabBar`.
- **Light and dark:** both are designed. The selected tab uses the brand colour.
- **English and Arabic:** the names screen readers say come from `src/messages` (`tabs.home`, …). In Arabic the bar mirrors, so the first tab is on the right. The phone's bar follows the phone's own language, not the app's, so `NativeTabButtons` passes the app's direction to Apple's bar; the capsule mirrors by itself; before this fix (2026-12-05) an English iPhone kept the Arabic menu in English order. Checked on the iPhone 18 Pro Max.
- **Members' area:** after sign-in, owners and the admin get their own bar with five tabs: Updates, Races, **Trainers**, Horses and Account (Trainers added 2026-11-14, [decision 0045](./decisions/0045-owner-trainers-tab.md); icon: Phosphor's `users-three`. A trainer's bar has five too: Updates, Races, **+**, Horses, Account. The + opens New update and never stays chosen. Which items a role gets is decided by `memberTabs` (`src/features/members/member-tabs.ts`, with tests); the menu hides the others. See [members-area.md](./members-area.md).
- **How the + works (and what the phone's bar allows):** the + is a real tab of the system bar, marked `disabled`, so the phone does not switch to it; the tap is reported to the app, which opens New update. The + is always navy (beige in dark mode), never black or grey (owner's request, 2026-12-05): on iPhone it is a ready-coloured picture of a navy circle with a white plus, which the bar shows as it is; on Android it is the same solid Phosphor plus in a circle, tinted navy by the bar. Checked on the iPhone 18 Pro Max (light and dark) and the Pixel 8 emulator. On iPhone the circle is 44 points, larger than the tabs' 28-point icons, so it reads as the menu's one action (owner's request, 2026-12-15). It stays in the middle of the row on every phone (not iOS 27's "prominent" style, which moves it to the end). Details in [decision 0040](./decisions/0040-icon-menus-and-trainer-plus.md).
- **Pages that are not main places** (later About, Contact) open on top of the tabs and hide the bar. The back button returns to the tab. A page the app opens straight onto (a link, or Language after a language reload) gets the tab's first page under it (`withAnchor` and `unstable_settings`), so Back stays in the tab and never jumps to another tab. Every Back follows one rule, listed page by page in "Where Back goes" below. Sign in slides up from the bottom and covers the whole screen, with a Close button.

## Where Back goes

**In plain words:** Back always returns to the page a page belongs under, in the same tab. It never jumps to another tab, and never shows the Welcome screen by surprise. Checked page by page on 2026-11-14 ([decision 0047](./decisions/0047-back-everywhere.md)).

A page can be opened four ways: **a tap** inside the app; **a link** (a notification, the website, another app), whether the app was closed or open; **a reload** (only Language, after switching English and Arabic); and the phone's own **Android Back or iPhone edge swipe** on the page.

How it works:

- **Links open in the right tab.** Every link passes through `src/app/+native-intent.tsx`, which names the members' tab a page belongs to (`linkInTab` in `src/features/launch/link-tab.ts`, tested). A horse opens in Horses, Races and one race in Races (since 2026-12-16), the trainers list in Trainers (a trainer, who has no Trainers tab, is sent to Updates), the settings pages in Account, everything else in Updates. Each tab then puts its first page under the linked page (`unstable_settings` anchors), so Back and the phone's gestures stay in that tab.
- **Back buttons check their own stack.** `useBack` (`src/hooks/use-back.ts`, tested) goes back only when a real page of the same stack is under this one. Otherwise it puts the page's natural parent in its place. It never uses `router.canGoBack()`, which also says yes when only another tab is behind.
- **One tap goes back one step (since 2026-12-24).** Every Back, Close and Cancel button goes through `backOnce`, which ignores a second tap for half a second. Android's own Back and the swipe are untouched ([decision 0078](./decisions/0078-open-a-page-once.md)).
- **Settings pages always return to Settings.** Language, Contact us and Change password use `PageHeader`'s `backTo` with the person's Settings page (`settingsHref`), because Settings is the only place that opens them.
- **A page that is not found has a Back too (since 2026-12-18, issue #262).** A horse, a race report, an update, a profile, a trainer, an account or a report that does not exist, or that the person may not see, shows its message with the same Back as the real page (a Close on a sheet), made by one shared piece, `ScreenPlaceholder`, whose `back` is required. The race page already had one.
- **A page that several places open goes back to where the person came from (since 2026-12-18).** A report is opened from Reports and from its notification, and an account's page from Members and from a report's Open profile. They used `backTo`, which always put the list in their place, so Back from a notification jumped to Reports. They now use `fallback`: Back returns to the page under them, and the list only when a link opened them straight. Use `backTo` only for a page that has one way in.
- **Updates is the end of the members' area.** On Updates with nothing opened on top, Android Back closes the app, as on any tab root (`isMembersStart` in `src/features/members/member-tabs.ts`, tested, used by `src/app/members/_layout.tsx`). Before, it left the members' area: after signing in it showed the public Home while still signed in, and after a cold start it flashed Welcome and came straight back. Back on another tab's first page still goes to Updates first.
- **Back while something is saving asks first (since 2026-12-23).** On Edit update and Edit profile, Back during a save asks "Leave while saving?", with Keep waiting and Leave; New update asks the same in its own words. When a save, a report or a removal ends, only its own page closes, even if the person went to another tab meanwhile (`src/hooks/use-close-page.ts`, tested).
- **Sheets inside a page** (Add race, Add horse, every Filter sheet) close on Close, a swipe down or Android Back. In Add race, Android Back first leaves the horse list, then closes the form.

| Page | Tap | Link (app closed or open) | Before this check (link) |
|---|---|---|---|
| Race report `/win/<key>` | The page it came from (Home, Wins, Search, a horse) | Home; Updates when signed in | The Welcome screen |
| Notifications (visitor) `/notifications` | Home | Home | The Welcome screen |
| A trainer's sheet `/trainer/<key>` | Team, the report or Search it came from | Team | The Welcome screen |
| Public Home `/home`, opened from the globe on Updates (signed in, since 2026-12-21) | Back, or the menu's Account tab, to the members' tab the person left | Updates | (new page) |
| The horse game `/game` | The Game tab, with its X (Android Back pauses the race first) | The Game tab | (new page) |
| Search `/search` | Home | The Welcome screen (nothing links to Search today; the same known limit as Sign in) | Was a tab |
| Sign in `/sign-in` | The page it came from | The Welcome screen (unchanged: the start of the public app) | Same |
| A horse `/members/horse/<key>` | The list, profile or notification it came from | The Horses list, in Horses | The Updates list, in Updates |
| A race `/members/race/<id>` (since 2026-12-16, [decision 0073](./decisions/0073-race-page.md)) | The Races list or notification it came from | The Races list, in Races | (new page) |
| Horses `/members/horses`, Account `/members/account` | (tabs, no Back) | Opens in its own tab | Opened inside Updates |
| Trainers `/members/trainers` (and the old `/members/community`) | (tab, no Back) | Owners and the admin: the Trainers tab. Trainers: Updates | Opened inside Updates |
| Updates, nothing on top | Android Back closes the app | Same | Left the members' area: public Home after signing in, a flash of Welcome after a cold start |
| Settings (trainer) `/members/settings` | Account | Account | Updates |
| Language | The person's Settings | The person's Settings | Updates (fixed in PR #66) |
| Language, after a reload | The person's Settings | — | Updates (fixed in PR #66) |
| Contact us, Change password | The person's Settings | The person's Settings | Updates |
| Edit profile | Account (Cancel or Save) | Account | Updates |
| Post, comments, likes, seen by, a profile, Notifications (members), New update | The page under it in the same tab | Updates (their own tab) | Same (already right) |
| A report `/members/admin-report/<id>` (admin) | The page it came from: Reports, or Notifications | Reports, in Account | Reports, even from Notifications |
| A page that is not found (horse, race report, update, profile, trainer, account, report) | The page it came from | The page under it in its tab; Home or Team when nothing is | No Back at all |
| An account's page `/members/admin-member/<id>` (admin) | The page it came from: Members, or the report's Open profile | Members, in Account | Members, even from a report |
| Delete account for a member `/members/admin-delete/<id>` (admin, since 2026-12-24) | The account's page. After a deletion both pages close, back to Members or the report | Account | (new page) |
| Add race, Add horse, Filter sheets, the horse list in Add race | Close the sheet (the horse list returns to the form) | — | Android Back closed the whole Add race form from the horse list |

**A tapped notification while the public pages are open from the globe (since 2026-12-24, #585):** the public pages close first (`openFromOutside` in `src/features/launch/held-page.ts`, the rule is in `src/lib/close-over-members.ts`), so its page opens in the members' area under them and Back stays there. A page kept for after the unlock opens the same way. Someone who looks at the public pages with Face ID still waiting is asked for it first when the page is a members' page, then lands on it once (`src/features/launch/tapped-page.ts`); a race report opens at once, because it is public. A plain link into the members' area (not a notification) also goes back to the members' area that is already open: the router closes the pages above it.

**One known limit.** For a public page opened by a link (race report, visitor Notifications, a trainer's sheet), the Back button goes to Home or Team, but the phone's own gesture (Android Back, the iPhone edge swipe, or swiping the trainer's sheet down) still shows the Welcome screen, the page under it. That is the start of the public app, not another tab, and it leads to Home in one slide.

## Flow

```mermaid
flowchart LR
  open["App opens"] --> welcome["Welcome screen<br/>(photos, no bar)"]
  welcome -->|"Explore Al Leith Racing"| home["Home tab"]
  home -->|"Back arrow"| welcome
  home --> bar{"Tap a tab"}
  bar --> team["Team"]
  bar --> game["Game"] -->|"Play"| race["The race<br/>(full screen, sideways)"] -->|"X"| game
  bar --> achievements["Wins"]
  bar -->|"Sign in (does not switch)"| signin["Sign in<br/>(full screen, slides up)"]
  home -->|"Search button"| search["Search<br/>(over Home, keyboard ready)"]
  search -->|"Back"| home
  home -->|"Privacy policy, Terms (end of Home)"| website["Our website's page<br/>(browser sheet over the app)"]
  website -->|"Close"| home
  signin -->|"Sign in"| members["Members' area: Updates, Races, Horses, Account (+ for trainers)"]
  members -->|"+ (trainers, built)"| newpost["New update"]
  signin -->|"Back"| home
  link["A link or notification"] -->|"+native-intent names the tab"| page["The page, with its tab's first page under it"]
  page -->|"Back (useBack)"| parent["The page it belongs under, same tab"]
```

## To change it

| To... | Do this |
|---|---|
| Rename a tab | Edit its name in `src/messages/en.json` and `ar.json` (`tabs.…`); screen readers say it, it is not shown |
| Change an icon | See "To add or change a tab icon" above; the public menu also lists its pictures in `PICTURES` in `src/app/(tabs)/_layout.tsx`, for Apple's bar |
| Change Apple's public bar itself | Edit the Swift files in `modules/glass-tab-bar/ios/`, then make a new build (`npx expo run:ios`); a reload is not enough. Check it with `.maestro/tabs.yaml` |
| Show a tab's picture larger, or in its own colours, in Apple's bar | Draw the picture at that size in `scripts/make-tab-icons.mjs` (the bar shows it at the size it was drawn), and give it `renderingMode: 'original'` in its `TabPicture` to keep its colours ([decision 0062](./decisions/0062-apple-tab-bar-on-its-own.md)) |
| Add a tab | Add a screen file in `src/app/(tabs)/`, a `Tabs.Screen` in `_layout.tsx` (both phones), its words in both language files, a Maestro step, and update this page. Keep 3 to 5 tabs so each stays easy to tap (the public menu has five now). Restart the dev server with `--clear` after adding a route file. |
| Give a tab detail screens | Make a folder for that tab with its own `_layout.tsx` holding a stack, so the bar stays visible |

## What was checked (2026-11-05)

- iPhone 18 Pro simulator: the real Liquid Glass bar with the moving highlight, three tabs, Back and Sign in on Home. The Maestro flow `.maestro/tabs.yaml` passes (welcome, Explore, tabs, Sign in, back, Back to welcome).
- **Not checked yet on the three-tab version:** Android, iPad, the web build, Arabic on screen, dark mode and larger text size.
