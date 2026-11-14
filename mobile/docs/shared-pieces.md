# Shared pieces

**In plain words:** small reusable building blocks that screens are put together from. They live in `src/components/ui/`. They never contain wording or facts: the screen hands them already-translated text.

## Button — `src/components/ui/button.tsx`

A full-width-capable button.

| Option | What it does |
|---|---|
| `title` | The words on the button (also what a screen reader says) |
| `variant` | `primary` = filled, the one main action on a screen. `secondary` = outline only. |
| `loading` | Shows a spinner instead of words and ignores taps. Screen readers still hear the title and "busy". |
| `disabled` | Faded and ignores taps |

Pressing it dims it slightly, so a tap always gives feedback. It has fully rounded ends (a pill), like the other buttons of the app.

## GlassPill — `src/components/ui/glass-pill.tsx`

A pill-shaped button used on the [welcome screen](./welcome-screen.md) (the Explore button) and on the top of Home (Back and Sign in).

| Option | What it does |
|---|---|
| `label` | What a screen reader says. Always needed, because some pills show only an icon. |
| `title` | The words on the pill. Leave out for an icon-only pill such as Back. |
| `icon` | An icon with one name for iPhone (Apple's) and one for Android (Google's). `arrow-icons.ts` gives arrows that point the way people read, so they flip in Arabic. |
| `onPhoto` | True over a photo (white words, solid version is a white pill). False on a plain page (theme colours, solid version has an outline). |
| `large` | Taller and as wide as the screen, for the one main action of a screen. |
| `onPress` | What happens on tap |

An icon-only pill is a circle. On an iPhone with iOS 26 or newer it is real Liquid Glass. On Android, older iPhones, or when "Reduce Transparency" is on, it is a solid pill. Which one is decided by `src/hooks/use-liquid-glass.ts`.

## TextField — `src/components/ui/text-field.tsx`

A label, a box to type in, and a message line under it.

| Option | What it does |
|---|---|
| `label` | The name above the box. It stays visible while typing (a hint inside the box would vanish). |
| `error` | A ready-to-show message. The box edge and the message turn red and a screen reader announces it. |
| `passwordToggle` | Makes it a password box (dots instead of letters) with a Show / Hide word. The four words are passed in. |
| `ref` | Lets the screen move the cursor into this box (used for "next"). |
| anything a normal text box accepts | Keyboard type, autofill hints, "next/go" key, etc. (not `style` or `className`) |

The box has fully rounded ends. Its edge is deep navy (warm beige in dark mode), with a slightly thicker outline while the user is typing in it, and red on error.

## Update video — `src/components/ui/update-video.tsx` and `update-video-controls.tsx`

A trainer's update video (used in the feed, on an update's page and in New update's preview). It never plays by itself: a still (`poster`) and its length show until Play is tapped, then it plays with sound. Tap the video to pause; the speaker mutes; ⤢ opens the phone's own full-screen player, where the phone may turn sideways. Give it the video's address, the still, the length, a width and a height, `active` (off when swiped away) and the button words (from `src/features/post/video-words.ts`). `withPositionBar` adds a bar to drag through the video. `onPlay` runs each time playing starts (used to record who watched, [decision 0034](./decisions/0034-seen-by.md)). Only one video plays at a time. Times are written by `src/lib/format-clock.ts`. Built on `expo-video` ([decision 0030](./decisions/0030-tap-to-play-videos.md)).

## Search bar — `src/components/ui/search-bar.tsx`

A rounded search bar. Give it `value` and `onChangeText` to type in it, or `onPress` to make the whole bar open something. `filter` adds a round filter button **beside** the bar, with a small number when choices are on ([decision 0039](./decisions/0039-one-filter-sheet.md)). The owners' Filter sheet that this button opens lives in `src/features/trainer-filter/` (see [members-area.md](./members-area.md)).

## Add pill — `src/components/ui/add-pill.tsx`

