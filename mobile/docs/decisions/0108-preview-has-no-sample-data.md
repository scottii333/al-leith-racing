# 0108 — Preview has no sample data: testers start with the real public content and an empty members' area

**State:** Accepted (owner, 2026-12-21)   **Date:** 2026-12-21   **Updates:** [0100](./0100-sample-data-only-in-preview.md) (what runs in preview)   **Related:** [0104](./0104-preview-in-stockholm-on-the-credits.md)

**In plain words:** the owner decided that the preview system (the one testers use) gets **no made-up data**. It starts like the live system: the real public content (Home, Team, Wins) and the first system admin, nothing else. Testers are invited as real people, and what they see in the members' area is what they and the trainers post themselves.

## What we decided

- **Preview runs three one-off tasks only:** the migration, `first-admin` and `content-seed` (real public facts). The sample data task `seed:preview` is **not run** in preview or anywhere else.
- **Decision 0100 still holds for the rest:** every server says its place (`APP_ENV`), and sample data stays refused in production and on a computer that is not development.
- **The `seed:preview` command and its tests stay in the code for now.** Deleting them is a separate choice for the owner; until then nothing runs them.
- **Development is unchanged:** the practice database on this computer keeps its fake data (`db:seed:dev`), because no real person is involved there.

## Pros

- Preview behaves like production, so a tester finds what a real member will find.
- No made-up names or clips to explain in the store forms or the privacy answers.
- One less task to run and to keep safe.

## Cons and risks

- A new owner account sees an empty members' area until a trainer posts, so the first tester session needs a trainer who adds a horse, a race and an update.
- Testers cannot judge how a busy feed looks. The development database can show that on the owner's own phone.

## Other options we turned down, and why

- **Keep the sample data in preview (decision 0100 as written):** the owner chose not to.
- **Sample data in preview, removed before going live:** one more step to forget.

## Reconsider when

Testers report that empty screens make the app hard to judge.
