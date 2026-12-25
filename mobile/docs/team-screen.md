# Team screen

**In plain words:** the Team tab shows the 14 trainers, grouped by country, for any visitor. A big card at the top shows the trainer of the stable's Group 1 winner. Tapping a trainer opens a sheet from the bottom with their horses, and a one-line bio when there is something the sheet does not already say. The design (layout 3, "grouped list and feature card") was approved by the owner on 2026-11-06 ([preview](https://claude.ai/artifact/CrAWeCTQJMAT443iBvUFiR)).

## What the person sees

1. **Title** "Team", "14 trainers in three countries". (Sign in is in the bottom menu since 2026-12-15.)
2. **Feature card:** Karl Burke, "Trainer of our Group 1 winner", with "Miss Yechance · Prix de l'Abbaye de Longchamp". This is a fact, not a ranking. With no portrait yet, the card shows the Al Leith swirl behind the name.
3. **United Arab Emirates (7), France (6), United Kingdom (1):** each a rounded list. A row shows the portrait (or initials when there is none yet), the name, and one horse named in the trainer's bio on the website ("Trains Vercors").
4. **A tapped trainer** opens a sheet (swipe down or Close to put it away; opened from a link, Close goes to Team): big portrait, name, role, a short bio, and **the horses with this trainer** from the owner's lists. A Group 1 winner carries a gold **G1** mark.

### The short bios (owner's choice, 2026-12-15)

The sheet already shows the country (in the role line) and every horse (the list under "Horses with ..."), so a bio keeps only what is not shown there: a stable, a town, a co-trainer, a specialty or a win. A trainer with nothing else to add has **no bio**, and the sheet then goes straight from the role to the horses, with no empty space. Every horse dropped from a bio is in that trainer's list.

The app's bios are therefore shorter than the website's (`client/`, which keeps its longer ones). Al Laith's bio no longer names the prize money, which did not match the race's own prize.

| Trainer | Bio in the app |
|---|---|
| Karl Burke | Trains Miss Yechance: G1 Prix de l'Abbaye de Longchamp and G3 World Trophy wins in 2026. |
| Antonio Cintra | Co-trains Vercors, winner of the Emaar Velocity Handicap at Meydan in March 2026, with Julio Olascoaga. |
| Julio Olascoaga | Co-trains Vercors, winner of the Emaar Velocity Handicap at Meydan in March 2026, with Antonio Cintra. |
| Ahmad Bin Harmash | Based at Al Aasfa Racing Stables. |
| Ahmed Al Mehairbi | Trains Al Laith (AE), winner of the UAE Breeders' Cup in 2025 and 2026. |
| Damien de Watrigant | Trains from his private training centre in the Landes. |
| Thomas Fourcy | A Purebred Arabian specialist. |
| Xavier Thomas-Demeaulte | A Purebred Arabian specialist based in Mont-de-Marsan. |
| Gianluca Bietolini | Based at Maisons-Laffitte. |
| Doug Watson, Ibrahim Al Hadhrami, Tahnon Helal Alalawi, François Monfort, Jérôme Reynier | No bio |

A bio is in both language files or in neither; `src/i18n/index.test.ts` checks it, and the sheet reads it with `tIfPresent`, so a missing one shows nothing.

No stories and no separate profile page (owner's choice). Horse names are not links yet: horse pages come later.

## Layout

Phones only ([decision 0082](./decisions/0082-phones-only.md)). One column. The sheet is the phone's own (Liquid Glass on iPhone, Material on Android).

## Where things are

| What | Where |
|---|---|
| The tab | `src/app/(tabs)/team.tsx`, `src/features/team/team-screen.tsx` |
| Feature card | `team-feature.tsx` |
| Country lists and rows | `team-section.tsx` |
| Portrait or initials | `trainer-photo.tsx` (initials tile, `src/components/ui/initials-tile.tsx`, letters from `src/lib/initials.ts`) |
| Details (sheet) | `trainer-details.tsx` |
| The sheet and its address | `trainer-sheet.tsx`, `src/app/trainer/[key].tsx` (for example `/trainer/karl-burke`; the older `/trainer/burke` still opens the same sheet) |
| The team, countries, "Trains ..." and horses | The public content (`GET /content`), made ready by `src/features/public-content/` (a horse with a Group 1 win is marked from the wins) |
| Words | `team.*` in `src/messages`; each trainer's name, bio and role come from the public content, in both languages |

## Safety

The trainer key in the address comes from a link, so `findMember` only accepts a key that is really on the team; anything else shows "This trainer could not be found."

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
| Change the featured trainer | It is the trainer of the newest Group 1 win (`featuredMember` in `select-public.ts`); the words are `team.feature` / `team.featureLine` |
| Change the horse under a name, a trainer's horses, a bio or add a trainer | The system admin, in the app (Account, Admin, Content). Nothing in the code changes |

## Checked on 2026-11-06

iPhone 18 Pro (list, sheet, Close), Pixel 8 emulator (list, sheet). Maestro: `.maestro/team.yaml`. Not checked yet: Arabic on screen and larger text.
