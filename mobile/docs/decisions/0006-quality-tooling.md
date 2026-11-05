# 0006 — Quality tooling: TypeScript strict, ESLint rules, Prettier

**State:** Accepted   **Date:** 2026-11-05

**In plain words:** robots read the code and refuse it if it breaks our rules (mistakes in types, tangled functions, wrong layers, hard-coded colours). This turns written rules into checks nobody can forget.

## What we decided
- **TypeScript** in strict mode with `noUncheckedIndexedAccess`; no `any`; no `@ts-ignore`.
- **ESLint** with Expo's rules plus ours: function and file length, complexity, no hex colours or one-off class values, no left/right classes, layer boundaries, backend libraries only in `src/lib`.
- **Prettier** with the Tailwind plugin: one formatting style and class order.
- All run together with `npm run check`.

## Pros
- Mistakes are caught before the app runs; fewer bugs reach people.
- Rules cannot be forgotten, because the build fails.
- Same style everywhere, so code reads the same no matter who wrote it.
- Proved to work: a test file that broke six rules was rejected with six clear messages.

## Cons and risks
- Strict rules slow the first draft slightly and can frustrate new developers.
- Some rules (such as 2-sentence comments) cannot be checked by a robot; they depend on review.
- Rules need upkeep as the app grows. Limits may need tuning.
- ESLint 10 is available. We stay on 9 until we confirm Expo's rules work with 10.

## Other options we turned down
- **Plain JavaScript:** fewer rules but many more hidden mistakes.
- **TypeScript non-strict:** easier, but loses the main protection.
- **Biome (all-in-one tool):** fast, but Expo's own rules and plugins target ESLint.

## Reconsider when
Expo moves to a new default setup, or a rule causes more harm than good (change it on purpose and write why).
