# Navigation: the bottom tab bar

**In plain words:** the bottom bar is how people move between the three main places of the app: Home, Team and Achievements. Tap a word and icon to switch. On new iPhones it looks like a floating piece of glass. Why we built it this way, with pros and cons: [decisions/0014-bottom-navigation.md](./decisions/0014-bottom-navigation.md).

## The three tabs

| Tab | Address | File | State |
|---|---|---|---|
| Home | `/home` | `src/app/(tabs)/home.tsx` | Top bar (Back and Sign in), then a temporary "Coming soon" |
| Team | `/team` | `src/app/(tabs)/team.tsx` | Temporary "Coming soon" |
| Achievements | `/achievements` | `src/app/(tabs)/achievements.tsx` | Temporary "Coming soon" |

Horses, Calendar and News are not tabs. They will be pages opened from Home (for example from cards or sections), like on the website. The bar itself is `src/app/(tabs)/_layout.tsx`. The temporary pages use one shared piece, `src/components/ui/screen-placeholder.tsx`. Each real screen replaces its temporary page when it is designed.

## The top of Home

Home has a strip at the top (`src/features/home/home-top-bar.tsx`):

- **Back** (an arrow, on the start side) returns to the [welcome screen](./welcome-screen.md).
- **Sign in** (on the end side) opens the [sign-in sheet](./sign-in.md), which slides up from the bottom over Home. Later, when people can sign in, it becomes their profile picture.

Both are glass pills on iPhone with iOS 26 or newer, and plain outlined pills elsewhere (`src/components/ui/glass-pill.tsx`). In Arabic the two swap sides and the arrow points the other way.

## How it behaves

- **iPhone (iOS 26 or newer):** the system draws a floating Liquid Glass bar. It stays full size while scrolling. (The system's folding option shrinks the bar to a single icon, which we do not want. A gentle shrink that keeps every icon is only possible with a bar we draw ourselves, and then the glass would no longer be the real one. The owner chose the real glass on 2026-11-05.)
- **Older iPhones and Android:** a normal bar. Android uses the Material style, with a word under every icon.
- **Icons:** each phone uses its own icon family, as the owner approved. iPhone uses Apple's SF Symbols and Android uses Google's Material icons.
- **Light and dark:** both are designed. The selected tab uses the brand colour.
- **English and Arabic:** the words come from `src/messages` (`tabs.home`, …). In Arabic the bar mirrors.
- **Pages that are not main places** (later About, Contact) open on top of the tabs and hide the bar. The back button returns to the tab. Sign in is a sheet instead of a page.

## Flow

```mermaid
flowchart LR
  open["App opens"] --> welcome["Welcome screen<br/>(photos, no bar)"]
  welcome -->|"Explore Al Leith Racing"| home["Home tab"]
  home -->|"Back arrow"| welcome
  home --> bar{"Tap a tab"}
  bar --> team["Team"]
  bar --> achievements["Achievements"]
  home -->|"Sign in pill"| signin["Sign-in sheet<br/>(slides up over Home)"]
  signin -->|"Back"| home
```

## To change it

| To... | Do this |
|---|---|
| Rename a tab | Edit its word in `src/messages/en.json` and `ar.json` (`tabs.…`) |
| Change an icon | Edit the `sf` (iPhone) and `md` (Android) names in `src/app/(tabs)/_layout.tsx` |
| Add a tab | Add a screen file in `src/app/(tabs)/`, a trigger in `_layout.tsx`, its words in both language files, a Maestro step, and update this page. Android allows between 3 and 5 tabs. |
| Give a tab detail screens | Make a folder for that tab with its own `_layout.tsx` holding a stack, so the bar stays visible |

## What was checked (2026-11-05)

- iPhone 18 Pro simulator: the real Liquid Glass bar with the moving highlight, three tabs, Back and Sign in on Home. The Maestro flow `.maestro/tabs.yaml` passes (welcome, Explore, tabs, Sign in, back, Back to welcome).
- **Not checked yet on the three-tab version:** Android, iPad, the web build, Arabic on screen, dark mode and larger text size.
