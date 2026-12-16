# 0039 — Owner filters: a search bar, one Filter button beside it, and one sheet

**State:** Accepted (owner approved design C, 2026-11-14). Replaces [0036](./0036-owner-filters.md) and updates [0037](./0037-owner-races.md). The Races part is updated by [0043](./0043-owner-races-all-trainers.md): all trainers by default, "Filter and sort" with Clear all.   **Date:** 2026-11-14

**In plain words:** owners and the admin narrowed Updates, Races and Horses with quick chips, a filter button inside the search bar, a separate sort button and a full-screen trainer list. That was many controls in a small space. Now each of those tabs has a search bar, **one round Filter button beside it**, and **one line saying what is on**. The button opens **one sheet** with everything in it. Design files: `Owner-iPhone-01, 02, 09, 10, 11, 12` and the Android versions on the UI canvas, plus `Decide-1B-Words` and `Decide-2-Order`.

## What we decided
- **The bar** (`src/features/trainer-filter/filter-bar.tsx`, using `src/components/ui/search-bar.tsx`): the search field, then a round Filter button beside it (not inside), with a small number when choices are on. Under it, one line: "26 updates", "5 races · Antonio Cintra", "53 horses · A–Z".
- **One sheet** (`src/features/trainer-filter/filter-sheet.tsx`), the phone's own sliding sheet as used by Add a race: **Clear all** (where allowed), the title, the sections, and a dark blue **"Show N updates / races / horses"** button that applies and closes. Nothing changes until that button. Swiping the sheet down (or Back on Android) closes it unchanged. On iPhone the top also has a Close button, so screen-reader users have a clear way out.
  - **Updates, "Filter":** **Show** (All or Unseen), then **Trainer** (tick several). Since 2026-12-16 Unseen knows what was watched from our server (`seenByMe`, [0034](./0034-seen-by.md)).
  - **Races, "Filter":** **Trainer** (pick one). One trainer must stay chosen, so there is no Clear all.
  - **Horses, "Filter and sort":** **Sort** (Name A–Z, Name Z–A, By trainer, Recently added), then **Trainer** (tick several).
- **Trainers in team order** (Karl Burke first, as on the Team tab and the Trainers row), not A to Z with letters. There are 14 trainers, so no search box is needed inside the sheet.
- **Removed:** the All, Unseen and recent-trainer chips, the separate sort button and its menu, the full-screen trainer list, and the "recent trainers" memory.
- **Races start on Karl Burke**, the first trainer in team order, instead of the trainer chosen most recently on another tab (that memory is gone).
- **The number on the button:** Updates counts each trainer ticked plus Unseen; Horses counts each trainer ticked plus a sort other than A to Z; Races always shows 1 (one trainer is chosen).
- **Unchanged:** the search and filter rules (`feed-filter.ts`, `horse-filter.ts`, with tests), how Unseen works ([0036](./0036-owner-filters.md)), and ticking every trainer, or none, means "every trainer".
- **Also approved the same day:** the owner's Horses title is "Horses" (trainers keep "Your horses"), and a trainer's small + buttons on Races and Horses became **"+ Add race"** and **"+ Add horse"** (`src/components/ui/add-pill.tsx`), opening the same forms.

## Pros (what we gain)
- One clear control instead of four; the page shows the content sooner.
- The line under the bar always says what is on, so nobody wonders why the list is short.
- The same sheet on all three tabs, so it is learned once.

## Cons and risks (what it costs)
- Choosing a trainer now takes two taps (Filter, then a name) instead of one tap on a recent chip.
- In team order, a name is found by reading, not by letter. Fine for 14 trainers; see below.

## Other options we turned down, and why
- **Keep the chips next to the button (0036):** too crowded on small phones; the owner chose design C.
- **A to Z with letters in the sheet:** the owner chose team order (Decide-2).
- **A filter button inside the search field:** easy to miss and to tap by mistake while typing.

## Reconsider when
The team grows well past 14 trainers (then add a search box or letters to the sheet), or our server stores choices so they can be remembered.
