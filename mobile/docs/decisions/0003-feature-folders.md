# 0003 — Group code by feature, layers only use layers below

**State:** Accepted   **Date:** 2026-11-05

**In plain words:** everything about one feature (for example sign-in) lives in one folder, so it is found in one step. And the code is arranged in floors where a floor may only use the floors below it, which keeps it from turning into a tangle.

## What we decided
Feature code lives in `src/features/<name>/`. Shared pieces live in `src/components/` and `src/hooks/`. Facts, sign-in, storage and data access live in `src/lib/`. Imports go downward only: `app → features → components/hooks → lib`. ESLint enforces it.

## Pros
- Find, change or remove a feature in one place.
- No tangle: a lower floor can never depend on a higher one.
- Makes the "swap the backend company" promise real: only `src/lib` knows it.
- Easy for new developers and AI helpers to navigate.

## Cons and risks
- Needs discipline about when code moves to the shared folders (a second feature needs it).
- A few more folders than a flat layout.
- "Features must not use each other's files" is only a habit for now, not checked by the robot.

## Other options we turned down
- **Everything grouped by type** (all components together, all hooks together): simple at first, but one feature ends up spread over five folders.
- **A single flat folder:** fast at the start, unreadable after twenty files.

## Reconsider when
A feature grows past about 8 files (add subfolders), or two features share most of their code (pull it out into a shared module).
