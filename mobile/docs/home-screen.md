# Home screen

**In plain words:** the first tab of the app, for any visitor (no sign-in needed). It opens on the latest race result as a big photo card, then the latest wins, the stable in numbers, the team and a short story of the stable. Every win opens its race report. The design was approved by the owner on 2026-11-06 ([preview](https://claude.ai/artifact/BtKayhasnyp4nwrpm9oUW4)).

## What the person sees, top to bottom

1. **Header:** today's date in small capitals, "Al Leith Racing" in the display font (Fraunces), a round **bell** (Notifications: the stable's newest wins, see `posts-notifications-settings.md`) and a round **Search** button beside it (Liquid Glass on new iPhones; [search-screen.md](./search-screen.md)). Sign in is in the bottom menu since 2026-12-15. The header scrolls with the page; a strip behind the clock keeps the page from running under it.
2. **Latest result:** the three newest wins **in the UAE** as big photo cards that **swipe sideways**, with lines that follow your finger and show which one is open ([decision 0031](./decisions/0031-page-dots.md)). Each card has a glass label ("Latest result · Group 3", gold for a Group 1), a **Share** button, the headline ("Al Laith wins at Abu Dhabi"), the race and date, and **Read the report**. Tapping anywhere on the card also opens the report.
3. **Latest wins:** the next five wins in the UAE as cards with the facts **written under the photo** (horse, race, racecourse and date). A sideways row on phones, three columns on tablets. **See all** opens the Wins tab.
4. **The stable in numbers:** a navy tile with the owner's 29 wins since July 2025, and smaller tiles for 103+ horses and 14 stables (and 4 countries on tablets).
5. **The team:** portrait cards with name and role. Any card, and **All 14**, opens the Team tab. No stories and no separate profile page (owner's choice).
6. **Our story:** one photo, one sentence and the four countries, each with its flag. It is not a button, because there is no About page yet.

## Phones and tablets

| Screen | Layout |
|---|---|
| Phone | One column as above. The menu floats at the bottom and gets smaller while scrolling down (Liquid Glass on newer iPhones, a solid capsule on Android; [navigation.md](./navigation.md)). |
| Tablet upright (744 and wider) | Wins in three columns, numbers in one row of four, six team cards in a row, Our story with photo and words side by side. The menu is the same capsule at the bottom, at most 480 wide. |
| Tablet sideways (1024 and wider) | The latest result on the left, the next wins as a list on the right. |

## Where things are

| What | Where |
|---|---|
| The page | `src/app/(tabs)/home.tsx`, `src/features/home/home-feed.tsx` |
| Header | `home-header.tsx` |
| Latest result (big cards and dots) | `latest-results.tsx`, `latest-result-card.tsx` |
| Latest wins | `latest-wins.tsx`, `win-card.tsx` (photo card); the list line for sideways tablets is `src/components/wins/win-row.tsx` |
| Numbers | `stable-numbers.tsx` (figures from `src/lib/data/stable-stats.ts`) |
| Team | `team-row.tsx`, `team-card.tsx` (initials when a portrait is missing) |
| Our story | `our-story.tsx` |
| Opening a report | `src/components/wins/open-win.ts` |
| Country flags | `src/components/ui/country-flag.tsx` |
| Glass label on photos | `src/components/ui/glass-chip.tsx` |
| Share | `src/hooks/use-share-win.ts` (the phone's own share menu) |
| Phone, tablet or wide | `src/hooks/use-screen-size.ts` |
| The wins and the team | `src/lib/data/wins-list.ts` (the shape), `wins-2025.ts` and `wins-2026.ts` (the wins by year), `wins.ts`, `team.ts` |
| Photos | `src/assets/wins/`, `src/assets/team/`, `src/assets/about/` (copies from the website, made smaller) |
| Words | `src/messages` under `home.*`, `wins.*`, `team.*`, `countries.*` |

## Where the facts come from

Home shows only wins in the UAE, as the website's Featured Wins does (owner's choice, 14 December 2026); wins abroad are on the Wins tab. Everything is copied from the website: the 22 wins confirmed in public race records with their dates, trainers, photos and facts (`client/src/lib/achievements.ts`), the team (`client/src/lib/team.ts`) and the owner's numbers. Nothing is invented. Later our own server gives these lists, and the screens do not change because they ask `src/lib/data`.

## Flow

```mermaid
flowchart LR
  home["Home"] --> search["Search button"] --> searchpage["Search"]
  home --> bell["Bell"] --> notices["Notifications (newest wins)"] --> report["Race report"]
  home --> result["Latest result card / Read the report"] --> report["Race report"]
  home --> card["A win card"] --> report
  home --> share["Share"] --> menu["Phone's share menu"]
  home --> seeall["See all"] --> wins["Wins tab"]
  home --> team["A team card / All 14"] --> teamtab["Team tab"]
  report --> back["Back"] --> home
  report --> trainer["Trainer's name"] --> sheet2["Trainer sheet"]
```

## To change it

| To... | Do this |
|---|---|
| Show more or fewer results in the big card | `RESULT_COUNT` in `latest-results.tsx` |
| Show more or fewer latest wins | `ROW_COUNT` in `latest-wins.tsx` |
| Add a win | Add it to the file for its year (`src/lib/data/wins-2026.ts`; a new year gets its own file, joined in `wins-list.ts`), its photo to `src/assets/wins/`, and its words to `wins.<key>` in both language files |
| Add a team member | Add them to `src/lib/data/team.ts`, the portrait to `src/assets/team/`, and `team.members.<key>` in both language files |
| Change the numbers | `src/lib/data/stable-stats.ts` |

## Checked on 2026-11-06

- iPhone 18 Pro simulator: every section, swiping the big card, the race report, Back. Maestro: `tabs.yaml`, `sign-in.yaml`, `search.yaml` and the new `race-report.yaml` pass.
- Pixel 8 emulator: Home and the race report.
- iPad mini simulator, upright and sideways.
- **Not checked yet:** Arabic on screen, larger text, dark mode on every section, the smallest phone (320 wide). They belong to the full device check before release.
