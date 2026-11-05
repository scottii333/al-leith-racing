# Home screen

**In plain words:** the first tab of the app. A header stays at the top (Back, the name, a bell and a profile button), and under it big rounded photo cards scroll: the **latest news**, a short **About**, and the **achievements**. Search is its own tab at the bottom. It is meant for visitors who have not signed in.

## What the person sees

1. **Header** (always visible): Back to the welcome screen, "Al Leith Racing", a bell and a profile button (opens the sign-in sheet). The bell looks only for now.
2. **Latest news:** the three newest race reports in a row that **swipes sideways**. Each card is a big photo with two white labels at the top (the kind of story and the date) and the headline at the bottom ("Spareo wins at Toulouse"). Each swipe stops with a card at the page margin, and a sliver of the next card shows so people know there is more. On a tablet two or three cards fit. A race report is written for each win, as on the website. There is no bookmark and no "View all" yet, because there is no saved-stories feature and no news list screen.
3. **About Al Leith Racing:** the website's trophy-presentation photo with its headline, one sentence, and the stable in four numbers (103+ horses, 14 stables, 4 countries, 23 wins).
4. **Achievements:** the three biggest wins (Group 1 first, then Group 3, newest first) that are **not** already in the news above, so no win shows twice. "See all" opens the Achievements tab.

## Where things are

| What | Where |
|---|---|
| The page | `src/app/(tabs)/home.tsx` and `src/features/home/home-feed.tsx` |
| The header | `src/features/home/home-header.tsx` |
| The sections | `news-section.tsx`, `about-section.tsx`, `achievements-section.tsx`, `stats-block.tsx` in `src/features/home/` |
| The news card and its width | `src/features/home/news-card.tsx`, `news-card-width.ts` |
| The big photo card (About and Achievements) | `src/features/home/story-card.tsx` |
| The wins and the numbers | `src/lib/data/wins.ts`, `src/lib/data/stable-stats.ts` |
| The photos | `src/assets/wins/`, `src/assets/about/` (copies from the website, made smaller) |
| The words | `src/messages` under `home.*`, `wins.*` (copied from the website's texts) |

## Where the facts come from

Everything is copied from the website: the wins with their dates and photos, the words, the numbers (the owner's figures, October 2026). Nothing is invented. Today the app holds only six of the website's wins, so the "latest" are the latest of those six. Later our own server gives the full list and the screens do not change, because they ask `src/lib/data` for it.

## Flow

```mermaid
flowchart LR
  home["Home"] --> back["Back arrow"] --> welcome["Welcome screen"]
  home --> profile["Profile button"] --> sheet["Sign-in sheet"]
  home --> seeall["Achievements: See all"] --> tab["Achievements tab"]
  home -.->|"planned"| bell["Bell: notifications"]
```

## To change it

| To... | Do this |
|---|---|
| Make the news cards wider or narrower | Edit `PHONE_SHARE` or `TABLET_SHARE` in `news-card-width.ts` |
| Show more or fewer cards | Edit `NEWS_COUNT` in `news-section.tsx` or `HOW_MANY` in `achievements-section.tsx` |
| Add a win | Add it to `src/lib/data/wins.ts`, its photo to `src/assets/wins/`, and its words to `wins.<key>` in both language files |
| Change the numbers | Edit `src/lib/data/stable-stats.ts` |

## Checked on 2026-11-05

- iPhone 18 Pro simulator, light mode: header, three sections, scrolling.
- **Not checked yet:** the full device set, dark mode, Arabic on screen, larger text. The news card is checked in Maestro by its headline and labels. Cards have no tap action yet.