A small pill outlined in the brand blue with a plus and words, such as "+ Add race" and "+ Add horse" at the top of a trainer's Races and Horses. Give it the words, what a tap does and, for screen tests, an id ([decision 0039](./decisions/0039-one-filter-sheet.md)).

## Choice mark — `src/components/ui/choice-mark.tsx`

The tick box (`box`) or round button (`round`) at the end of a choice row: ticked or empty. Only a picture; the row tells screen readers whether it is ticked.

## Page dots — `src/components/ui/page-dots.tsx`

The lines under a sideways list (Home's Latest results, a post's photos). The open page's dot is a long line that stretches to the next dot while the finger moves. Give it the `count`, the `progress` from `usePageProgress`, and the sizes (`dot`, `long`, `gap`). Hidden from screen readers: the list around it says "1 of 3" instead ([decision 0031](./decisions/0031-page-dots.md)).

## Country flag — `src/components/ui/country-flag.tsx`

A country's flag, using the phone's own flag emoji (Libya, UAE, UK, France, Morocco), so no images are needed. Hidden from screen readers, because the country's name sits next to it. Used in Home's Our story.

## Date field — `src/components/ui/date-field.tsx`

A box for a date or a time with the phone's own picker (SwiftUI on iPhone, Material on Android) from `@expo/ui`. Until something is chosen it shows words such as "Choose the race day"; on iPhone the first tap fills in today and shows the small picker, on Android it opens the phone's dialog. Optional fields get a Remove button. `toIsoDate` and `toTime` turn the choice into "2026-11-22" and "14:30" ([decision 0032](./decisions/0032-trainers-add-their-races.md)).

## Sheet header — `src/components/ui/sheet-header.tsx`

The top of a form sheet, like the phone's own: Cancel, the title, and the main action (Add a race).

## Focused status bar — `src/components/ui/focused-status-bar.tsx`

Sets the colour of the clock and battery while its screen is showing, and gives it back when the screen is left or closed. Use it on screens with a photo or navy top (Sign in, a profile, a horse's page). The members' area sets the dark clock for every other page (`src/app/members/_layout.tsx`). See the Android rules in [responsive.md](./responsive.md).

## Initials avatar — `src/components/ui/initials-avatar.tsx`

A person's initials in place of a missing photo: white letters on navy in light mode, navy letters on cream in dark mode. Every initials circle uses it (a trainer without a photo, owners, Seen by, the team cards). Its two colours are set in code from the theme, because with colour classes the letters were invisible in dark mode on Android (fixed 2026-11-14). A name with no capital letters (an Arabic name) shows a person sign instead of an empty circle. Give it the name, the size and the letters' text classes.

## Logo — `src/components/ui/logo.tsx`

The stable's logo (a copy of the website's, in `src/assets/brand/`). Give it a `size` and a description for screen readers. It has black parts, so use it on a light background (the welcome screen puts it on a light tile).

## Helpers — `src/hooks/`

- **use-theme.ts** — `useScheme()` says light or dark; `useTheme()` gives the colours to plain code that cannot use a class (spinner colour, hint colour). Components otherwise use classes. See [design-system.md](./design-system.md).
- **use-page-progress.ts** — follows a sideways list while the finger moves: gives the page as a fraction (for the page dots) and the nearest whole page (for "1/2" and screen readers). The rounding rule is in `src/lib/page-at.ts`, with tests.
- **use-navigation-theme.ts** — makes the title bar and back button use the brand colors too. Without it the title stays black on the dark page. It is used once, in `src/app/_layout.tsx`.

## Adding a new piece

Put it in `src/components/ui/` only when two or more screens need it; until then keep it in that feature's folder (for example `src/features/sign-in/`). Colours, gaps and text sizes always come from `src/constants/tokens.json` through classes, never typed in. These pieces take no `className` or `style` from outside: layout belongs to the parent's wrapper. Feature-only pieces live in `src/features/<name>/`. Add a section to this doc in the same change.
