# Environments (development vs live)

**In plain words:** we keep a safe practice copy of everything, so we can use and test the whole app (sign in, add, change) without ever touching real people's data. The live app and the practice setup never share keys or data.

**State:** development is set up (local Supabase practice copy and real sign-in, 2026-11-09). Preview and production are planned. **Since 2026-11-12 the backend is AWS only** ([decision 0035](./decisions/0035-aws-only.md)): the Supabase parts below stay only until the switch, and "Development after the switch" says what replaces each one. Standard followed: Twelve-Factor App, "config" (see [standards.md](./standards.md)).

## The three environments

| Environment | Used for | Data | Built with |
|---|---|---|---|
| **Development** | Daily work | Our API and Postgres (Docker) on this computer, plus the **development AWS account** (the "Al Leith Racing Development" project, Stockholm `eu-north-1` for now, [0054](./decisions/0054-aws-development-in-stockholm.md)) for Cognito sign-in, S3, AppSync Events and SNS, with fake sample data. Today: the Supabase practice copy | The Expo dev server and our development build (`com.alleithracing.app`) |
| **Preview** (optional) | Testing with other people | The **preview AWS account**: our API on ECS Fargate, RDS PostgreSQL, fake or cleaned data | EAS `preview` profile |
| **Production** | The real app | The **production AWS account**, UAE region: our API on ECS Fargate, RDS PostgreSQL, real data | EAS `production` profile |

What is set up in the development account, setting by setting: [aws-setup.md](./aws-setup.md). Each AWS account has its own keys and data and a monthly budget alarm. Development never holds production keys. Cognito has no official local copy, which is why development uses its own AWS account.

## Development after the switch: what runs where

**In plain words:** when Supabase leaves, each thing it does today gets a replacement. The parts that cost money every hour (the server and the database) run on this computer for free. Only the parts that are charged per use run in the development AWS account, where light practice use costs almost nothing.

| What the app needs | Today (Supabase practice copy) | After the switch, daily work | Where | Cost for daily work |
|---|---|---|---|---|
| Database | Supabase's Postgres | **PostgreSQL in Docker** | This computer | Free |
| Who may do what (the rules) | Supabase row-level security | **Our NestJS server**, run with `npm run start:dev` | This computer | Free |
| Sign-in | Supabase sign-in | **Amazon Cognito** (no official local copy exists) | Development AWS account | Free up to 10,000 active people a month |
| Photos and videos | Supabase storage | **Amazon S3** | Development AWS account | Charged per stored gigabyte and request, cents with practice files |
| Live updates | Supabase realtime | **AWS AppSync Events** | Development AWS account | Charged per message and connection time, cents with practice use |
| Push notifications | Local test notifications ([0046](./decisions/0046-local-test-notifications.md)) | **Amazon SNS** | Development AWS account | Free up to one million notifications a month |
| Emails (invites, password reset) | Mailpit test inbox | **Amazon SES** (sandbox: sends only to checked addresses) | Development AWS account | Charged per email, cents with practice use |
| Looking at the data | Supabase Studio | A database viewer app on this computer, chosen when `backend/` is built | This computer | Free |

Free limits as stated on the AWS pricing pages, checked 2026-11-12 ([0035](./decisions/0035-aws-only.md)).

**What changes for daily work:**

- Signing in during development now **needs the internet**, because Cognito lives in the development AWS account. The Supabase copy worked offline.
- The full AWS setup (API Gateway front door, Fargate server, Aurora Serverless v2 database) is **switched on in the development account only when we test the whole setup on AWS**, for example before a release. The AWS CDK builds it in minutes and takes it down again; the data is fake, so nothing of value is lost.

## Keeping development almost free

**Cost estimate:** worked out from AWS's own price list for the UAE region on 2026-12-07, for 20 to 50 people: [the AWS cost page](https://claude.ai/artifact/4XnfXRuhFEHPHY5BU2nFPy#costs) in "Al Leith Racing: how the system works" (a private page for the owner and developers).

| Setup | Cost (USD) |
|---|---|
| Development, daily work | Under 1 a month |
| Development, full setup switched on for a test | About 0.09 an hour, about 7.43 for 10 test days of 8 hours in a month |
| Development, full setup left on all month by mistake | About 16 a month if the database pauses when idle, about 68 if it never pauses |
| Production, lean setup (chosen 2026-12-08, [0035](./decisions/0035-aws-only.md)) | About 42 a month |
| Production, lean setup plus a standby database copy (Multi-AZ) | About 58 a month |
| Production, with a load balancer (later, only if traffic needs it) | About 70 a month |

