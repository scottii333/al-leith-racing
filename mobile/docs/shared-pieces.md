# Shared pieces

**In plain words:** small reusable building blocks that screens are put together from. They live in `src/components/ui/`. They never contain wording or facts: the screen hands them already-translated text.

## Button — `src/components/ui/button.tsx`

A full-width-capable button.

| Option | What it does |
|---|---|
| `title` | The words on the button (also what a screen reader says) |
| `variant` | `primary` = filled, the one main action on a screen. `secondary` = outline only. `onPhoto` = white with dark words in both themes, for a button on a photo's dark fade (navy on the fade was too faint in light mode). |
| `loading` | Shows a spinner instead of words and ignores taps. Screen readers still hear the title and "busy". |
| `disabled` | Faded and ignores taps |
| `testID` | An id for screen tests, such as `trainer-races-add-empty` |

Pressing it dims it slightly, so a tap always gives feedback. It has fully rounded ends (a pill), like the other buttons of the app.

## Icon — `src/components/ui/icon.tsx`

Every icon in the app's screens, drawn from the Phosphor set, the same on iPhone and Android ([decision 0048](./decisions/0048-phosphor-icons.md)).

| Option | What it does |
|---|---|
| `name` | Which icon, for example `bell`, `share` or `horse`. The list of names is in the file. |
| `size`, `color` | How big, and which theme colour. |
| `filled` | The solid drawing, for something chosen or switched on (a liked heart). Outline otherwise. |
| `mirrored` | Turns the drawing round, for an icon that must face the other way. |

