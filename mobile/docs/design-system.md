# Design system (colours, spacing, text)

**In plain words:** one file holds every colour, gap and text size in the app, so a change in one place changes every screen. Styling uses NativeWind (Tailwind classes for React Native). Why we chose it, with pros and cons: [decisions/0001-styling-nativewind.md](./decisions/0001-styling-nativewind.md).

## Where it is

| File | Job |
|---|---|
| `src/constants/tokens.json` | **The only place values are written.** Edit this to restyle the app. |
| `tailwind.config.js` | Turns the tokens into classes (`bg-primary`, `p-md`, `text-label`). Holds no values of its own. |
| `src/constants/theme.ts` | Gives plain code (not classes) the same colours, and builds the light/dark variables |
| `src/hooks/use-theme.ts` | `useScheme()` says light or dark; `useTheme()` gives the colours for plain code |
| `src/app/_layout.tsx` | Applies the light or dark variables once, on the root view |
| `global.css` | Required Tailwind entry file. Never edited. |
| `tailwind.config.js` setting `darkMode: 'class'` | Light and dark come from the colour variables, not from `dark:` classes. The setting also stops the web build from crashing. |

## How a screen uses it

A component writes classes, for example `className="bg-background p-md"`. It never writes a colour or number. Only the tokens below exist: default Tailwind values such as `p-4` or `bg-blue-500` are switched off on purpose.

## Colours

Same names in light and dark. A screen says "foreground" or "background", never "white" or "black", and the phone's setting picks the value. The palette copies the website (navy-led, warm off-white page).

