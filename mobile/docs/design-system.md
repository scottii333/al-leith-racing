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
| `border` | steady blue-grey | steady blue-grey | Edges of boxes (strong enough to see, as accessibility rules ask) |
| `primary` | deep navy | warm beige | Main button, links, the box you are typing in |
| `on-primary` | white | deep navy | Writing on top of the main button |
| `error` | deep red | soft red | Mistake messages |

Used as `bg-primary`, `text-foreground`, `border-border`, and so on. The logo's own colours (dark red, black, green) are for the logo and artwork only and are not tokens.

## Spacing

A fixed ladder: `xs` 4, `sm` 8, `md` 16, `lg` 24, `xl` 32, `xxl` 48. Used as `p-md`, `gap-sm`, `mt-lg`.

## Corners

Buttons, boxes and pills are fully rounded (`rounded-full`). `rounded-sm` 4 and `rounded-md` 8 are also available, for example for the logo tile.

## Sizes

`min-h-control` 48 (every button and box), `min-w-touch` / `min-h-touch` 44 (smallest thumb target), `max-w-form` 480 (forms stop growing on a tablet).

## Screen width

Shapes: buttons, boxes and pills have fully rounded ends (`rounded-full`). One breakpoint only: `tablet` (744 points, the width of the smallest iPad held upright). Write the phone layout first, then add `tablet:` classes only where a tablet needs a different layout. See [responsive.md](./responsive.md).

## Text styles

`text-body`, `text-label`, `text-caption`, `text-button`. Each sets size, weight and line height. No custom font is loaded yet, so the phone's own font is used.

## Rules (checked by lint)

- No hex colours and no arbitrary values (`bg-[#fff]`, `w-[37px]`). Add a token instead.
- No left/right classes. Use `ms-`, `me-`, `ps-`, `pe-`, `text-start`, so Arabic mirrors.
- Spell out whole class names. `bg-${name}` is invisible to Tailwind.

## Design review: modern, not generic

**In plain words:** before a screen is called finished, it is checked against this list, so it looks made for Al Leith Racing and feels like a modern native app, not a template.

- **One clear focus per screen.** The most important thing is the biggest and first. Nothing competes with it.
- **Clear type scale.** Only the text styles above. Size and weight show importance, not colour alone.
- **Real photos and brand,** never stock icons or empty grey boxes. The logo keeps its own colours.
- **Native parts first:** system tabs, headers, sheets, search bar, menus and haptics. Custom only when the system has nothing.
- **Every state is designed:** loading, empty, error, offline and the normal screen. No blank screens, no spinners without words.
- **Motion with a job:** it shows where something came from or went. Short, smooth, and still when Reduce Motion is on.
- **Touch:** targets at least 44×44, main actions within thumb reach, feedback on every press.
- **Both themes and both languages designed,** not just inverted or translated.
- **Generic signs to avoid:** default cards with a grey border and shadow, every gap the same size, centred text everywhere, rainbow accents, emoji as icons, a copy of the website's buttons and inputs (the app has its own design), or anything that looks like a starter template.

## Known limit

Light/dark variables are applied on the root view. A native screen drawn outside it (some modals) does not get them; wrap it in a `View` with the same variables if one is added.

## To add or change a value

1. Edit `tokens.json` (add a colour to **both** `light` and `dark`).
2. Update the tables above.
3. Run `npm run check`.