To add an icon, find it on [phosphoricons.com](https://phosphoricons.com) and add one line to the list (and its import). The bottom menus use pictures instead: see [navigation.md](./navigation.md).

## GlassPill — `src/components/ui/glass-pill.tsx`

A pill-shaped button used on the top of Home (Notifications and Search), page headers and sheets.

| Option | What it does |
|---|---|
| `label` | What a screen reader says. Always needed, because some pills show only an icon. |
| `title` | The words on the pill. Leave out for an icon-only pill such as Back. |
| `icon` | The name of one of the app's icons (see Icon below). `arrow-icons.ts` gives arrows that point the way people read, so they flip in Arabic. |
| `onPhoto` | True over a photo (white words, solid version is a white pill). False on a plain page (theme colours, solid version has an outline). |
| `scrim` | With `onPhoto` on a navy cover (a profile, via `ScrollHeader`): the solid icon-only version is a see-through navy circle with a pale edge, as on the flow canvas, not a white one. |
| `chip` | With `onPhoto` over a horse's cover (photo or the dark swirl, via `ScrollHeader`): an icon-only button is always the canvas's white circle with a dark icon and a soft shadow, never glass, so it shows on any photo and in dark mode. The look lives in `glass-pill-look.ts`. |
| `large` | Taller and as wide as the screen, for the one main action of a screen. |
| `onPress` | What happens on tap |

An icon-only pill is a circle. `GlassPillFace` is the same look without the tap, for a native menu that owns the tap (More menu below). On an iPhone with iOS 26 or newer it is real Liquid Glass. On Android, older iPhones, or when "Reduce Transparency" is on, it is a solid pill (an icon-only circle off a photo is white with a soft shadow, 44 across, as on the flow canvas; one with words keeps its navy edge). Which one is decided by `src/hooks/use-liquid-glass.ts`.

## Count badge — `src/components/ui/count-badge.tsx`

The small red number on the bell (members' and the public Home's) and on the members' Updates tab ("option A", issues #263 and #296): white figures on the `badge` colour, on the top end corner of its parent, so it mirrors in Arabic. It is hidden from screen readers: the parent's name carries the number ("Notifications, 3 unread", "Updates, 3 new"). The figures ("99+" above 99) come from `bellNumber` in `src/features/notifications/bell-number.ts`. On Apple's own tab bar, Apple draws the number itself in the same red.

## ScrollHeader — `src/components/ui/scroll-header.tsx`

The floating buttons at the top of a page that starts with a photo or the navy cover: a horse's page, a profile and a race report ([decision 0042](./decisions/0042-buttons-over-a-scrolling-cover.md)). While the photo shows, the buttons are light glass on the photo. Once the photo has scrolled behind them, a bar fades in that covers the clock, shows the page's name in the middle, and the buttons turn to the page's colours. The bar is the system's glass on new iPhones and a plain page-coloured bar elsewhere (Android, older iPhones, "Reduce Transparency"). The fade is skipped with reduced motion.

| Option | What it does |
|---|---|
| `passed` | True once the photo has gone. It comes from `useCoverPassed` (below). |
| `title` | The page's name, shown in the bar. Screen readers skip it, as the page already has it. |
| `start`, `end` | The buttons at each end: a `label`, an `icon` and what a tap does. A missing one leaves an empty space so the name stays centred. |
| `onPhoto` | Leave on for a dark photo or cover. Off when the top is light (a horse with no photo), so the buttons always use the page's colours. |

It also sets the clock's colour. To use it: make the page's list an `Animated.ScrollView`, give it `onScroll` from `useCoverPassed(photoHeight, useScrollHeaderHeight())`, and put `ScrollHeader` after the list.

## TextField — `src/components/ui/text-field.tsx`

A label, a box to type in, and a message line under it.

| Option | What it does |
|---|---|
| `label` | The name above the box. It stays visible while typing (a hint inside the box would vanish). |
| `error` | A ready-to-show message. The box edge and the message turn red and a screen reader announces it. |
| `passwordToggle` | Makes it a password box (dots instead of letters) with a Show / Hide word. The four words are passed in. |
| `direction` | `"ltr"` for a box that only ever holds Latin text (email, password, one-time code), so it reads and aligns left to right even in Arabic. Name boxes keep the app's direction. |
| `ref` | Lets the screen move the cursor into this box (used for "next"). |
| anything a normal text box accepts | Keyboard type, autofill hints, "next/go" key, etc. (not `style` or `className`) |

**A form with several boxes** uses `useNextField(count)` (`src/hooks/use-next-field.ts`): spread `{...field(0)}`, `{...field(1)}` and so on on the boxes. The keyboard's Next key then moves to the next box, and the last box shows Done. A password box also gets `autoCapitalize="none"` and `autoCorrect={false}`, so a shown password is never changed by the keyboard (added 2026-12-13).

## Taps that save — `src/hooks/use-press-once.ts`

A save must never run twice. `Button` and the action of `SheetHeader` (Save, Add, Send) use `usePressOnce` already:
- **An action that waits** (it returns a promise, such as a call to our server): the button shows a spinner and ignores taps until it ends, even if it fails.
- **A quick action:** a second tap within half a second is ignored, so a double tap cannot add the same thing twice.
- **The keyboard closes first** (since 2026-12-16). Boxes keep the keyboard open when a button is tapped, so without this it stayed up after Save. A comment's Send closes it too.

Any other button that saves, sends or opens a picker uses `usePressOnce` too (the Post button and the photo pickers do). Added 2026-12-13.

**Several actions that must never overlap** (Forgot password's Send code, Send a new code and Save) also share `oneAtATime` from the same file, in the screen's logic: one call runs at a time, a call made meanwhile is dropped, and the answer comes back to the screen. `usePressOnce` guards one button; `oneAtATime` guards a whole screen's calls. Added 2026-12-16.

The box is the shared field box (see "Field box" below): a soft sand fill (deep navy in dark mode), a thin grey-blue edge and 16-point corners. While the user types, the edge turns navy (beige in dark mode) and doubles in thickness; on an error it turns red the same way. A box that cannot be changed (`editable={false}`) is faded (changed 2026-12-15, [decision 0070](./decisions/0070-filled-input-fields.md)), unless the screen passes `keepFullStrength`: Change password does, because the canvas keeps its three boxes at full strength while Save waits.

### Typed words are never cut off (every typing box)

Fixed 2026-11-14 after words were cut at the top and bottom on an iPhone. The same rules apply to every box you can type in: this one, the search bar, the Community and horse-picker searches, the comment box and New update's description.

- **Grows, never fixed:** the box is at least 48 points tall (`min-h-control`) and grows with larger text (Dynamic Type, Android font size) instead of cutting it. Space above and below the words comes from the spacing tokens (`py-sm`).
- **One-line boxes** use `inputText` from `src/constants/theme.ts`: only the body text size, with no fixed line height. A fixed line height inside a one-line iPhone typing box pushes the words down and cuts their tops or bottoms, worst with Arabic letters and larger text. The words sit in the middle of the box.
- **Several-line boxes** (comment, description) keep the body line height, which works there, and use `multilineInputText` so the words start at the top.
- **Android:** both styles switch off the extra space Android adds above and below letters (`includeFontPadding: false`), so the words sit in the middle like on iPhone.
- **One side for English-only boxes (the `direction` setting):** the email and password boxes stay left to right in Arabic through the layout direction of a wrapper. Never use text alignment or writing direction on a typing box: with larger text an iPhone then wraps a long email at its hyphen and hides the rest, and a long password can look empty ([issue #571](https://github.com/scottii333/al-leith-racing/issues/571), fixed 2026-12-21). A test in `scripts/text-field-source.test.js` guards this.

## Taps that open a page — `src/hooks/use-open-screen.ts`

A quick double tap must never open the same page twice (two slide-ins, and Back pressed twice). So a tap that opens a page goes through one lock for the whole app: once a page opens, every other open is ignored for 0.6 seconds (`OPEN_LOCK_MS`), whichever button it comes from. Then taps work as normal again. ([Decision 0078](./decisions/0078-open-a-page-once.md), added 2026-12-16.)

- **A button that opens a page:** `const openScreen = useOpenScreen();` then `onPress={() => openScreen('/members/likes/' + key)}`. Always name it `openScreen`: the screen map (`npm run docs:generate`) looks for that name to draw which tap opens which page.
- **A row inside a sheet** (Likes) passes `{ closeSheet: true }`: the sheet closes first, so Back returns to the page under it. An ignored tap does nothing at all, so it cannot close a second page by mistake.
- **A page that already sits in the app** (a tab, or "See all" on Home) passes `{ navigate: true }`: it goes to that page instead of stacking another copy.
- **A `<Link>`** keeps its link and gets `onPress={guardLinkPress}`, so its role and words for screen readers stay the same. The `Link.Trigger` and `Link.AppleZoom` form works the same way.
- **A tap that opens a page in another way** (`router.replace`, a switch of tab, a website page) asks `claimAppOpen()` first and does nothing when it says no. A replace after a save or a sign-out does not ask, so it is never dropped.

Every tap that opens a page uses it, in the members' area and the public one (done 2026-12-18, issue #317). It stays so by itself: ESLint (part of `npm run check`) refuses `push` and `navigate` on the router or the navigation, and a `<Link>` without `onPress={guardLinkPress}`. Left out on purpose is a tap on a phone notification or a link from outside the app (`src/app/_layout.tsx`, `src/features/launch/held-page.ts`): the lock must not drop it.

`usePressOnce` (above) is different: it guards one button that saves, with its own short wait after a quick action. `useOpenScreen` guards every button that opens a page, together, for 0.6 seconds, because a page's slide-in takes longer than a saved tap. Its clock is the phone's steady clock, so changing the phone's time can never leave pages locked.

## Website pages — `src/hooks/use-website-page.ts`

`const openPage = useWebsitePage();` then `openPage('privacy')`, `openPage('terms')` or `openPage('contact')` opens that page of our website inside the app, in the app's language. The end of Home and Settings both use it, so their Privacy policy and Terms are always the same pages. It takes the same 0.6-second lock as "Taps that open a page", so a double tap opens the page once. The addresses are in `src/lib/data/contact.ts`. Added 2026-12-24, tested.

## Update video — `src/components/ui/update-video.tsx` and `update-video-controls.tsx`

A trainer's update video (used in the feed, on an update's page and in New update's preview). It never plays by itself: a still (`poster`) and its length show until Play is tapped, then it plays with sound. No time shows until the length is known, never "0:00" (`videoTime` in `src/lib/format-clock.ts`). Tap the video to pause; the speaker mutes; ⤢ opens the phone's own full-screen player, where the phone may turn sideways. Give it the video's address, the still, the length, a width and a height, `active` (off when swiped away) and the button words (from `src/features/post/video-words.ts`). `withPositionBar` adds a bar to drag through the video. `onPlay` runs each time playing starts (used to record who watched, [decision 0034](./decisions/0034-seen-by.md)). Only one video plays at a time. Times are written by `src/lib/format-clock.ts`. Built on `expo-video` ([decision 0030](./decisions/0030-tap-to-play-videos.md)).

## Search bar — `src/components/ui/search-bar.tsx`

The search box to type in, in the shared field box with its hint inside (since 2026-12-16): give it `value` and `onChangeText`. Every search in the app uses it, Community's included. (The mode where the whole bar opened something was removed on 2026-11-14, when Races got a typed search, [decision 0043](./decisions/0043-owner-races-all-trainers.md).) `filter` adds a round filter button **beside** the bar, with a small number when choices are on ([decision 0039](./decisions/0039-one-filter-sheet.md)). The owners' Filter sheet that this button opens lives in `src/features/trainer-filter/` (see [members-area.md](./members-area.md)).

**Look, checked against the iPhone canvas on 2026-12-19 (owner Updates and Horses boards):** the box is 46 high (`min-h-search`) with 14 inside (`px-inset`) and a 20 search icon in the muted blue, 10 between icon and hint (`gap-snug`); the Filter button is a 44 circle with a 22 icon, 10 from the box. At rest it is cream with a dark icon; with a choice on it turns the main (navy) colour with a light icon, and the number sits in a red badge (18 across, 11 bold) hanging 6 above and 4 past the button's end corner. The look of the button is `filterButtonLook` (`src/components/ui/filter-button-look.ts`, with tests).

## Add pill — `src/components/ui/add-pill.tsx`

A small pill outlined in the brand blue with a plus and words, such as "+ Add race" and "+ Add horse" at the top of a trainer's Races and Horses. Give it the words, what a tap does and, for screen tests, an id ([decision 0039](./decisions/0039-one-filter-sheet.md)). `wide` makes it fill the row, 48 high with a 16 plus, as Add win on a horse's Record. It is the screen's only Add: when the list is empty the screen hides it and shows a filled button in the empty note instead, so there is never more than one Add (owner's choice, 2026-12-15).

## Choice mark — `src/components/ui/choice-mark.tsx`

The tick box (`box`) or round button (`round`) at the end of a choice row: ticked or empty. Only a picture; the row tells screen readers whether it is ticked. The box has corners 5 round (`rounded-check`) and a 14 tick, as the canvas draws the Trainer rows of the Filter sheet.

## Page dots — `src/components/ui/page-dots.tsx`

The lines under a sideways list (Home's Latest results, a post's photos). The open page's dot is a long line that stretches to the next dot while the finger moves. Give it the `count`, the `progress` from `usePageProgress`, and the sizes (`dot`, `long`, `gap`). Hidden from screen readers: the list around it says "1 of 3" instead ([decision 0031](./decisions/0031-page-dots.md)).

## Country flag — `src/components/ui/country-flag.tsx`

A country's flag, using the phone's own flag emoji (Libya, UAE, UK, France, Morocco), so no images are needed. Hidden from screen readers, because the country's name sits next to it. Used in Home's Our story.

## Eyebrow — `src/components/ui/eyebrow.tsx`

The small label above a section or a card (for example "Season 2025" or a trainer's name). In English it shows capitals with wide letter spacing. In Arabic it shows plain joined letters, because spacing pulls Arabic letters apart and Arabic has no capitals. Use it for every such label and pass `spacing="wider"` for the tighter look (the default is the widest). A lint rule stops a new `tracking-` class from being written on any other text (added 2026-12-20).

## Error message — `src/components/ui/error-text.tsx`

A form's red message line, read aloud by a screen reader the moment it appears (WCAG 4.1.3). Android reads it on its own; iPhone does not read new text by itself, so the piece tells VoiceOver directly. TextField and the date field use it, and so do Sign in, Add a horse, Add a race and the admin's trainer choice. Every new form message should use it too, so no error is ever silent (added 2026-12-11).

## Save problem line — `src/components/ui/save-problem-text.tsx`

The one line a form shows when our server could not save: no connection, the sign-in ended, the server did not accept it, some words are not allowed ([decision 0116](./decisions/0116-word-filter.md)), the photos and videos of today are used up, the horses or races of the last 24 hours are used up (both [decision 0051](./decisions/0051-api-protection.md)), or saving is not available right now. It uses the Error message above, so a screen reader hears it at once. The reason comes from `saveProblemFor` in `src/lib/api/save-problem.ts` (with tests), so every form names the same seven reasons in the same words. Forms longer than a screen scroll back up to it with `useScrollToLine` (`src/components/ui/form-scroll.tsx`). Used by Add a horse and Add a race (added 2026-12-15), Add a win and the admin's Correct name (2026-12-16); each new form that saves through our server should use it too.

## More menu — `src/components/ui/more-menu.tsx` and `more-menu.android.tsx`

The glass "…" button with the phone's own menu opening from it (since 2026-12-16, [decision 0074](./decisions/0074-trainer-edits-and-removes-a-race.md)). The menu opens next to the button, closes with a tap outside it (and with Back on Android), and mirrors in Arabic. The button looks exactly like the icon-only GlassPill above (it reuses its look, `GlassPillFace`).

| Option | What it does |
|---|---|
| `label` | What a screen reader says for the button, such as "More". |
| `actions` | The choices, in order: `{ id, label, icon?, destructive? }`. `icon` is an iPhone symbol name, such as `pencil` or `trash`. A `destructive` choice shows in red. |
| `onSelect` | Gets the `id` of the tapped choice. |
| `title` | Shown above the choices on iPhone, such as the race's name. Android's menu has no title. |
| `onPhoto` | True when the button sits on a photo, as on GlassPill. |
| `chip` | With `onPhoto`: a white circle with a dark icon, as on GlassPill. |
| `testID` | For screen tests; it sits on the button. |

- **iPhone (`more-menu.tsx`):** SwiftUI's pull-down menu through `@expo/ui`'s `MenuView`. Each choice has its symbol; a red choice has a red symbol too.
- **Android (`more-menu.android.tsx`):** Material 3's drop-down menu, built from `@expo/ui`'s Compose pieces, because `MenuView` cannot take colours and would show the wallpaper's (lavender on many phones). The menu is our card colour (white, navy in dark mode) with our text colour, and the red choice uses our error colour. Only this menu gets these colours; the rest of the app is unchanged. No icons, because they would need image files of their own.
- **Screen readers:** the button is read as "More, button", and a double tap opens the menu on both phones.

How our choices become the iPhone's menu, and which colours Android's menu gets, are tested in `more-menu-actions.test.ts`. Used by the trainer's race page (Edit race, Remove race); the horse page uses it next.

## Two-answer dialog — `src/components/ui/confirm-dialog.tsx`

A small question in the middle of the screen: one title, two answers (pill buttons: the cancel on the left, the confirm on the right in bold), over a dimmed page ([decision 0084](./decisions/0084-face-id-question-after-sign-in.md)). Our own card, so it keeps its size on every iOS version; the system alert grew to full height on iOS 27.2. Liquid Glass with two glass pill buttons on iOS 26 or newer (the owner's choice, 2026-12-20), a solid card with two solid pills elsewhere or with Reduce Transparency on. It is drawn over the page, not in a Modal, because glass inside a Modal showed nothing of the page behind it. A tap outside the card does nothing, and Android's Back runs the cancel. With larger text (above 1.3 times) the two answers sit one above the other. Used by the Face ID question. Android's Material 3 look comes with the Android work.

## Saved toast — `src/components/ui/toast.tsx` and `src/lib/toast.ts`

The short message at the top of the screen after our server kept a change: a navy pill (cream in dark mode) with a tick and two or three words, for 2.5 seconds ([decision 0071](./decisions/0071-saved-toast.md)). A form calls `showToast(t('…'))` once its save worked; `ToastHost`, drawn once in `src/app/_layout.tsx`, shows it, so it still appears after the sheet closes. A new toast replaces the last one; a tap hides it early. VoiceOver and TalkBack read it once, and with Reduce Motion on it does not slide. A failed save stays in the form with the save problem line above; the one exception is a like that could not be saved, which has no form, so it shows the same pill with a warning sign instead of a tick (`showToast(words, 'problem')`). The timing is tested in `src/lib/toast.test.ts`. Used by Add a horse, Add a race and the admin's Correct name (2026-12-16).

## Form body — `src/components/ui/form-scroll.tsx`

The scrolling body of every form (Add a horse, Add a race, New update, Change password, the admin's sheets). It keeps the box being typed in just above the keyboard, the same way on iPhone and Android and inside sheets, lets a tap on a button go through while the keyboard is open, and closes the keyboard when the form is dragged ([decision 0072](./decisions/0072-keyboard-controller.md)). It needs `KeyboardProvider` in `src/app/_layout.tsx`. A new form uses `FormScroll` instead of a `ScrollView` inside a `KeyboardAvoidingView`.

## Date field — `src/components/ui/date-field.tsx`

A box for a date or a time. Until something is chosen it shows words such as "Choose a day"; the first tap fills in today (or now) and opens our own card **right under the box**, never over it (rule R30). A date opens a month calendar (`calendar-card.tsx`, 320 wide as on the canvas, with the phone's own calendar inside; choosing a day closes it); a time opens an hour wheel and a minute wheel (`time-wheel.tsx`, 230 wide). A tap outside closes the card, and the box keeps its ring while it is open. On Android the first tap opens the phone's own date or time dialog instead: it is a modal of its own that covers nothing of the form, so it is a system dialog and is left as it is. Optional fields get a Remove button. A chosen day or time sits in a soft grey pill inside the box, as on the canvas, and a day is written with a short month, "18 Dec 2026" (`date-text.ts`, with tests), so it fits in half a row. Add a race puts Date and Time side by side in a Pair. `toIsoDate` and `toTime` turn the choice into "2026-11-22" and "14:30" ([decision 0032](./decisions/0032-trainers-add-their-races.md)).

The box looks like every other form box: the shared field box below, with a red edge and ring on an error.

## Select field — `src/components/ui/select-field.tsx`

A field box that opens our own choices card (`dropdown-card.tsx`) **right under the box** to choose one item from a list (rule R30; replaces the phone's own menu of [decision 0085](./decisions/0085-updates-with-photos-videos-and-a-feeling.md), which could not be placed). It is the same on iPhone and Android. It shows the label (with a note such as "(optional)"), the chosen word and arrows, or the placeholder; the box keeps its ring while the card is open. `noneLabel` adds a first row that clears the choice ("No horse"); `clearLabel` shows an x instead of the arrows. Used for Sex, Breed, Bred in, Country, Level, Surface, the horse and the feeling.

## Dropdown card and popup card — `src/components/ui/dropdown-card.tsx`, `popup-card.tsx`

`PopupCard` is the one floating card behind every choice, year, time and date popup: a transparent full-screen layer (a tap on it closes the card, nothing is dimmed) and a card placed by `wheelPlacement` under the box, or above it only when there is no room below, clear of the keyboard and the home bar, and mirrored in Arabic. A card above its box hangs from its bottom edge (`bottom` in the placement), so it always sits `spacing.sm` from the box whatever its height; the calendar passes `fit`, so it is only as tall as the month needs (a month with five week rows is shorter than one with six, up to `calendarHeight` 331) and no empty strip is left between it and its box ([issue #574](https://github.com/scottii333/al-leith-racing/issues/574)). The card grows out of its box when it opens (`PopupSurface`: from 92% size and clear to full size with a soft spring, about 250 ms, from the corner next to the box; shown at once with Reduce Motion; no exit animation; the numbers are in `popup-motion.ts`), both inside a host and in a window of its own, so the window has no fade of its own. The card has the fill and the thin edge of the input boxes (the `field` and `field-edge` colours), on every phone, in light and dark ([decision 0103](./decisions/0103-popup-cards-match-the-input-boxes.md)). `popup-card-look.ts` holds that choice and the faint tint of a chosen tile. Inside a `PopupHost` (`popup-host.tsx`, put around the content of a sheet or screen that has popup fields: Add and Edit horse, win and race, New and Edit update) the card is drawn in a layer of the sheet itself, and `usePopupAnchor` measures the box from the host's corner (`hostRelative`), so a sheet that starts 68 pt below the top of the screen cannot shift the card; `FormScroll` closes an open popup when the form starts to scroll. Without a host, and on Android, the card is a window of its own over the whole screen, which measures its own corner first. `DropdownCard` fills it with the choices as on the canvas: the card is as wide as the box with corners of 28, rows 42 tall (a check beside the chosen one), 6 rows or fewer all show, a longer list shows five and a half rows and scrolls, and the card opens scrolled so the chosen row is in view (`dropdown-layout.ts`, tested). When the rows have drawings (the eight feelings) they are laid out two to a line as on the canvas, tiles 48 tall. Rows are `option`s in a `list`, with their chosen state; each row has the test id `option-<id>`.

`tone` picks the label look. `plain` (the default) is New update's: a muted label with 8 points under it. `form` is every form's (Add a horse, Add a win, Add a race): a dark label, 15 semibold, with 4 points under it, like the text boxes. The note is always the lighter, thinner word. The arrows are the dark colour in both tones, as on the canvas.

## Field box — `src/components/ui/field-box.ts`

The one look for every box you type in or choose from, so forms never drift apart ([decision 0070](./decisions/0070-filled-input-fields.md), 2026-12-15). `fieldBoxClass` gives the classes and `fieldBoxStyle` the outer line; each takes whether the box is in use (`focused`), wrong (`error`) or locked (`disabled`).

| State | Look |
|---|---|
| At rest | Soft fill (`field`), thin edge (`field-edge`), corners `rounded-lg` 16, at least 48 tall (`min-h-control`), no shadow |
| Typing | Edge and a second thin outer line in `primary`, about 2 points in all; nothing moves |
| Wrong | The same in `error`, with the message under the box |
| Locked | Faded to 40% |
| Corner | `radius`: `lg` 16 (default), `card` 20 (the update's text), `full` (the comment line, a pill 50 tall) |

The name of the box always stays above it, never only as a hint inside. Search boxes are the one exception: like the phone's own search field, they show a hint inside and give screen readers a name instead. Used by TextField, the date field, the Horse box in Add a race, the search in the horse picker, the shared search bar, the comment box and New update's description (the last three since 2026-12-16, [issue #239](https://github.com/scottii333/al-leith-racing/issues/239)).

## Text field note — `src/components/ui/text-field.tsx`

`note` is the lighter word after a label, such as "(optional)": the label stays dark, 15 semibold, and the note is thinner and muted, as on the canvas forms. `radius` takes the same corners as the field box. A screen reader hears the label and the note together.

## Pair — `src/components/ui/pair.tsx`

Two short boxes side by side with the same width and 16 between them: Year and Sex, Sire and Dam, Date and Level, and on the admin's win form Date and Level, Time and Odds, Runners and Prize (issue #575). Each box has its label above and its problem under it. Use it only for boxes with short words (dates, small numbers, a choice such as G1 or None), never for names or long words.

It goes **one per row** when two would not fit, so nothing is cut off. The rule is `fitsTwoToARow` in `pair-fit.ts` (tested in `pair-fit.test.ts`): half of the row, less the box's own space, must hold the widest short words (a chosen date such as "30 Sep 2026", about 92 points at normal text, 108 with an Arabic month) at the phone's text size, plus the grey pill around it. In practice: two to a row from 375 wide at normal text; one per row on a 320 or 360 phone, with larger text on most phones (1.3 times needs about 430 wide), and sooner in Arabic. The numbers are estimates, not measured on a phone. One per row keeps the form's own spacing, because the two boxes are then simply the form's next two rows. A popup opened from a half-width box is as wide as that box (the calendar keeps its own 320 and moves under the box's edge); keep a choice list in a pair short.

## Year field — `src/components/ui/year-field.tsx`

A box for a year, as on the canvas Add a horse. Empty, it shows "Choose a year" and the arrows. A tap opens a small card **under** the box with our own wheel of years (`wheel-column.tsx`), as wide as the box and 204 tall; the first tap lands on three years before the newest year, and a tap anywhere else closes the card. It is our own wheel, not the phone's, because the phone's wheel cut the years off at that width. Rows snap under a soft band and fade away from it as on the canvas; a screen reader treats the wheel as an adjustable value. The box stays in view with its ring on and nothing is dimmed over it; the card is placed by `wheelPlacement` (`wheel-placement.ts`, tested in `wheel-placement.test.ts`), shorter rather than over the box. Chosen, the box shows a grey pill with the year and a **Remove** link. Android has the same wheel. The screen gives `minYear`, `maxYear`, `placeholder` and `removeLabel`; the pieces are `year-wheel.tsx`, `wheel-column.tsx` (with `wheel-math.ts`, tested) and `year-choices.ts` (the list of years, tested in `year-choices.test.ts`).

## Empty block — `src/components/ui/empty-block.tsx`

What every empty list and sheet shows ([design-system.md](./design-system.md#empty-screens)): a cream circle 88 across with the screen's sign 40 high in navy, one short muted line 16 under it, and, when one tap fixes it, the navy button 24 under the line. It grows to fill the free space and centres itself there (the list around it needs `flexGrow: 1`), and with `muted` the sign is the muted blue, used for "nothing matches your search". Used by trainer Races and Horses, the owner's Races, Horses and Trainers tabs (muted, since 2026-12-19: no photo card), the Updates feed, Notifications, an Account's Updates and Horses tabs, the horse picker and every "not found" page and sheet of a race, horse, trainer profile or update. It replaces the photo card, the 96 and 64 circles and the plain text that screens used for "No horses yet", "No races yet" and the like.

## Sheet header — `src/components/ui/sheet-header.tsx`

The top of a form sheet, like the phone's own: Cancel, the title, and the main action (Add a race, Edit race). `actionOff` dims the action and turns it off while there is nothing to send, such as an edit with nothing changed. The title stays on one line and cuts off with "..." when a name is long. Cancel and the action get the same width (the wider one's), so the title sits in the middle of the screen as on the canvas.

The Report sheet's lock note (`LockNote`, `src/features/admin/sheet-frame.tsx`) is 40 high with one line and 60 with two, as drawn. A list of choices such as the Report reasons uses `SettingsRow` with `choice`: a 48 high row that screen readers hear as a radio button, checked or not. Rows that open a page stay 56 high.

## Strip behind the clock — `src/components/ui/status-bar-strip.tsx`

`StatusBarStrip` is a band in the page's colour behind the clock and battery, so words do not scroll under them. It comes after the page's list. Home, Team and Wins use it on both phones. The members' and admin pages use `AndroidStatusBarStrip`, because iPhone shows the pull-down spinner in that space. Pages with a photo or navy top (a horse, a profile) have none; the Game tab shows it only once its picture has scrolled away.

## Focused status bar — `src/components/ui/focused-status-bar.tsx`

Sets the colour of the clock and battery while its screen is showing, and gives it back when the screen is left or closed. Use it on screens with a photo or navy top (Sign in, a profile, a horse's page). The members' area sets the dark clock for every other page (`src/app/members/_layout.tsx`). See the Android rules in [responsive.md](./responsive.md).

## Swirl cover — `src/components/ui/swirl-cover.tsx`

The Al Leith swirl filling its box, on navy. It is what a card shows when it has no picture, and the background of every horse card. Give it a `circle` (size and logo size) for the cream circle with the logo, or leave it out when words are written over the box. See [design-system.md](./design-system.md#a-card-with-no-picture).

## Logo avatar — `src/components/ui/logo-avatar.tsx`

A person's photo, or, when they have none or it fails to load, the Al Leith crest on a cream circle with a hairline edge, about 60% of the circle (19 in 32, 34 in 56). It is the only way the app draws a person (owner's rule, 2026-12-19): comments, likes, notifications, Seen by, the post header, filter rows, Trainers cards and rows, profiles, Account, Settings, Edit profile and the admin's member rows. Give it the size and the person's `photoUrl`; a card shape also takes a height and a corner. The sizes come from `src/lib/avatar-box.ts` (tested).

## Initials tile — `src/components/ui/initials-tile.tsx`

The initials of a public Team page trainer in place of a portrait the stable has not supplied: white letters on navy in light mode, navy letters on cream in dark mode. Only the Team page cards and rows use it (decision 0063: those trainers are not app accounts); no app account ever shows letters, see the logo avatar above. Its two colours are set in code from the theme, because with colour classes the letters were invisible in dark mode on Android (fixed 2026-11-14). Give it the name, the size and the letters' text classes.

## Logo — `src/components/ui/logo.tsx`

The stable's logo (a copy of the website's, in `src/assets/brand/`). Give it a `size` and a description for screen readers. It has black parts, so use it on a light background (the welcome screen puts it on a light tile).

## Skeleton — `src/components/ui/skeleton.tsx`

What a screen shows while it waits for our server: soft shapes where the content will be, with a band of light sweeping across them in the reading direction (left to right in English, right to left in Arabic), [decision 0064](./decisions/0064-skeleton-loading.md). Wrap the screen's own placeholder in `Skeleton` and build it from `SkeletonBlock`s, each sized with classes so it copies the real layout. One band runs for all the shapes. With Reduce Motion on the shapes stand still, and screen readers hear "Loading" once. Show it only through `useSlowWait` (below), so a fast answer never flashes grey. The owners' Races placeholder is the first: `src/features/races/race-card-placeholder.tsx`.

## Load problem — `src/components/ui/load-problem.tsx`

When a screen could not load: a tinted card with a short title (each screen gives its own, for example "Could not load races"), "Check your connection, then try again." and a **Try again** button. When a saved copy is already showing, a screen keeps it and adds the one line "Could not update, pull down to try again." (`loadProblem.savedNote`) instead.

## Nothing to show — `src/components/ui/screen-placeholder.tsx`

**In plain words:** the page or sheet a person sees when what they opened is not there, such as "This horse could not be found." It always has the same Back (a page) or Close (a sheet) as the real page, so nobody is left on a dead end. `back` is required, so a new "not found" page cannot forget it (issue #262). A page shows the Back header with its title and the message in the middle; with an `icon` (the update, horse and profile pages, since 2026-12-19) the message is the shared empty block in the muted colour, as the canvas draws "not found" (a play circle, a horse, a person); a sheet shows a Close button, its title and the message. Back follows the rules in [navigation.md](./navigation.md#where-back-goes): it returns to the page under it, and to `fallback` only when a link opened the page.

## Helpers — `src/hooks/`

- **use-slow-wait.ts** — `useSlowWait(waiting)` says when to show the `Skeleton`: only after 0.3 seconds of waiting, and then for at least 0.5 seconds so it never flickers. The rule is a plain function, `nextSlowWaitStep`, with tests.
- **run-once.ts** (`src/lib/run-once.ts`) — `runOnce(busyRef, task)` runs a task unless one is already on its way and always lets the next tap in, even when the task throws. A second tap on Remove update or Remove horse is dropped with it (rule R26, tested in `run-once.test.ts`).
- **use-pull-refresh.ts** — `usePullRefresh(reload, failed)` gives what a screen needs for the pull-down (issue #290): `pulled` for the spinner, `onRefresh`, and `failed`. The spinner shows while our server is asked again, for at least 0.7 seconds so a quick answer does not hide it, and goes even when asking fails. Pages hand it to `pullDownControl` (the phone's own spinner, in `src/components/ui/pull-down.tsx`) and show `PullDownNote`, the short line "Could not update, pull down to try again." when asking failed and the data stayed. `reloadTogether([...])` joins several lists into one pull, so a page made of more than one list (a profile's updates and horses, a horse and its Record) waits for the slowest. Notifications, a race's page, a horse's page, an update's page, both kinds of profile, an admin's account and report pages, and (since 2026-12-19) Home, both Horses and Races lists, Trainers and the admin's Members, Reports and Record lists use it, so the 0.7 seconds hold on every screen. **"Refreshing…" pill, iPhone only (since 2026-12-22; not on Android since 2026-12-24, where the round spinner is in plain sight and both together were two loading signs):** the phone's own spinner sits under the Dynamic Island and is easy to miss, so on an iPhone, while any pull-down asks our server again, a short pill "Refreshing…" with a small spinner shows under the status bar, on every page (`src/components/ui/refreshing-pill.tsx`, put once in `src/app/_layout.tsx`; the count of running pulls is in `src/lib/refreshing.ts`, so two pulls at once keep it up until both end). It goes with the spinner, also when asking fails. A failed reload never throws: `runPull` catches it and the screen shows the saved copy through `failed`. **Every screen that shows data from our server has the pull-down, except** the sheets (Comments, Likes, Seen by: on iPhone a sheet takes a downward drag at its top for closing itself, so the pull would close it) and forms (Edit horse, Edit update and others: a refresh could wipe what was typed); both read the newest copy each time they open, and pulling their page down also asks again for the comments, replies, likers and viewers on screen (`src/lib/api/refresh-lists.ts`).
- **use-trainer-list.ts** — `useTrainerList()` gives the trainer accounts from our server (owners and the admin only) and where they stand (shimmer, problem, ready), for the Trainers row, the Trainers tab and a trainer's profile.

- **use-theme.ts** — `useScheme()` says light or dark; `useTheme()` gives the colours to plain code that cannot use a class (spinner colour, hint colour). Components otherwise use classes. See [design-system.md](./design-system.md).
- **use-page-progress.ts** — follows a sideways list while the finger moves: gives the page as a fraction (for the page dots) and the nearest whole page (for "1/2" and screen readers). The rounding rule is in `src/lib/page-at.ts`, with tests, and so is counting from the right in Arabic, where the first page is on the right.
- **use-close-page.ts** — `useClosePage(parent)` closes the page it is used in and no other; when nothing is under it, `parent` (Updates, Races, Horses, Account…) takes its place. `useCloseWithPageUnder(name, parent)` closes it together with the page under it, for the end of a deletion: the deleted thing's own page would only say "not found". `usePageOpen()` says whether the page is still open. `useHeldSave(parent, save)` makes the phone's Back ask "Leave while saving?" until a save ends. For anything that closes a page after waiting for our server. Tested.
- **ask-leave.ts** — `askLeave(t, title, onLeave)` is that question, with Keep waiting and Leave. New update, Edit update and Edit profile share it.
- **use-sheet-bottom.ts** — `useSheetBottom()`, the room a form leaves at its end so the floating menu never covers its last box.
- **use-input-colors.ts** — `useInputColors()`, the hint, cursor and marking colours of every box people type in. Android would paint them teal.
- **use-cover-passed.ts** — follows a page's scroll and says when its top photo has gone behind `ScrollHeader`'s bar. The rule is in `src/lib/cover-passed.ts`, with tests.
- **use-back.ts** — `useBack(parent)`, the Back of every page: goes back to the page under it in the same stack, otherwise puts `parent` in its place, so Back never jumps to another tab or to Welcome. Used by `PageHeader` too. `backOnce(go)` wraps what every Back, Close or Cancel button does, so a double tap goes back once ([decision 0078](./decisions/0078-open-a-page-once.md)). Tested; see [where Back goes](./navigation.md#where-back-goes).
- **use-navigation-theme.ts** — makes the title bar and back button use the brand colors too. Without it the title stays black on the dark page. It is used once, in `src/app/_layout.tsx`.

## Adding a new piece

Put it in `src/components/ui/` only when two or more screens need it; until then keep it in that feature's folder (for example `src/features/sign-in/`). Colours, gaps and text sizes always come from `src/constants/tokens.json` through classes, never typed in. These pieces take no `className` or `style` from outside: layout belongs to the parent's wrapper. Feature-only pieces live in `src/features/<name>/`. Add a section to this doc in the same change.
