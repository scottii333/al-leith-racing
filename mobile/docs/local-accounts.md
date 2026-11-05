# Practice accounts and roles (local database)

**In plain words:** on this computer there is a private practice copy of the database. It holds a practice system admin so we can sign in and try things without touching real data. This account does not exist anywhere else.

## The practice admin

| | |
|---|---|
| Email | `it01@midline-investment.com` |
| Password | `123456` (practice only) |
| Role | `system_admin` |
| Where it lives | Only the local database on this computer |

The password is weak on purpose. It is safe only because the account is fake and local. **Never use it, or this seed, on the deployed project.**

## Roles

| Role | Meaning |
|---|---|
| `user` | The default for every new account. |
| `system_admin` | Can do admin work through our API (the API is not built yet). |

Nobody can change a role from the app. Only our server and migrations can. Why: [decision 0017](./decisions/0017-profiles-roles-and-dev-admin.md).

## Where things are

| What | Where |
|---|---|
| The profiles table, the roles and the safety rules | `supabase/migrations/20261105000000_profiles_and_roles.sql` |
| The practice admin account | `supabase/seed.sql` |
| How to start the local database | [environments.md](./environments.md) |

## Flow

```mermaid
flowchart LR
  seed["seed.sql<br/>(this computer only)"] --> auth["Sign-in tables"]
  signup["Any new account"] --> auth
  auth -->|"automatic"| profile["profiles row<br/>role: user"]
  seed -->|"promotes one account"| admin["it01@...<br/>role: system_admin"]
  profile --> admin
  deployed["Deployed project"] -.->|"migrations only, no seed"| profile
```

## To change it

| To... | Do this |
|---|---|
| Start from a clean database with the practice admin | From the repository root: `supabase db reset` (local only, it erases the practice data) |
| Add a role | Write a new migration that adds it, then update this page and decision 0017 |
| Create a real admin on the deployed project | By hand, with a strong password. Never through the seed |

## Checked on 2026-11-05

On the local database: the admin signs in, a wrong password is refused, the admin can read their own profile, changing a role from the app is refused (`permission denied`), and a person who is not signed in cannot read profiles. A new sign-up gets the `user` role.

**Not built yet:** the sign-in screen in the app and the NestJS API. This change only prepares the account and its role.