| Class name | Light | Dark | Used for |
|---|---|---|---|
| `background` | warm off-white | very dark navy | The page |
| `foreground` | near-black navy | warm off-white | Main writing |
| `muted` | mid navy | pale blue | Hints inside empty boxes |
| `border` | deep navy (same as `primary`) | warm beige (same as `primary`) | Strong edges such as choice circles and the photo pickers' dashed boxes. Typing boxes use `field-edge` instead (below) |
| `primary` | deep navy | warm beige | Main button, links, the box you are typing in |
| `on-primary` | white | deep navy | Writing on top of the main button |
| `error` | deep red | soft red | Mistake messages |
| `surface` | white | dark navy card | Cards and tiles that sit on the page |
| `tint` | warm sand | deep navy | Small pills (country tags) and photo placeholders |
| `hairline` | light sand | navy line | Thin 1-point lines between boxes |
| `field` | warm sand | deep navy | The soft fill inside boxes you type in or choose from ([decision 0070](./decisions/0070-filled-input-fields.md)) |
| `field-edge` | grey-blue | slate blue | The thin edge of those boxes at rest. It stands out at least 3 to 1 from the fill and the page (light 3.35 and 3.78, dark 3.32 and 4.10), as accessibility rules ask for edges (WCAG 1.4.11); checked by `tokens.test.ts` |
| `locked` / `locked-edge` | warm grey fill and a paler edge | the card colour and its line | A box that shows a value nobody can change (no box uses it since 2026-12-19, when the unused `LockedField` was removed; the colours stay for the next one). The edge is paler on purpose: a box that cannot be used is exempt from the 3 to 1 edge rule (WCAG 1.4.11); its words are checked at 4.5 to 1 by `tokens.test.ts` |
| `gold` / `on-gold` | deep gold, white text | light gold, navy text | The Group 1 label only |
| `hero-ink` | deep navy (same in dark) | the same | Navy that does not flip: the base under a cover picture and the writing on cream pills and circles |
| `badge` / `on-badge` | red, white figures | brighter red, white figures | The number of unread notifications on the bell (owner's choice, option A, 2026-12-16, issue #263) |
| `venue-meydan`, `venue-abudhabi`, `venue-alain`, `venue-jebelali`, `venue-sharjah` | navy, deep red, light blue, olive, light red | the same | Each racecourse's colour on the Races tab, copied from the website's calendar so both match |

Used as `bg-primary`, `text-foreground`, `border-border`, and so on. The logo's own colours (dark red, black, green) are for the logo and artwork only and are not tokens.

## Spacing

A fixed ladder: `hair` 1, `xs` 4, `sm` 8, `compact` 12, `md` 16, `edge` 20 (the screen edge for text), `snug` 10 and `inset` 14 (the search bar's gaps and its inner edge), `lg` 24, `xl` 32 (between Home's sections), `xxl` 48. Used as `p-md`, `gap-compact`, `px-edge`.

## Corners

Buttons and pills are fully rounded (`rounded-full`). Boxes you type in or choose from use `lg` 16 with Apple's smooth corner curve (the shared field box, [decision 0070](./decisions/0070-filled-input-fields.md)); the update's text box takes `card` 20 through the field box's `radius`. Photo cards use `card` 20, the horse card's name pill `bar` 22, the race card's date tile `tile` 14, big result cards and the story card `hero` 28, tiles `xl` 24, and the comment box `pill` 25 (a pill 50 high). `rounded-icon` 10 is the small square behind a Settings row's icon, and `rounded-check` 5 the tick box of the Filter sheet. `rounded-sm` 4 and `rounded-md` 8 are also available, for example for the logo tile.

## Sizes

`emptyCircle` 88 (the cream circle of an empty screen), `yearWheel` 204 (the height of the year and time cards), `wheelRow` 29 (a row of a wheel), `dropRow` 42 and `dropPad` 9 (a row of the choices card and its air above and below), `calendarWidth` 320 and `calendarHeight` 331 (the calendar card), `timeWheelWidth` 230 (the time card), the corner `popup` 26 and `moreCircle` 36 (the cream circle of the "…" on a win row), for code. `gap-thin` is 2, the small gap between the lines of a row. `min-h-row` 56 (a Settings row) and `min-h-row-tall` 64 (a row of the Language and Contact pages) and `min-h-profile` 80 (the Account profile card), `recordShape` 74 (one loading card of the Admin record, for code), `min-h-control` 48 (every button and box), `min-h-figure` 52 (the box of a figure tile), `min-h-search` 46 (the search bar, as the canvas draws it), `min-w-touch` / `min-h-touch` 44 (smallest thumb target), `max-w-form` 480 (the widest a form grows). For code: the big result card is 420 tall, a win card 220 wide with a 260 photo, a team card 148 wide with a 184 photo.

## Screen width

Shapes: buttons and pills have fully rounded ends (`rounded-full`); typing boxes have 16-point corners. No breakpoints: the app is phones only ([decision 0082](./decisions/0082-phones-only.md)), so there is one layout and no `tablet:` classes. See [responsive.md](./responsive.md).

## Text styles

Two faces ([decision 0020](./decisions/0020-fonts.md)):

- **Titles: Fraunces** (`font-display`), with `text-hero` 30, `text-section` 22 (`text-section-lg` 26 is only for the launch screen), `text-card-title` 22 with a tighter line for the horse card's name, `text-number` 32 and `text-number-lg` 56 for the big figures, and `text-horse-name` 43 for the name on a horse's page. The font is bold by itself; these sizes still ask for weight 700, because Fraunces has no Arabic letters and Android would set the stand-in Arabic ones thin (2026-12-23). Every tab's own title (Updates, Races, Horses, Trainers, Account) uses `text-hero`, as the canvas draws them the same size.
- **Everything else: the phone's own font** (San Francisco on iPhone, Roboto on Android): `text-body` 17, `text-label` 15, `text-caption` 13, `text-button` 17, and `text-month` 12 for the month on a race card's date tile, and `text-eyebrow` 11 in capitals for small labels such as today's date, and `text-figure` 20 semibold for the number in a figure tile (the box of the admin's Stable numbers: a muted name above, a white box with the number at the end, in digits of equal width; the edge is grey-blue at rest, primary while typing, ink with a small ink dot when the figure changed, and red only for an error). A person's row in Likes and Seen by uses `text-row-name` 16 and `text-row-note` 14, as the canvas does; the empty-state circle is `size.emptyCircle` 88.

