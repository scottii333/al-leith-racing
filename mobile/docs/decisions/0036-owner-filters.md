# 0036 — Owner filters: a search bar, quick chips and a full-screen trainer list

**State:** Superseded by [0039](./0039-one-filter-sheet.md) (one Filter button and one sheet, 2026-11-14). Was accepted (owner's preview approved, 2026-11-09)   **Date:** 2026-11-12

**In plain words:** owners and the admin see every trainer's updates, so they need to narrow the list quickly. Updates now has a search bar with a filter button inside, a few quick chips, and a full-screen list of trainers to tick. The same pieces will serve Races (one trainer at a time) and Horses. Preview: https://claude.ai/artifact/LQPjd43qYSqJbwNg57neay (owner screens 1, 2 and 2b).

## What we decided
- **Search bar** (`src/components/ui/search-bar.tsx`): searches the trainer's name and the horse's name as you type. The filter button inside it shows how many choices are on.
- **Quick chips** (`src/components/ui/choice-chips.tsx`): **All** (clears every choice), **Unseen**, and the **three trainers chosen most recently**, never every trainer. Tapping a trainer chip adds or removes that trainer.
- **The trainer list** (`src/features/trainer-filter/`): opens full screen with Close and Apply, a search box, "Only unseen updates" on top, **All trainers** (ticked, a dash when only some are, or empty), then every trainer A to Z with a tick box. Nothing changes until Apply. Ticking every trainer, or none, means "every trainer". Races will use the same page with round buttons for one trainer.
- **Unseen** hides the updates this person had already pressed Play on **when Unseen was turned on**. An update watched afterwards stays until Unseen is turned on again, so a video never disappears while it plays.
- **While a filter or a search is on**, the Trainers row hides so the matching updates come first. A message says when nothing matches.
- **Horses** uses the same search bar, chips (All and recent trainers) and trainer list (without Unseen), plus a **Sort** button with a small menu of our own: Name A–Z, Name Z–A, By trainer, Recently added (`src/components/ui/choice-menu.tsx`, `src/features/horses/horse-filter.ts`).
- **Kept on the phone while the app is open:** the choices and the recent trainers (`src/lib/trainer-choice.ts`, `src/features/members/feed-filter.ts`, with tests). Our server will not need to store them.

## Pros (what we gain)
- Owners find one trainer's updates in two taps, even with many trainers.
- One set of pieces for Updates, Races and Horses, so they look and work the same.
- Unseen uses the same views as "Seen by" ([0034](./0034-seen-by.md)).

## Cons and risks (what it costs)
- Until our server stores views, Unseen only knows what was watched on this phone. **Update 2026-12-16:** our server stores views now and sends `seenByMe` on each update, so Unseen knows what was watched on any phone (the owner chose to keep Unseen this way).
- The choices reset when the app closes.

## Other options we turned down, and why
- **The phone's own picker wheel or a dropdown:** hard to search and slow with many trainers; the owner chose the full-screen list.
- **Hiding a video the moment it is watched:** it would vanish while playing.

## Reconsider when
There are so many trainers or updates that the search must run on our server.
