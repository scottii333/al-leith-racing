# Sign-in screen

**In plain words:** the screen where a user will type their email and password to sign in. **Right now it is the look and feel only.** It does not check what was typed and it does not sign anyone in.

**Where to find it:** the address is `/sign-in`. On the Home screen there is a "Sign in" button in the top corner. It opens this screen as a **sheet that slides up from the bottom**, over Home. The person can tap Close or swipe down to put it away.

## What the user sees and can do

1. The stable's **logo**, a **"Welcome back"** heading and a short line under it, so the sheet never looks empty.
2. An **Email** box and a **Password** box with rounded ends, each with its label above it.
3. A **Show / Hide** word at the end of the password box, to reveal what was typed.
4. A **"Forgot password?"** line (looks only, no action yet).
5. A wide, rounded **Sign in** button (no action yet).
6. A **Close** button in the top corner.

**Keyboard behavior:**

- The email box brings up the email keyboard (with `@`), with no automatic capital letters and no autocorrect.
- The "next" key moves from email to password. The "done" key on the password box closes the keyboard.
- The phone can offer to fill in a saved email or password.
- The form scrolls and lifts above the keyboard, so the button is never hidden.
- Tapping outside a box while the keyboard is up closes it, and a tap on a button still works the first time.

## Flow (what a tap does)

```mermaid
flowchart LR
  home["Home: tap Sign in"] --> sheet["Sign-in sheet slides up"]
  sheet --> form["Form: Email, Password, Sign in"]
  form -->|"tap Show"| reveal["Password becomes visible, label becomes Hide"]
  form -->|"tap Sign in"| nothing["Nothing yet (planned)"]
  sheet -->|"Close or swipe down"| home
```

The planned full flow (check, send, store the token, open the signed-in area) is in [data-flow.md](./data-flow.md), diagram 3. Update both diagrams when this screen changes.

## Why it works this way

- The Show/Hide word lets people check what they typed on a small keyboard, which prevents sign-in mistakes.
- The email box brings up the email keyboard and turns off auto-capital letters and auto-correct, because those would change an email address.
- The form scrolls and lifts above the keyboard so the button is never hidden, even on the smallest phone.

## Parts and where they live

| Part | File | Job |
|---|---|---|
| The screen | `src/app/sign-in.tsx` | Shows the form and closes the sheet. Nothing else. The sheet look (slides up, two heights) is set in `src/app/_layout.tsx`. |
| The form | `src/features/sign-in/sign-in-form.tsx` | The heading, the two boxes, the buttons and the keyboard behavior |
| The two boxes and the button | `src/components/ui/text-field.tsx`, `button.tsx` | See [shared-pieces.md](./shared-pieces.md) |
| Every word | `src/messages/en.json`, `ar.json` | See [translations.md](./translations.md) |
| Colours, gaps, text sizes | `src/constants/tokens.json` | See [design-system.md](./design-system.md) |

## Looks right for everyone

- Light and dark modes both have their own designed colors, including the title bar.
- Screen readers read each box's label and describe the Show / Hide control as "Show password" / "Hide password".
- Every box and button is at least 48 points tall (the minimum for a thumb is 44).
- On a tablet the form stops growing at 480 points wide instead of stretching across the screen.

## What was checked, and what was not

- **Checked (2026-11-05, after the move to NativeWind):** typecheck, lint and format pass, and the screen was opened in the iPhone simulator in light and dark mode with the right colours.
- **Not checked yet:** typing and tapping through it, Arabic on screen, Android, and the automatic test (`.maestro/sign-in.yaml` is written, but Maestro is not installed on this computer).

## Not built yet (on purpose)

Checking the email and password, error messages, signing in, "Forgot password", "Create account", and sign in with Apple or Google.