## Rules (checked by lint)

- No hex colours and no arbitrary values (`bg-[#fff]`, `w-[37px]`). Add a token instead.
- No left/right classes. Use `ms-`, `me-`, `ps-`, `pe-`, `text-start`, so Arabic mirrors.
- Spell out whole class names. `bg-${name}` is invisible to Tailwind.
- **A popup never hides its trigger** (owner's rule, 2026-12-19). Whatever opens a menu, wheel, calendar or small card (a choice box, a date or year box, a filter button, a "…") stays in view while it is open, as the canvas draws it: the card sits right under the box, or above it when there is no room, never over it, and nothing dims or covers the box. Every choice box (`SelectField`), year box (`YearField`) and date or time box (`DateField`) opens our own card through `PopupCard` (`src/components/ui/popup-card.tsx`), placed by `wheelPlacement` (`src/components/ui/wheel-placement.ts`): right under the box and as wide as the box (or the width the canvas draws: 320 for the calendar, 230 for the time wheels), above only when there is no room below, clear of the keyboard and the home bar, mirrored in Arabic. The phone's own menus cannot be placed by us, so they are not used for a field. What stays the system's own: the "…" menus (`MoreMenu`), the comment menu (an alert), alerts, the photo picker and Android's date and time dialogs, which are anchored to their button or are a modal of their own. Full pages that open on purpose (the Filter sheet, Add horse, the horse list of Add race) are separate screens, not popups.
- **A popup inside a sheet is drawn inside the sheet** (seen on the owner's iPhone, 2026-12-19: the Bred in card sat about 68 pt too high, because an iPhone sheet starts 68 pt below the top of the screen and the card was measured from the top of the screen). Every sheet or screen with a popup field wraps its content in `PopupHost` (`src/components/ui/popup-host.tsx`); the card is drawn in a layer of that host and the box is measured from the host's own corner, so the card's place cannot be off by the sheet's offset. A form that starts to scroll closes its open popup. Android keeps a window of its own for the card, where nothing is offset.
- **A popup card matches the box that opens it** (owner's rule, 2026-12-20, [decision 0103](./decisions/0103-popup-cards-match-the-input-boxes.md); it replaces the Liquid Glass card of 2026-12-19). `PopupSurface` paints the card with the `field` fill and draws a 1-point `field-edge` line over it, the same two colours as the typing boxes, on every phone. The edge is a separate layer on top, so it never takes room from the rows. Rows keep the theme's text colour, the chosen row keeps its check, a chosen tile gets a faint tint of the text colour, and the wheel band is already a faint tint. The look is `popupCardLook` (`src/components/ui/popup-card-look.ts`, tested). Dialogs such as the Face ID question stay Liquid Glass.

## Design review: modern, not generic

**In plain words:** before a screen is called finished, it is checked against this list, so it looks made for Al Leith Racing and feels like a modern native app, not a template.

- **One clear focus per screen.** The most important thing is the biggest and first. Nothing competes with it.
- **Clear type scale.** Only the text styles above. Size and weight show importance, not colour alone.
- **Real photos and brand,** never stock icons or empty grey boxes. The logo keeps its own colours.
- **Native parts first:** system tabs, headers, sheets, search bar, menus and haptics. Custom only when the system has nothing.
- **Every state is designed:** loading, empty, error, offline and the normal screen. No blank screens, no spinners without words. A screen that waits for our server shows a shimmer in the shape of its content ([decision 0064](./decisions/0064-skeleton-loading.md)).
- **Motion with a job:** it shows where something came from or went. Short, smooth, and still when Reduce Motion is on.
- **A popup card grows out of its box** (owner's request, 2026-12-19), like the iPhone 26 menu: it opens from 92% size and clear to full size and fully shown with a soft spring (damping 20, stiffness 260, mass 0.8, about 250 ms), from the corner next to its box (top when it is under the box, bottom when above; the right edge in Arabic). Only `transform` and `opacity` move, never the size. With Reduce Motion on it is shown at once. It closes at once, with no exit animation, so the host and the window need no waiting. `popup-motion.ts`, drawn by `PopupSurface`.
- **Readable buttons at every scroll position:** buttons that float over a top photo use `ScrollHeader`, so a bar appears behind them once the photo has gone ([decision 0042](./decisions/0042-buttons-over-a-scrolling-cover.md)).
- **Touch:** targets at least 44×44, main actions within thumb reach, feedback on every press.
- **Both themes and both languages designed,** not just inverted or translated.
- **Words short and said once:** within the limits in [conventions.md](./conventions.md) rule 9. Nothing on a screen repeats another line on it, and no long explanation stands in for a clear design.
- **An empty screen is centred, with an icon:** when a page or list has nothing to show, one icon and one short sentence sit in the middle of the free space, across and down, never at the top of the screen. See "Empty screens" below.
- **Generic signs to avoid:** default cards with a grey border and shadow, every gap the same size, centred text everywhere (except an empty screen), rainbow accents, emoji as icons, a copy of the website's buttons and inputs (the app has its own design), or anything that looks like a starter template.

## Empty screens

**In plain words:** when there is nothing to show yet, the screen says so in the middle, with a small picture above the words, so it never looks broken or half-loaded. The same on iPhone and Android.

- **Where:** the icon and the sentence sit together in the middle of the free space, across and down. The free space is what is left under the header and above the bottom menu. Never at the top-left under the title.
- **The icon:** one Phosphor Regular icon from `src/components/ui/icon.tsx`, 40 high, in the brand blue, on a soft round 88 high cream circle. It is the screen's own sign: Notifications uses the bell, Races the flag and Horses the horse. A new screen picks its own, never a generic one.
- **The sentence:** one short line, centred, in the muted text colour, with the same words the screen already uses ("Nothing new yet.", "No races yet."). No second line.
- **An action:** if one tap fixes it (Add race, Add horse), its button sits right under the sentence, centred. A screen that has no action has no button.
- **Not for these:** loading (a shimmer in the shape of the content, [decision 0064](./decisions/0064-skeleton-loading.md)) and a failed load ("Could not load…" with Try again) keep their own looks.
- **One shared piece:** `EmptyBlock` (`src/components/ui/empty-block.tsx`) draws all of this; screens only give the icon, the sentence and the action.
- **Checked on:** light and dark, English and Arabic (the icon stays in the middle, so nothing mirrors), larger text, and the smallest phone.
- **Read-only roles (since 2026-12-19):** an owner or the admin has no button to tap, so their icon is the muted blue, never navy (`muted`); navy is only for a trainer's screen with an action button. The circle is the same cream everywhere, also on the Trainers tab, where the canvas once drew a darker one. The same look is used for "not found": an update (play circle), a horse, a trainer's profile (person) and a race (checkered flag); the owner's Races use a calendar, and "nothing matches" always uses the magnifier.
- **Seen in the flow canvas:** the empty boards for Notifications (bell), Races (flag), Horses (horse), Updates and an Account's Updates tab (play circle, with New update for a trainer), the horse picker (horse with Add horse, or a muted magnifier for no match).

## A person with no profile photo

**In plain words:** when someone has no profile photo, the app shows its own logo, the Al Leith Racing crest, in their place, never their initials and never a generic person sign.

- **The logo:** the crest in its own colours, flat and solid (the logo rules above stay), about 60% of the avatar, centred on a round cream disc with a thin hairline edge so it shows on white and on tinted rows. The same at every size: 24 for the small "Seen by" faces, 32 in comments, 56 in lists and notifications.
- **When:** whenever a person's photo is missing, everywhere a person is drawn (comments, likes, who watched, notifications, trainer lists, profiles). A person who has a photo shows the photo (rule R29), in the same circle, size and hairline edge, filling it; a photo that fails to load shows the logo again. Every place uses the same component, so no place can still draw letters.
- **Why:** the logo is the app's own sign and is the same everywhere, it is never wrong for a name in Arabic and never shows a name's letters, and it does not fight with the name written beside it as a letter in a circle does.
- **Seen in the flow canvas:** Notifications, Comments, Report sent, Likes, Seen by.
- **In the app:** one component, `LogoAvatar`, draws every person: comments, likes, notifications, Seen by (row and faces), the posts' header, the filter rows, the Trainers tiles and rows, the profile header, the Account, Settings and Edit profile photo, and the admin's member rows (all since 2026-12-19). It takes an optional `photoUrl` and draws the photo through `AvatarPhoto` (`expo-image`, saved under the link without its signature so a replaced photo shows at once and an unchanged one is not downloaded again). Tiles that are not round (a Trainers tile, 96 square with corners of 16) use the same component with rounded corners. Only the trainers of the public Team page, who are not app accounts, keep letters when the stable has no portrait yet (`InitialsTile`; today all 13 have a portrait).

## A horse's card, tile and cover (the swirl and the circle)

**In plain words:** every place that draws a horse as a card or a tile uses the same look, from the flow canvas: the Al Leith swirl (the navy picture with red, green and cream ribbons) with a cream circle. With no photo the circle holds the logo; with a photo the photo sits in the circle. One component draws all of them (`src/features/horses/horse-photo.tsx`, sizes in `horse-circles.ts`), so a card never looks different from one screen to the next.

- **The swirl:** `src/assets/profile/cover.jpg`, filling the card, tile or cover, centred, with no dark layer over it. Navy (`hero-ink`) shows while it loads.
- **The circle:** cream (`hero-logo-tile`), so the logo's black parts stay readable, also in dark mode. A photo sits inside it with a 3 point cream ring, filling the circle. A photo that fails to load shows the logo.
- **Sizes (canvas numbers):** the big card (370 by 208.5, `rounded-hero` 28) has a 98.6 circle with a 52 logo, 7 below the top. The Account Horses tile (a square, `rounded-xl` 24) has a circle 49.6% of its side with a logo 29% of it, in the middle, and the name under it (17, semibold). The picker tile (181 by 159, `rounded-lg` 16, a 1 point hairline, 2 points in blue when chosen) has a 76 circle with a 46 logo, 20 below the top, and a 37 high white name bar at its foot. The page cover has a 152 circle with a 120 logo, 88 under the top of the safe area.
- **The page is the one place a photo fills the cover** (canvas boards "Horse"): the photo fills it and the page fade runs over it. With no photo it shows the swirl and the logo circle like the card.
- **The page fade:** the cover (photo or swirl) is darkened a little at the top for the Back button and fades into the page between 40% and 90% of its height, where the name sits.
- **Which photo:** the trainer's photo first, then the photo of the newest win that has one (rule R29).
- **The card's name bar:** a solid cream pill (`rounded-bar` 22, fill cream at 97%, a white 1-point edge, a soft navy shadow, navy writing), never glass. Details in [horses-and-profiles.md](./horses-and-profiles.md).
- **Other cards with a white fill** (race card 20, win row and the horse's facts card 22, settings groups 20) take their corners from the canvas too.

## A card with no picture

**In plain words:** a win, an update or a horse can be added before it has a picture. The screen then shows the app's own stand-in, never an empty box.

- **Words written on the picture** (Home's latest result, the Wins feature card, the top of a race report, the Team feature card): the swirl alone on navy, so the white words still read. No logo circle, which the words would run into.
- **Words written under the picture** (Home's latest wins, the Search result cards): the swirl with the logo circle, as a horse card.
- **A small picture** (a row of the Wins list, a horse's chip in Search): the logo on cream, as a person with no photo.
- **A trainer's portrait** on the public Team page: initials, as before. **An update with no still** in a profile's grid: the plain block with the horse sign.
- One component draws the swirl for every card: `src/components/ui/swirl-cover.tsx`.

## Known limit

Light/dark variables are applied on the root view. A native screen drawn outside it (some modals) does not get them; wrap it in a `View` with the same variables if one is added.

## To add or change a value

1. Edit `tokens.json` (add a colour to **both** `light` and `dark`).
2. Update the tables above.
3. Run `npm run check`.
