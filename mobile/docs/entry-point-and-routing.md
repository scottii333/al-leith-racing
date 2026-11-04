# Entry point and routing

**What it is:** the first thing that loads when the app opens, and the rule that decides which file is which screen.

## The one rule: a file is a screen

Inside `src/app/`, **every file is a screen, and the file's name is its address.** This is the same idea as the website.

| File | Address | What it is today |
|---|---|---|
| `src/app/index.tsx` | `/` | The only screen: one centered line of text ("Edit src/app/index.tsx to edit this screen.") |
| `src/app/_layout.tsx` | — | Not a screen. The frame around all screens. |

A new screen is a new file. For example, a file called `horses.tsx` becomes the address `/horses`. A file in square brackets, like `horse/[id].tsx`, is one screen that serves many horses (the part in brackets is the horse's id).

Only screens may live in `src/app/`. Everything else (pieces, facts, colors) lives in other folders, so the screen files stay short.

## The outer frame — `src/app/_layout.tsx`

It runs once and wraps every screen. Today it does one thing: it sets up a **stack**, meaning screens open on top of each other and the user can go back (the normal phone navigation, with the back arrow or swipe).

A bottom tab bar, a theme and light/dark handling are not built yet. They will be added here when the real screens exist.

## Connected to

- Settings that name the app and turn on the router: [config-files.md](./config-files.md)
