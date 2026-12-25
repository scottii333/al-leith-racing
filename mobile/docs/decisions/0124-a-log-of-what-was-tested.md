# 0124 — One log says what was tested, and a script says what to test again

**State:** Accepted (asked for by the owner)   **Date:** 2026-12-24

**In plain words:** results were spread over notes, so finished tests were repeated. Now one file holds the last result of every test, and a script says which ones a new change touched.

## What we decided

- `.maestro/test-log.json` holds every screen test and every check by hand: the last pass on each phone, and the files whose change means "test again".
- `scripts/what-to-test.mjs` lists what is good, what to test again and what was never tested. It writes [test-status.md](../test-status.md).
- Shared parts (menu, sign-in, colours, packages) do not undo every result. They ask for one full round before a release.

## Pros (what we gain)

- Only what changed is tested again. No cost.

## Cons and risks (what it costs)

- The list of files is kept by hand, so a wrong one means a missed test. A logic test checks that every app file has a place.
- A file moved in `backend/` shows up only at the next Mobile check.
- A small change in a listed file also asks for a test.

## Other options we turned down, and why

- **Test everything every time:** about an hour for each round.
- **A paid test service:** it cannot do the checks by hand.
- **Dates in each test file:** nobody sees what is old.

## Reconsider when

The screen tests run by themselves on every change.
