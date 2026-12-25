# Wins screen

**In plain words:** the Wins tab (the address is still `/achievements`, like the website's page) shows the stable's results for any visitor: the latest UAE win at the top, the results at a glance, then every win with full race records, by season, with filters. Every win opens its race report. The design (layout 1, count option A) was approved by the owner on 2026-11-06 ([preview](https://claude.ai/artifact/AWb1h6BjmGAsKy4zhVyt38)).

## What the person sees

1. **Title** "Wins" and "30 since July 2025 · 22 with full race records". (Sign in is in the bottom menu since 2026-12-15.) Both numbers are explained below.
2. **Feature card:** the stable's latest win in the UAE, labelled "Latest win in the UAE" (today Al Laith's UAE Breeders' Cup at Abu Dhabi). It changes by itself when a newer UAE win is added (owner's choice, 14 December 2026; before, it was Miss Yechance's Group 1, the Prix de l'Abbaye de Longchamp). The label is gold only for a Group 1 win. A win with no photo yet shows the swirl here and the logo in the season list ([design-system.md](./design-system.md#a-card-with-no-picture)).
3. **Results at a glance** (as on the website): 16 wins in the UAE from 82 runs plus 19 more placings, and AED 2,280,470 in UAE prize money, from the Emirates Racing Authority to 12 December 2026; 14 in France and the UK (8 and 6) plus 28 more placings, the owner's figures (October 2026, plus the UK wins since).

## Where the UAE figures come from

Checked on 14 December 2026. The owner's October 2026 figures (11 wins, 53 runs, 11 placings, AED 1,554,510) are the same as the stable's whole 2025/26 season on Emirates Racing: its career there is 16 wins from 82 runs, and the 2026/27 season so far is 5 wins from 29 runs, 8 placings (three 2nd, two 3rd, three 4th) and AED 725,960. Adding the two gives the figures above. Update them from the Al Leith Racing owner page on Emirates Racing after each UAE race.

Each UAE win's race report also shows the prize **to the winner** (the 1st share of the race's prize, from the official result), as the owner asked on 14 December 2026; this replaces the 30 November 2026 rule of writing no prize money. Al Laith's Al Ain win (3 January 2026) has none yet: its result page on Emirates Racing does not open. Wins in the UK, France and Morocco show no prize yet.
4. **Filters:** All, Group races, and one chip per country, each with its count. The counts are worked out from the list, so they always match.
5. **2026 season** and **2025 season** as tidy lists: a small photo, the level (gold for Group 1, navy for Group 3), the horse, the race, and where and when.
6. **A tapped win** opens its race report ([race-report.md](./race-report.md)).

## Why two numbers (30 and 22)

The owner counts 30 wins since July 2025: 23 in the October 2026 figures, plus Majd Al Leith at Meydan (20 November 2026), Mossoul at Abu Dhabi (26 November), Ezz Al Leith at Southwell (27 November), Al Leith Warrior at Jebel Ali (28 November), Al Leith Shadow at Meydan (4 December), Al Laith at Abu Dhabi (12 December, his second UAE Breeders' Cup in a row) and Ezz Al Leith at Chelmsford City (17 December). In the app 22 wins have full facts, and only those have a card and a report; the website lists 23, because the Chelmsford win still has to be added here (Account, Admin, Content, Wins). Showing two numbers is the owner's decision (option A, 2026-11-06). When the owner gives the facts of the others, they are added to the list and the second number grows.

## Layout

Phones only ([decision 0082](./decisions/0082-phones-only.md)). One column; the prize money has its own row.

## Where things are

| What | Where |
|---|---|
| The tab | `src/app/(tabs)/achievements.tsx`, `src/features/wins/wins-screen.tsx` |
| Feature card | `wins-feature.tsx` |
| Results at a glance | `results-glance.tsx`, figures from the stable numbers of the public content |
| Filters | `win-filters.tsx`, logic in `src/lib/data/wins-filter.ts` (tested) |
| Season lists | `season-list.tsx`, grouping in `wins-filter.ts` (`groupBySeason`) |
| The race report (phones) | `win-report.tsx`, `facts-grid.tsx`, `report-facts.ts` (all in `src/features/wins/`) |
| Shared with Home | `src/components/wins/open-win.ts`, and the wins themselves from `src/features/public-content/` |
| Words | `winsPage.*`, `report.*` in `src/messages`; each win's words are in the public content, in both languages. The facts of a race are written by `src/features/public-content/win-words.ts` (the surface with its going, "16 runners", "AED 39,600 to the winner", the odds and the time) |

## Flow

```mermaid
flowchart LR
  tab["Wins tab"] --> feature["Feature card"] --> report["Race report"]
  tab --> chip["A filter chip"] --> list["Only those wins"]
  tab --> row["A win"] --> report
  home["Home: See all"] --> tab
  report --> trainer["Trainer's name"] --> sheet["Trainer sheet"]
```

## To change it

| To... | Do this |
|---|---|
| Change the figures in Results at a glance | The system admin, in the app (Account, Admin, Content, Stable numbers) |
| Add or change a win | The system admin, in the app (Account, Admin, Content, Wins). Facts come from the official race card and result |
| Change the featured win | It is the newest win in the UAE (`latestUaeWins` in `select-public.ts`) |

## Checked on 2026-11-06

iPhone 18 Pro (filters, seasons, report), Pixel 8 emulator. Maestro: `.maestro/wins.yaml`. Not checked yet: Arabic on screen and larger text.
