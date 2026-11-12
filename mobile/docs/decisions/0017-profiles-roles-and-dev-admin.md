# 0017 — Profiles with two roles, and a practice admin account

**State:** Accepted (approved by the project owner, 2026-11-05). **Where it lives changes with [0035](./0035-aws-only.md)**: the profiles and roles move to RDS PostgreSQL and the practice accounts to the development Cognito pool. The rules (roles set only by the server, practice accounts never on a deployed system) stay.   **Date:** 2026-11-05

**In plain words:** every person who signs in gets a small "profile" row that says what they may do. For now there are only two roles: `user` and `system_admin`. To work on the app without touching real data, a practice system admin account is created on this computer only.

## What we decided

- A `profiles` table, one row per sign-in account, with a `role` (`system_admin` or `user`). Made by a migration in `supabase/migrations/`.
- Every new account gets the lowest role (`user`) automatically, so nobody becomes an admin by accident.
- Row-level security is on. A signed-in person can read only their own profile. **Nobody can change a role from an app.** Only our server (with its secret key) and migrations can.
- `supabase/seed.sql` creates the practice admin `it01@midline-investment.com` with a simple password. It runs only on this computer (`supabase db reset`). The deployed project gets migrations only, so this account never exists there. A real admin is created separately, with a strong password.

## Pros (what we gain)

- A working admin sign-in from day one, with fake data, so screens and the future API can be built and tried safely.
- The rule "who can change roles" is enforced by the database itself, not only by app code.
- The same files rebuild the same result every time (`supabase db reset`).

## Cons and risks (what it costs)

- The seed has a weak password in the repository. This is fine only because it is local and fake. Rule: **the seed is never run against a deployed project.**
- Two roles will not be enough forever. Adding one later is a small migration, but the screens and the API must then check it.
- The seed writes into Supabase's own sign-in tables. A big Supabase update could change those tables, so the seed may need a small fix after an upgrade.

## Other options we turned down, and why

- **Roles inside the sign-in token only:** quick, but harder to list and audit, and easy to get out of step with the database.
- **Creating the admin with a script and the secret key:** safer against Supabase table changes, but needs a key and a script to keep. The plain seed file is simpler for practice data.
- **Many roles now (editor, trainer, owner…):** guessing future needs. Added only when a screen needs them.

## Update (2026-11-09)

The third and fourth roles arrived: `trainer` and `owner`, in a new migration. See [0027](./0027-trainer-and-owner-roles.md).

## Reconsider when

A screen or API call needs a third role, or when the deployed project needs its first real admin (do that by hand, with a strong password, and never through the seed).