- **Daily work costs almost nothing:** the server and database run on this computer, and the per-use AWS parts cost cents with practice accounts and fake data.
- **The full AWS setup costs money every hour it is on**, mostly the server, the database and the public internet address. It is switched off after each test.
- **No NAT Gateway** (an hourly charge that is easy to miss), as decided in [0035](./decisions/0035-aws-only.md).
- **A budget alarm is set before anything is created**, with emails at several amounts so a part left on by mistake is caught early.
- **New-account credits:** AWS gives a new customer $100 in credits, and up to $100 more for finishing set-up activities (AWS Free Tier page, checked 2026-12-07). Development needs about $9 a month, so the credits cover it.
- **The development account uses the AWS Free plan (owner's choice, 2026-12-07).** Nothing is charged to the card. The account closes after 6 months or when the credits run out, whichever comes first, and AWS keeps its content for 90 days. That risk is small here: the data is fake and the setup is code that rebuilds it. Guards:
  - A reminder one month before the 6 months end, to decide whether to upgrade to the Paid plan.
  - No AWS Organization while on the Free plan: joining one moves the account to the Paid plan and ends the credits at once ([0035](./decisions/0035-aws-only.md)).
  - AWS Fargate is not named on the Free plan's service list, so the first full test confirms it works. If it does not, Fargate is tested after upgrading, or in the production account. Production uses Fargate either way.
  - IAM Identity Center is not offered on the Free plan. Daily work uses an IAM user with MFA instead of the root account.
  - Features that span more than one region are not offered on the Free plan. Development uses one region only (Stockholm for now), so nothing is lost.
- **Production is separate and paid from day one:** it runs day and night with real data and gets its own estimate and budget alarm before launch.

## Signing in to AWS from this Mac

- `aws login --profile al-leith-racing-dev` opens the browser for the appdev@ AWS Builder ID. Access lasts 12 hours and renews for up to 90 days, and no access key is stored. Check who is signed in with `aws sts get-caller-identity --profile al-leith-racing-dev`.
- The profile points to the **Al Leith Racing Development** project in Stockholm (`eu-north-1`, [0054](./decisions/0054-aws-development-in-stockholm.md)). Midline Hub uses its own profile, `midline-hub-dev`.
- Claude's AWS tools use the same profile, for this folder only ([0019](./decisions/0019-ai-tools.md), update 2026-12-12).

## What Docker is for

Docker runs small, sealed "boxes" on this computer. The Supabase command-line tool (`supabase start`) uses it to start a private copy of everything Supabase offers: database, sign-in, file storage, realtime updates and a dashboard. Docker is needed **only** for this practice copy (and, after the switch, for the local Postgres). It is not needed to run the app, the tests or the docs website. A hosted development project is a possible alternative without Docker, but it needs the internet and is easier to mix up with live data, so local Docker is the default.

## Setting up development on a Mac (once)

Done on this computer on 2026-11-05 (Supabase CLI 3.0.0, Maestro 2.12.1, Docker 29.5.3, Supabase images downloaded). For another computer:

1. Install and open **Docker Desktop**, and wait until it says it is running. (Or a free alternative such as Colima or OrbStack.)
2. `brew install supabase/tap/supabase`: the Supabase command-line tool.
3. `brew tap mobile-dev-inc/tap && brew install mobile-dev-inc/tap/maestro`: the screen-testing tool. It also installs Java.
4. From the repository root: `supabase start` (the first time downloads several GB and takes a few minutes). If it says a port is already in use, another project is using it: change the ports in `supabase/config.toml`.

**After the switch**, the Supabase tool is no longer needed. Instead:

- **Docker** (already installed) runs the local PostgreSQL.
- **Node.js** runs our NestJS server.
- **AWS CLI** signs this computer in to the development AWS account with `aws login`, using the IAM user above. The access it gets is short-lived, so no AWS keys are stored in files. It is installed only when the owner says yes.
- **AWS CDK** and the **NestJS** command-line tool run through `npx` inside `infra/` and `backend/`, so everyone uses the same version and nothing is installed for the whole computer.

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
- **Our API's address** (`EXPO_PUBLIC_API_URL`, built 2026-12-15, `readApiUrl` in `src/lib/config.ts`): preview and production set it, https only. In development, leave it empty: the app uses the computer Metro runs on, port 3000, so it keeps working after a change of Wi-Fi and on a real phone on the same Wi-Fi. Run the API with `npm run start:dev` in `backend/`.

## Using a real phone with the database on this computer

On a phone, `localhost` means the phone itself, not this computer. Use this computer's address on the Wi-Fi (for example `http://192.168.x.x:54321`) as the development server address. A simulator can use `localhost`.

## The Android emulator with the database on this computer

On the emulator too, `127.0.0.1` means the emulator itself. Run `adb reverse tcp:57321 tcp:57321` (the database) and `adb -s emulator-5556 reverse tcp:8082 tcp:8082` (the dev server) once after the emulator starts, and sign-in works with the same `.env.development.local`.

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
