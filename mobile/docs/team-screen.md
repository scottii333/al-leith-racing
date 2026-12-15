# Team screen

**In plain words:** the Team tab shows the 14 trainers, grouped by country, for any visitor. A big card at the top shows the trainer of the stable's Group 1 winner. Tapping a trainer opens a sheet from the bottom with their bio and their horses. The design (layout 3, "grouped list and feature card") was approved by the owner on 2026-11-06 ([preview](https://claude.ai/artifact/CrAWeCTQJMAT443iBvUFiR)).

## What the person sees

1. **Title** "Team", "14 trainers in three countries". (Sign in is in the bottom menu since 2026-12-15.)
2. **Feature card:** Karl Burke, "Trainer of our Group 1 winner", with "Miss Yechance · Prix de l'Abbaye de Longchamp". This is a fact, not a ranking.
3. **United Arab Emirates (7), France (6), United Kingdom (1):** each a rounded list. A row shows the portrait (or initials when there is none yet), the name, and one horse named in the trainer's bio on the website ("Trains Vercors").
4. **A tapped trainer** opens a sheet (swipe down or Close to put it away; opened from a link, Close goes to Team): big portrait, name, role, the website's bio, and **the horses with this trainer** from the owner's lists. A Group 1 winner carries a gold **G1** mark.

No stories and no separate profile page (owner's choice). Horse names are not links yet: horse pages come later.

## Phones and tablets

| Screen | Layout |
|---|---|
| Phone | One column. The sheet is the phone's own (Liquid Glass on iPhone, Material on Android). |
| Tablet upright | The feature card, then the UAE on the left and France and the UK on the right. |
| Tablet sideways | The list on the left and the chosen trainer in a panel on the right, no sheet. |

## Where things are

| What | Where |
|---|---|
| The tab | `src/app/(tabs)/team.tsx`, `src/features/team/team-screen.tsx` |
| Feature card | `team-feature.tsx` |
| Country lists and rows | `team-section.tsx` |
| Portrait or initials | `trainer-photo.tsx` (initials from `src/lib/initials.ts`) |
| Details (sheet and side panel) | `trainer-details.tsx` |
| The sheet and its address | `trainer-sheet.tsx`, `src/app/trainer/[key].tsx` (for example `/trainer/burke`) |
| The team, countries and "Trains ..." | `src/lib/data/team.ts` |
| The horses per trainer | `src/lib/data/team-horses.ts` (`horsesOf` marks Group 1 winners) |
| Words | `team.*` in `src/messages` |

## Safety

The trainer key in the address comes from a link, so `getMember` only accepts a key that is really on the team; anything else shows "This trainer could not be found."

## Flow

```mermaid
flowchart LR
  tab["Team tab"] --> feature["Feature card"] --> sheet["Trainer sheet"]
  tab --> row["A trainer row"] --> sheet
  report["Race report: trainer's name"] --> sheet
  home["Home: team cards / All 14"] --> tab
  sheet --> close["Close or swipe down"] --> back["Back where they were"]
```

## To change it

| To... | Do this |
|---|---|
| Change the featured trainer | `FEATURED` in `team-screen.tsx`, and `team.feature` / `team.featureLine` in both language files |
| Change the horse shown under a name | `knownFor` in `src/lib/data/team.ts` (use a horse named in their bio) |
| Add a horse to a trainer | `src/lib/data/team-horses.ts` |
| Add a trainer | `src/lib/data/team.ts`, `team-horses.ts`, the portrait in `src/assets/team/`, and `team.members.<key>` in both language files |

## Checked on 2026-11-06

iPhone 18 Pro (list, sheet, Close), Pixel 8 emulator (list, sheet), iPad mini upright and sideways. Maestro: `.maestro/team.yaml`. Not checked yet: Arabic on screen and larger text.
