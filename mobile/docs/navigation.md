# Navigation: the bottom tab bar

**In plain words:** the bottom bar is how people move between the main places of the app: Home, Team and Wins, plus Search. Tap an icon to switch. The bars show icons only; screen readers still say each tab's name (2026-11-14, [decision 0040](./decisions/0040-icon-menus-and-trainer-plus.md)). On new iPhones it looks like a floating piece of glass. Why we built it this way, with pros and cons: [decisions/0014-bottom-navigation.md](./decisions/0014-bottom-navigation.md).

## The tabs

| Tab | Address | File | State |
|---|---|---|---|
| Home | `/home` | `src/app/(tabs)/home.tsx` | Latest result, latest wins, numbers, team, our story. See [home-screen.md](./home-screen.md). |
| Team | `/team` | `src/app/(tabs)/team.tsx` | The trainers by country; a trainer opens a sheet. See [team-screen.md](./team-screen.md). |
| Wins | `/achievements` | `src/app/(tabs)/achievements.tsx` | The owner's figures, filters, every win by season. Renamed from "Achievements" on 2026-11-06 (approved design); the address stays `/achievements`, as on the website. See [wins-screen.md](./wins-screen.md). |
| Search | `/search` | `src/app/(tabs)/search/index.tsx` | The system's search bar, with matching wins and trainers as photo cards. See [search-screen.md](./search-screen.md). |

Horses, Calendar and News are not tabs. They will be pages opened from Home (for example from cards or sections), like on the website. The bar itself is `src/app/(tabs)/_layout.tsx`. The temporary pages use one shared piece, `src/components/ui/screen-placeholder.tsx`. Each real screen replaces its temporary page when it is designed.

## The top of Home

The header (`src/features/home/home-header.tsx`) has, from the start side: a **Back** arrow (returns to the [welcome screen](./welcome-screen.md)), the name, a **bell** and a **profile** button. The profile button opens [Sign in](./sign-in.md), which slides up from the bottom and covers the whole screen; later, when people can sign in, it becomes their picture. The bell looks only for now.

The round buttons are glass on iPhone with iOS 26 or newer, and plain outlined circles elsewhere (`src/components/ui/glass-pill.tsx`). In Arabic the header mirrors.

## How it behaves

