# Entry point and routing

**In plain words:** the first thing that loads when the app opens, and the rule that decides which file is which screen.

## The one rule: a file is a screen

Inside `src/app/`, **every file is a screen, and the file's name is its address.** This is the same idea as the website.

| File | Address | What it is today |
|---|---|---|
| `src/app/index.tsx` | `/` | The welcome screen: full-screen photos and one "Explore" button. See [welcome-screen.md](./welcome-screen.md). A person still signed in goes straight to the members' area instead ([decision 0044](./decisions/0044-language-switch-keeps-session.md)). |
| `src/app/(tabs)/home.tsx` | `/home` | The public Home tab. See [home-screen.md](./home-screen.md). |
| `src/app/(tabs)/team.tsx`, `achievements.tsx` | `/team`, `/achievements` | The Team and Wins tabs. See [team-screen.md](./team-screen.md) and [wins-screen.md](./wins-screen.md). |
| `src/app/(tabs)/game-tab.tsx` | `/game-tab` | The Game tab: Play and how to play. See [navigation.md](./navigation.md). |
| `src/app/game.tsx` | `/game` | The horse game itself, full screen and sideways, over the tabs. See [decision 0118](./decisions/0118-horse-game-in-the-app.md). |
| `src/app/search.tsx` | `/search` | Search, opened from Home: the system's search bar and the matching wins and trainers. See [search-screen.md](./search-screen.md). |
| `src/app/(tabs)/sign-in-tab.tsx` | (never shown) | The Sign in item in the public menu; a tap opens `/sign-in`. See [navigation.md](./navigation.md). |
| `src/app/sign-in.tsx` | `/sign-in` | The sign-in screen. See [sign-in.md](./sign-in.md). |
| `src/app/_layout.tsx` | — | Not a screen. The frame around all screens. |
| `src/app/+native-intent.tsx` | — | Not a screen. Every link that opens the app (a notification, the website) passes here first, so a members' page opens in its own tab. See [where Back goes](./navigation.md#where-back-goes). |
| `src/app/(tabs)/_layout.tsx` | — | Not a screen. The bottom tab bar. Folders in round brackets, such as `(tabs)`, group screens without adding to the address. |

A new screen is a new file. For example, `team.tsx` becomes `/team`. A file in square brackets, like `horse/[key].tsx`, is one screen that serves many horses (the part in brackets says which horse).

Only screens may live in `src/app/`. Everything else lives in other folders so screen files stay short (see [architecture.md](./architecture.md)). Typed routes are on, so a misspelled address fails when the code is checked.

## The outer frame — `src/app/_layout.tsx`

It runs once and wraps every screen. It does three things:

1. Loads `global.css`, which switches on the styling system.
2. Tells the navigation (title bar, back button) to use the brand colours (`use-navigation-theme.ts`).
3. Wraps the screens in a root view that sets the light or dark colour variables, then shows a **stack**: screens open on top of each other and the user can go back.

## Connected to

- Settings that name the app and turn on the router: [config-files.md](./config-files.md)
- Colours and light/dark: [design-system.md](./design-system.md)
