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

Pressing it dims it slightly, so a tap always gives feedback. Square corners, to match the website.

## TextField — `src/components/ui/text-field.tsx`

A label, a box to type in, and a message line under it.

| Option | What it does |
|---|---|
| `label` | The name above the box. It stays visible while typing (a hint inside the box would vanish). |
| `error` | A ready-to-show message. The box edge and the message turn red and a screen reader announces it. |
| `passwordToggle` | Makes it a password box (dots instead of letters) with a Show / Hide word. The four words are passed in. |
| `ref` | Lets the screen move the cursor into this box (used for "next"). |
| anything a normal text box accepts | Keyboard type, autofill hints, "next/go" key, etc. (not `style` or `className`) |

The box edge is a steady blue-grey, a darker navy when the user is typing in it, and red on error.

## Helpers — `src/hooks/`

- **use-theme.ts** — `useScheme()` says light or dark; `useTheme()` gives the colours to plain code that cannot use a class (spinner colour, hint colour). Components otherwise use classes. See [design-system.md](./design-system.md).
- **use-navigation-theme.ts** — makes the title bar and back button use the brand colors too. Without it the title stays black on the dark page. It is used once, in `src/app/_layout.tsx`.

## Adding a new piece

Put it in `src/components/ui/` only when two or more screens need it; until then keep it in that feature's folder (for example `src/features/sign-in/`). Colours, gaps and text sizes always come from `src/constants/tokens.json` through classes, never typed in. These pieces take no `className` or `style` from outside: layout belongs to the parent's wrapper. Feature-only pieces live in `src/features/<name>/`. Add a section to this doc in the same change.
