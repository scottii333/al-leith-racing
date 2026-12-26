# Race report

**In plain words:** the page for one win. It opens from Home (the big card, "Read the report", or any win card) and from the Wins tab. It shows the big photo, the headline, every fact we hold about the race, and a short note with what the facts cannot say. Any visitor can open it.

## What the person sees

1. **Photo** across the top, with the level ("Group 1" in gold, "Group 3" in glass), the headline in the display font and the race name. Spareo's report uses the presentation photo, as the website's news does. A win with no photo yet shows the Al Leith swirl.
2. **Back** and **Share** float over the photo as Liquid Glass (solid buttons on Android and older iPhones). Once the photo scrolls away, a bar fades in behind them with the horse's name and covers the clock, and the buttons turn to the page's colours ([decision 0042](./decisions/0042-buttons-over-a-scrolling-cover.md)). Back returns where the person came from; opened from a link, it goes to Home (Updates when signed in), never the Welcome screen ([where Back goes](./navigation.md#where-back-goes)).
3. **Facts** as a grid of boxes: racecourse, date, country, level, trainer, then whichever of jockey, distance, time, margin, odds, surface, field and prize the race records give. A fact we do not hold is left out, never guessed.
4. The **trainer's name** opens that trainer's sheet (short bio and horses). A trainer who is not on the Team page (Ali Mohamed, Musabbeh Al Mheiri, Jack Morland) shows as a plain name: it is written in `wins.<key>.facts.trainer`.
5. **A short note** under the boxes, with only what the boxes do not show: for example a first win, a first start, who the race was for, or how it was won. Since 2026-12-15 every fact that was only in the note is in a box (owner's choice), so the note is short. When the boxes say everything (Al Laith at Al Ain, Al Laith's 2025 UAE Breeders' Cup, Rakaan), there is no note and no gap.

## Where things are

| What | Where |
|---|---|
| The address | `src/app/win/[key].tsx` (for example `/win/yechance`) |
| The page | `src/features/wins/win-report.tsx` |
| The facts and their order | `src/features/wins/report-facts.ts` (tested) |
| The grid | `src/features/wins/facts-grid.tsx` |
| Words | `report.*`, `wins.<key>.facts` (the boxes) and `wins.<key>.detail` (the short note, left out when there is nothing to add) in `src/messages` |

## Safety

The key in the address comes from a link, so it is untrusted. `findWin` in `src/features/public-content/select-public.ts` only accepts a key that is really in the public content; anything else shows "This race could not be found."

## Flow

```mermaid
flowchart LR
  home["Home cards"] --> report["Race report"]
  winsTab["Wins tab"] --> report
  report --> back["Back"] --> prev["Previous screen, or Home"]
  report --> share["Share"] --> menu["Phone's share menu"]
  report --> trainer["Trainer's name"] --> team["Trainer sheet"]
```

## Checked on 2026-11-06

iPhone 18 Pro and Pixel 8 emulator. Maestro: `.maestro/race-report.yaml`.
