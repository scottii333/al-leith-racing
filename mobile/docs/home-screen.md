# Home screen

**In plain words:** the first tab of the app, for any visitor (no sign-in needed). It opens on the latest race result as a big photo card, then the latest wins, the stable in numbers, the team and a short story of the stable. Every win opens its race report. The design was approved by the owner on 2026-11-06 ([preview](https://claude.ai/artifact/BtKayhasnyp4nwrpm9oUW4)).

## What the person sees, top to bottom

1. **Header:** today's date in small capitals, "Al Leith Racing" in the display font (Fraunces), a round **bell** (Notifications: the stable's newest wins, with a red number of the new ones this phone has not seen, see `posts-notifications-settings.md`) and a round **Search** button beside it (Liquid Glass on new iPhones; [search-screen.md](./search-screen.md)). Sign in is in the bottom menu since 2026-12-15. The header scrolls with the page; a strip behind the clock keeps the page from running under it.
2. **Latest result:** the three newest wins **in the UAE** as big photo cards that **swipe sideways**, with lines that follow your finger and show which one is open ([decision 0031](./decisions/0031-page-dots.md)). Each card has a glass label ("Latest result · Group 3", gold for a Group 1), a **Share** button, the headline ("Al Laith wins at Abu Dhabi"), the race and date, and **Read the report**. Tapping anywhere on the card also opens the report. A win with no photo yet shows the Al Leith swirl here and in Latest wins ([design-system.md](./design-system.md#a-card-with-no-picture)).
3. **Latest wins:** the next five wins in the UAE as cards with the facts **written under the photo** (horse, race, racecourse and date). A sideways row. **See all** opens the Wins tab.
4. **The stable in numbers:** a navy tile with the owner's 30 wins since July 2025, and smaller tiles for 103+ horses and 14 stables.
5. **The team:** portrait cards with name and role. Any card, and **All 14**, opens the Team tab. No stories and no separate profile page (owner's choice).
6. **Our story:** one photo, one sentence and the four countries, each with its flag. It is not a button, because there is no About page yet.
7. **Privacy policy, Terms and Contact us** (since 2026-12-24, Contact us since 2026-12-26): one quiet line that ends the page, for anyone, with no account needed. Each opens our website's page inside the app, in the app's language. Privacy policy and Terms are the same pages as in Settings; Contact us is the website's contact page, because Settings' own Contact us screen is for members.

## Layout

Phones only ([decision 0082](./decisions/0082-phones-only.md)). One column as above. The menu floats at the bottom and gets smaller while scrolling down (Liquid Glass on newer iPhones, a solid capsule on Android; [navigation.md](./navigation.md)).

## Where things are

| What | Where |
|---|---|
| The page | `src/app/(tabs)/home.tsx`, `src/features/home/home-feed.tsx` |
| Header | `home-header.tsx` |
| Latest result (big cards and dots) | `latest-results.tsx`, `latest-result-card.tsx` |
| Latest wins | `latest-wins.tsx`, `win-card.tsx` (photo card) |
| Numbers | `stable-numbers.tsx` (the stable numbers of the public content, see below) |
| Team | `team-row.tsx`, `team-card.tsx` (initials when a portrait is missing) |
| Our story | `our-story.tsx` |
| Privacy policy, Terms and Contact us | `policy-links.tsx`; what a tap does is `src/hooks/use-website-page.ts` ([shared-pieces.md](./shared-pieces.md#website-pages--srchooksuse-website-pagets)) |
| Opening a report | `src/components/wins/open-win.ts` |
| Country flags | `src/components/ui/country-flag.tsx` |
| Glass label on photos | `src/components/ui/glass-chip.tsx` |
| Share | `src/features/public-content/use-share-win.ts` (the phone's own share menu) |
| The wins, the team and the numbers | `src/features/public-content/` (`use-public-content.ts` gives them in the app's language, `public-views.ts` builds them, `select-public.ts` picks the latest, one win or one trainer, `win-words.ts` writes the race facts) from the public content in `src/lib/content/` |
| Photos | `src/assets/wins/`, `src/assets/team/`, `src/assets/about/` (copies from the website, made smaller) |
| Words | `src/messages` under `home.*`, `report.*`, `team.*`, `countries.*`. The words of each win and trainer come from the public content, in both languages |

## Where the facts come from

Home shows only wins in the UAE, as the website's Featured Wins does (owner's choice, 14 December 2026); wins abroad are on the Wins tab. The wins, the team and the numbers come from our server's public content (`GET /content`, [data-flow.md](./data-flow.md#9-reading-the-public-wins-team-and-horses-reading-and-the-public-screens-built-2026-12-20)), which the system admin edits. Until the first answer arrives, or with no internet, Home shows the copy that ships in the app (the 22 wins confirmed in public race records, the team and the owner's numbers, copied from the website), so it never starts empty and never jumps when the answer comes. Nothing is invented. The team row follows the server's order: by country, then by place in the country.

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
  home --> policy["Privacy policy / Terms / Contact us"] --> website["Our website's page, inside the app"]
  report --> back["Back"] --> home
  report --> trainer["Trainer's name"] --> sheet2["Trainer sheet"]
```

## Why the policy links are at the end of Home

Apple (guideline 5.1.1) and Google ask for the privacy policy inside the app. Until 2026-12-24 only signed-in members had it, in Settings. Three places were weighed:

| Place | For | Against |
|---|---|---|
| **The end of Home (chosen)** | Every visitor lands on Home, and needs no account to scroll it. The line closes the story of the stable, in the same link style as "See all" | A scroll to the end of the page |
| Sign in | One tap from every public page | Only people with an account have a reason to open it, and every line added to the card leaves less room above the keyboard |
| The public menu or the top of Home | Always in view | The menu has five items already, its most. A third button beside the bell and Search would give a legal page the weight of a main action |

## To change it

| To... | Do this |
|---|---|
| Show more or fewer results in the big card | `RESULT_COUNT` in `latest-results.tsx` |
| Show more or fewer latest wins | `ROW_COUNT` in `latest-wins.tsx` |
| Add or change a win, a trainer or the numbers | The system admin does it in the app (Account, Admin, Content). Nothing in the code changes |
| Refresh the copy that ships in the app | `npm run content:snapshot -- <API address>` before a release |

## Checked on 2026-11-06

- iPhone 18 Pro simulator: every section, swiping the big card, the race report, Back. Maestro: `tabs.yaml`, `sign-in.yaml`, `search.yaml` and the new `race-report.yaml` pass.
- Pixel 8 emulator: Home and the race report.
- An iPad mini simulator (tablets are no longer supported, decision 0082).
- **Not checked yet:** Arabic on screen, larger text, dark mode on every section, the smallest phone (320 wide). They belong to the full device check before release.