- **iPhone (iOS 26 or newer):** the system draws a floating Liquid Glass bar. It stays full size while scrolling. (The system's folding option shrinks the bar to a single icon, which we do not want. A gentle shrink that keeps every icon is only possible with a bar we draw ourselves, and then the glass would no longer be the real one. The owner chose the real glass on 2026-11-05.)
- **Older iPhones and Android:** a normal bar. Android uses the Material style, icons only (`labelVisibilityMode="unlabeled"`), so each icon sits in the middle of the bar.
- **Android colours (owner's request, 2026-11-06):** Android's default light-blue pill is replaced with the brand's colours. The bar is the page colour (cream, or dark navy in dark mode), the chosen tab is navy (cream in dark mode) on a soft tinted pill, and the other tabs are a soft grey. Set in `src/hooks/use-tab-bar-colors.ts`; iPhone keeps Liquid Glass. Checked on the Pixel 8 emulator in light and dark.
- **Search tab:** on iPhone with iOS 26 or newer the system draws it as its own round glass button beside the bar (`role="search"` in `src/app/(tabs)/_layout.tsx`). Tapping it turns the bar into a Home button, a search box and a close button, with the keyboard. People type, and the wins and trainers that match appear as photo cards, with All / Wins / Team chips; if none match, it says "No Search Results" ([search-screen.md](./search-screen.md)). On Android it is a normal fourth tab with a search bar in its header. The search bar is the system's (`Stack.SearchBar`); the tab has its own stack in `src/app/(tabs)/search/_layout.tsx`.
- **Icons:** each phone uses its own icon family, as the owner approved. iPhone uses Apple's SF Symbols and Android uses Google's Material icons. One exception: Google has no horse, so Android's Horses tab (members' area) uses our own horse head picture (`src/assets/icons/horse-tab*.png`), tinted by the bar like the others.
- **Icon colours, both phones (owner approved 2026-11-14):** icons that are not chosen are grey (the `tab-idle` token), the chosen one is navy (`primary`; beige in dark mode). Before this, iPhone drew unchosen icons near-black. Set with `iconColor` in `src/hooks/use-tab-bar-colors.ts`, used by both menus.
- **Light and dark:** both are designed. The selected tab uses the brand colour.
- **English and Arabic:** the names screen readers say come from `src/messages` (`tabs.home`, …). In Arabic the bar mirrors.
- **Members' area:** after sign-in, owners and the admin get their own bar with five tabs: Updates, Races, **Trainers**, Horses and Account (Trainers added 2026-11-14, [decision 0045](./decisions/0045-owner-trainers-tab.md); icons `person.2` on iPhone, `groups` on Android). A trainer's bar has five too: Updates, Races, **+**, Horses, Account. The + opens New update and never stays chosen. Which items a role gets is decided by `memberTabs` (`src/features/members/member-tabs.ts`, with tests); the menu hides the others. See [members-area.md](./members-area.md).
- **How the + works (and what the phone's bar allows):** the + is a real tab of the system bar, marked `disabled`, so the phone does not switch to it; the tap is reported to the app, which opens New update. The system bar cannot give one item its own colour or size, so the + is grey like the other unchosen icons, using the filled icons `plus.circle.fill` (iPhone) and `add_box` (Android), not the canvas's navy button. It stays in the middle of the row on every phone (not iOS 27's "prominent" style, which moves it to the end). Details in [decision 0040](./decisions/0040-icon-menus-and-trainer-plus.md).
- **Pages that are not main places** (later About, Contact) open on top of the tabs and hide the bar. The back button returns to the tab. A page the app opens straight onto (a link, or Language after a language reload) gets the tab's first page under it (`withAnchor` and `unstable_settings`), so Back stays in the tab and never jumps to another tab. Sign in slides up from the bottom and covers the whole screen, with a Close button.

## Flow

```mermaid
flowchart LR
  open["App opens"] --> welcome["Welcome screen<br/>(photos, no bar)"]
  welcome -->|"Explore Al Leith Racing"| home["Home tab"]
  home -->|"Back arrow"| welcome
  home --> bar{"Tap a tab"}
  bar --> team["Team"]
  bar --> achievements["Wins"]
  bar --> search["Search"]
  home -->|"Sign in pill"| signin["Sign in<br/>(full screen, slides up)"]
  signin -->|"Sign in (development build only)"| members["Members' area: Updates, Races, Horses, Account (+ for trainers)"]
  members -->|"+ (trainers, built)"| newpost["New update"]
  signin -->|"Back"| home
```

## To change it

| To... | Do this |
|---|---|
| Rename a tab | Edit its name in `src/messages/en.json` and `ar.json` (`tabs.…`); screen readers say it, it is not shown |
| Change an icon | Edit the `sf` (iPhone) and `md` (Android) names in `src/app/(tabs)/_layout.tsx` |
| Add a tab | Add a screen file in `src/app/(tabs)/`, a trigger in `_layout.tsx`, its words in both language files, a Maestro step, and update this page. Android allows between 3 and 5 tabs. |
| Give a tab detail screens | Make a folder for that tab with its own `_layout.tsx` holding a stack, so the bar stays visible |

## What was checked (2026-11-05)

- iPhone 18 Pro simulator: the real Liquid Glass bar with the moving highlight, three tabs, Back and Sign in on Home. The Maestro flow `.maestro/tabs.yaml` passes (welcome, Explore, tabs, Sign in, back, Back to welcome).
- **Not checked yet on the three-tab version:** Android, iPad, the web build, Arabic on screen, dark mode and larger text size.
