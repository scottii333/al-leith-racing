# Al Leith Racing Database (Supabase) — Rules

**In plain words:** this folder holds the sign-in practice copy that runs on this computer: the database design so far (migrations), fake practice data (seed) and its settings.

**Temporary (owner, 2026-11-12):** the backend is now AWS only ([decision 0035](../mobile/docs/decisions/0035-aws-only.md)). This folder stays only so development sign-in keeps working until the app moves to Amazon Cognito. **Add nothing new here.** The tables and practice accounts move to RDS PostgreSQL (`backend/`) and the development Cognito pool, then this folder is deleted.

Lead roles here: system architect, security engineer, DevOps. Read the root `CLAUDE.md` first.

## What is here

| File | What it is |
|---|---|
| `config.toml` | Settings for the local copy (`supabase start`). Postgres 17. Ports start at 57321. |
| `migrations/` | Every change to the database, in time order. The only way the database changes. |
| `seed.sql` | **Fake** development data, loaded only by `supabase db reset` on this computer. |
| `snippets/` | Saved queries from the local dashboard. Never used by the apps. |

Built so far: `profiles` (one per account, with a role `user`, `owner`, `trainer` or `system_admin`, a `full_name` and, for trainers, a `trainer_key`), the sign-in hook that puts these in the sign-in pass (`custom_access_token_hook`, turned on in `config.toml`), a practice admin, 14 practice trainers and a practice owner. Why: `mobile/docs/decisions/0017-profiles-roles-and-dev-admin.md`, `0027-trainer-and-owner-roles.md` and `0028-real-sign-in.md`. Local addresses and accounts: `mobile/docs/environments.md`, `mobile/docs/local-accounts.md`.

## Rules

1. **Migrations only.** Every change is a new file made with `supabase migration new <what-it-does>`. Never edit a migration that was already applied anywhere. Fix it with a new one.
2. **Local first.** Run `supabase db reset` (all migrations and the seed, from scratch) and check it works before anything goes to a deployed project. Never edit deployed data or tables by hand.
3. **Row Level Security on every table**, in the same migration that creates it. Start with no access, then add the smallest rules needed. Each rule names its role (`to authenticated`) and uses `(select auth.uid())`.
4. **Remove default rights** the apps should not have (`revoke ... from anon, authenticated`). Roles and other privileges never change from an app. Only our API (service key) and migrations change them.
5. **Functions** that run with raised rights (`security definer`) always `set search_path = ''`, use full names (`public.profiles`), and have `execute` revoked from `public, anon, authenticated` unless the apps really need to call them.
6. **Seed is fake.** No real names, emails, photos or passwords, except the practice accounts listed in `local-accounts.md`. It never runs on a deployed project.
7. **Plain comments.** Every table, rule and function has a short comment saying why, readable by a non-programmer.
8. **Realtime** only on tables that change while people watch, and only with RLS on (`mobile/docs/decisions/0008-realtime.md`).
9. **No keys in this folder.** It is never deployed: no hosted Supabase project is created.
10. **Docs in the same change.** A new or changed table updates `mobile/docs/data-flow.md` and `mobile/docs/system-overview.md`, and gets a decision record if it adds a new idea (roles, sharing, payments).

## Before a migration is done

- `supabase db reset` runs without errors.
- `supabase db lint` reports no problems.
- The RLS rules were tried as a signed-out visitor, as a normal user and as the admin, and each saw only what it should.
- The owner said yes (database changes always need it).
