# Race report

**In plain words:** the page for one win. It opens from Home (the big card, "Read the report", or any win card) and from the Wins tab. It shows the big photo, the headline, every fact we hold about the race, and the website's short account of it. Any visitor can open it.

## What the person sees

1. **Photo** across the top, with the level ("Group 1" in gold, "Group 3" in glass), the headline in the display font and the race name. Spareo's report uses the presentation photo, as the website's news does.
2. **Back** and **Share** float over the photo as Liquid Glass (solid buttons on Android and older iPhones). Once the photo scrolls away, a bar fades in behind them with the horse's name and covers the clock, and the buttons turn to the page's colours ([decision 0042](./decisions/0042-buttons-over-a-scrolling-cover.md)). Back returns where the person came from; opened from a link, it goes to Home (Updates when signed in), never the Welcome screen ([where Back goes](./navigation.md#where-back-goes)).
3. **Facts** as a grid of boxes: racecourse, date, country, level, trainer, then whichever of jockey, distance, time, margin, odds, surface, field and prize the race records give. A fact we do not hold is left out, never guessed.
4. The **trainer's name** opens that trainer's sheet (bio and horses).
5. **The account of the race** from the website, when there is one.

## Where things are

| What | Where |
|---|---|
| The address | `src/app/win/[key].tsx` (for example `/win/yechance`) |
| The page | `src/features/wins/win-report.tsx` |
| The facts and their order | `src/features/wins/report-facts.ts` (tested) |
| The grid | `src/features/wins/facts-grid.tsx` |
| Words | `report.*` and `wins.<key>.detail` / `wins.<key>.facts` in `src/messages` |

## Safety

The key in the address comes from a link, so it is untrusted. `getWin` in `src/lib/data/wins.ts` only accepts a key that is really in the list; anything else shows "This race could not be found."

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
