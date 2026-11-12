# Environments (development vs live)

**In plain words:** we keep a safe practice copy of everything, so we can use and test the whole app (sign in, add, change) without ever touching real people's data. The live app and the practice setup never share keys or data.

**State:** development is set up (local Supabase practice copy and real sign-in, 2026-11-09). Preview and production are planned. **Since 2026-11-12 the backend is AWS only** ([decision 0035](./decisions/0035-aws-only.md)): the Supabase parts below stay only until the switch. Standard followed: Twelve-Factor App, "config" (see [standards.md](./standards.md)).

## The three environments

| Environment | Used for | Data | Built with |
|---|---|---|---|
| **Development** | Daily work | Our API and Postgres (Docker) on this computer, plus the **development AWS account** for Cognito sign-in, S3, AppSync Events and SNS, with fake sample data. Today: the Supabase practice copy | The Expo dev server and our development build (`com.alleithracing.app`) |
| **Preview** (optional) | Testing with other people | The **preview AWS account**: our API on ECS Fargate, RDS PostgreSQL, fake or cleaned data | EAS `preview` profile |
| **Production** | The real app | The **production AWS account**, UAE region: our API on ECS Fargate, RDS PostgreSQL, real data | EAS `production` profile |

Each AWS account has its own keys and data and a monthly budget alarm. Development never holds production keys. Cognito has no official local copy, which is why development uses its own AWS account.

## What Docker is for

Docker runs small, sealed "boxes" on this computer. The Supabase command-line tool (`supabase start`) uses it to start a private copy of everything Supabase offers: database, sign-in, file storage, realtime updates and a dashboard. Docker is needed **only** for this practice copy (and, after the switch, for the local Postgres). It is not needed to run the app, the tests or the docs website. A hosted development project is a possible alternative without Docker, but it needs the internet and is easier to mix up with live data, so local Docker is the default.

## Setting up development on a Mac (once)

Done on this computer on 2026-11-05 (Supabase CLI 3.0.0, Maestro 2.12.1, Docker 29.5.3, Supabase images downloaded). For another computer:

1. Install and open **Docker Desktop**, and wait until it says it is running. (Or a free alternative such as Colima or OrbStack.)
2. `brew install supabase/tap/supabase`: the Supabase command-line tool.
3. `brew tap mobile-dev-inc/tap && brew install mobile-dev-inc/tap/maestro`: the screen-testing tool. It also installs Java.
4. From the repository root: `supabase start` (the first time downloads several GB and takes a few minutes). If it says a port is already in use, another project is using it: change the ports in `supabase/config.toml`.

The `supabase/` and `backend/` folders live at the **repository root** (decided 2026-11-05). `supabase/` exists and is running (see below). `backend/` is not created yet. When it exists, the NestJS API runs on this computer with `npm run start:dev` and does not need Docker itself; only the Supabase copy does.

## The local Supabase on this computer (running since 2026-11-05)

**State:** created with `supabase init` at the repository root and started with `supabase start`. All 12 services reported healthy, including the database (Postgres 17), sign-in, storage and realtime. **It has one table so far:** `profiles` (who a person is and their role), made by the first migration, plus one practice admin account from `supabase/seed.sql`. See [local-accounts.md](./local-accounts.md).

| What | Address on this computer |
|---|---|
| API (everything below goes through it) | `http://127.0.0.1:57321` |
| Database | port `57322` |
| Dashboard (Studio) | `http://127.0.0.1:57323` |
| Test email inbox (Mailpit): sign-up emails land here, nothing is really sent | `http://127.0.0.1:57324` |

**Why the port numbers are unusual:** other Supabase projects on this computer already use the usual `543xx`, `553xx` and `563xx` ranges, so ours uses `573xx`. The first start failed because of that clash; the ports were changed in `supabase/config.toml`. Those other projects were not touched.

**Everyday commands** (run from the repository root): `supabase status` (addresses and keys), `supabase stop` (frees memory), `supabase start` (starts it again; fast now that the images are downloaded).

**Keys:** `supabase status` prints keys for this local copy only. They are the standard throw-away keys every local Supabase uses and are worthless outside this computer. They are still never written into the repository or the app. The live project will have different keys.

**Check before the first table:** the default setting lets new tables be reached through Supabase's own data door unless told otherwise. Our design keeps the apps out of the database (decision 0012), so we should switch new tables to closed-by-default (`auto_expose_new_tables = false` in `supabase/config.toml`) and turn on row-level security for every table. This is waiting for the owner's go-ahead.

## Rules

- A development build never holds production keys, and production never holds development keys.
- The server address and public key come from settings per build type. Nothing is typed in code. `src/lib/config.ts` reads them once at start; if one is missing, Sign in says it is not available instead of crashing.
- After changing `.env.development.local`, restart the dev server (`npx expo start`) so it reads the new values.
- Settings that start with `EXPO_PUBLIC_` are public. Only the server address and the public key go there. See [security.md](./security.md).
- Every database change is a numbered instruction file (a "migration"): today in `supabase/migrations/`, in `backend/` once it exists. It runs on the local copy first, then preview, then production. Nobody edits live tables by hand.
- Development has sample data, so the app is fully usable with no real person involved.
- On AWS, secrets (the database password and signing keys) are kept in AWS's secret storage (SSM Parameter Store or Secrets Manager), never in files in the repository and never in the app.
- After the switch, the app reads the Cognito pool and app client IDs and our API address from `EXPO_PUBLIC_` settings: public values only.

## Using a real phone with the database on this computer

On a phone, `localhost` means the phone itself, not this computer. Use this computer's address on the Wi-Fi (for example `http://192.168.x.x:54321`) as the development server address. A simulator can use `localhost`.

## The Android emulator with the database on this computer

On the emulator too, `127.0.0.1` means the emulator itself. Run `adb reverse tcp:57321 tcp:57321` (the database) and `adb reverse tcp:8081 tcp:8081` (the dev server) once after the emulator starts, and sign-in works with the same `.env.development.local`.

## Files (when set up)

| File | Purpose | Saved to the repository? |
|---|---|---|
| `.env.example` | Names of the settings, no values | Yes |
| `.env.development.local` | Development values: the local address `http://127.0.0.1:57321` and the local publishable key from `supabase status` | No |
| `eas.json` | The three build types and their settings | Yes (no secrets) |
| `supabase/migrations/` | Database changes in order | Yes |
| `supabase/seed.sql` | Fake sample data | Yes |

## The documentation website is development-only

The docs website (`npm run docs`) runs **only on this computer** at `http://localhost:5173`. It is never published, because it describes how the system is built. Do not host it publicly.
