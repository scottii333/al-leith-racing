# Environments (development vs live)

**In plain words:** we keep a safe practice copy of everything, so we can use and test the whole app (sign in, add, change) without ever touching real people's data. The live app and the practice setup never share keys or data.

**State (2026-12-16):** development is set up: the app signs in with Amazon Cognito in the development AWS account and gets its data from our API, which runs on this computer with its PostgreSQL database in Docker. Preview and production are planned. The backend is AWS only ([decision 0035](./decisions/0035-aws-only.md)). Standard followed: Twelve-Factor App, "config" (see [standards.md](./standards.md)).

## The three environments

| Environment | Used for | Data | Built with |
|---|---|---|---|
| **Development** | Daily work | Our API and Postgres (Docker) on this computer, plus the **development AWS account** (the "Al Leith Racing Development" project, Stockholm `eu-north-1` for now, [0054](./decisions/0054-aws-development-in-stockholm.md)) for Cognito sign-in, S3, AppSync Events and SNS, with fake sample data | The Expo dev server and our development build (`com.alleithracing.app`) |
| **Preview** (optional) | Testing with other people | The **preview AWS account**: our API on ECS Fargate, RDS PostgreSQL, fake or cleaned data | EAS `preview` profile |
| **Production** | The real app | The **production AWS account**, UAE region: our API on ECS Fargate, RDS PostgreSQL, real data | EAS `production` profile |

What is set up in the development account, setting by setting: [aws-setup.md](./aws-setup.md). Each AWS account has its own keys and data and a monthly budget alarm. Development never holds production keys. Cognito has no official local copy, which is why development uses its own AWS account.

## Development: what runs where

**In plain words:** the parts that cost money every hour (the server and the database) run on this computer for free. Only the parts that are charged per use run in the development AWS account, where light practice use costs almost nothing.

| What the app needs | Daily work | Where | Cost for daily work | State |
|---|---|---|---|---|
| Database | **PostgreSQL in Docker** (`npm run db:up` in `backend/`) | This computer | Free | Built |
| Who may do what (the rules) | **Our NestJS server**, run with `npm run start:dev` in `backend/` | This computer | Free | Built |
| Sign-in | **Amazon Cognito** (no official local copy exists) | Development AWS account | Free up to 10,000 active people a month | Built by hand in development; written as code for preview and production ([0094](./decisions/0094-sign-in-pool-as-code.md)) |
| Photos and videos | **Amazon S3** | Development AWS account | Charged per stored gigabyte and request, cents with practice files | Built by hand in development |
| Live updates | **AWS AppSync Events** | Development AWS account | Charged per message and connection time, cents with practice use | Planned |
| Push notifications | **Amazon SNS**; until then, local test notifications ([0046](./decisions/0046-local-test-notifications.md)) | Development AWS account | Free up to one million notifications a month | Planned |
| Emails (invites, password reset) | **Cognito's own emails** today; **Amazon SES** later (sandbox: sends only to checked addresses) | Development AWS account | Charged per email, cents with practice use | Cognito emails built, SES planned |
| Looking at the data | Drizzle Studio (`npm run db:studio` in `backend/`) | This computer | Free | Built |

Free limits as stated on the AWS pricing pages, checked 2026-11-12 ([0035](./decisions/0035-aws-only.md)).

**Good to know for daily work:**

- Signing in during development **needs the internet**, because Cognito lives in the development AWS account.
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

Docker runs small, sealed "boxes" on this computer. We use it **only** for the practice PostgreSQL database of our API (`backend/compose.yaml`, PostgreSQL 18, port `5433`, reachable only from this computer). It is not needed to run the app, the app's tests or the docs website.

## Setting up development on a Mac (once)

1. Install and open **Docker Desktop**, and wait until it says it is running. (Or a free alternative such as Colima or OrbStack.)
2. Install **Node.js** (the version `backend/README.md` names), which runs our NestJS server and the app's tools.
3. `brew tap mobile-dev-inc/tap && brew install mobile-dev-inc/tap/maestro`: the screen-testing tool. It also installs Java.
4. **AWS CLI**, to sign this computer in to the development AWS account with `aws login` (see above). The access it gets is short-lived, so no AWS keys are stored in files.
5. Our API, from `backend/`: `cp .env.example .env`, `npm install`, `npm run db:up` (starts the database), `npm run db:migrate` (builds the tables), then `npm run start:dev`. Details: [backend/README.md](../../backend/README.md).
6. The app, from `mobile/`: copy `.env.example` to `.env.development.local` and fill in the Cognito pool and app client IDs ([aws-setup.md](./aws-setup.md)), then `npm install` and `npm run ios`.

The **AWS CDK** and the **NestJS** command-line tool run through `npx` inside `infra/` and `backend/`, so everyone uses the same version and nothing is installed for the whole computer.

**Everyday commands** (from `backend/`): `npm run db:up` (start the database), `npm run start:dev` (start the API), `npm run db:down` (stop the database; its data stays).

## Working in a second folder (git worktree)

A worktree is a second copy of the repository on its own branch, so two pieces of work do not mix. Before checking or running the app in a new one, from its `mobile/` folder:

1. `npm ci`: its own packages. A link to another folder's `node_modules` breaks sign-in with Cognito.
2. Copy `expo-env.d.ts` from the main folder's `mobile/`. Expo writes it during `npx expo start` and it is not committed, so without it `npm run check` fails on types.

## Rules

- A development build never holds production keys, and production never holds development keys.
- The API address and the Cognito IDs come from settings per build type. Nothing is typed in code. `src/lib/config.ts` reads them once at start; if one is missing, Sign in says it is not available instead of crashing.
- After changing `.env.development.local`, restart the dev server (`npx expo start`) so it reads the new values.
- Settings that start with `EXPO_PUBLIC_` are public. Only the API address and the Cognito pool and app client IDs go there. See [security.md](./security.md).
- Every database change is a numbered instruction file (a "migration"): Drizzle files in `backend/drizzle/`. It runs on the practice database on this computer first, then preview, then production. Nobody edits live tables by hand.
- Development has sample data, so the app is fully usable with no real person involved.
- On AWS, secrets (the database password and signing keys) are kept in AWS's secret storage (SSM Parameter Store or Secrets Manager), never in files in the repository and never in the app.
- **Our API's address** (`EXPO_PUBLIC_API_URL`, built 2026-12-15, `readApiUrl` in `src/lib/config.ts`): preview and production set it, https only. In development, leave it empty: the app uses the computer Metro runs on, port 3000, so it keeps working after a change of Wi-Fi and on a real phone on the same Wi-Fi. Run the API with `npm run start:dev` in `backend/`.

## Using a real phone with our API on this computer

On a phone, `localhost` means the phone itself, not this computer. Leave `EXPO_PUBLIC_API_URL` empty: the app then calls the computer Metro runs on, port 3000, which works on a real phone on the same Wi-Fi. A simulator works the same way.

## The Android emulator with our API on this computer

On the emulator too, `localhost` means the emulator itself. Run `adb -s emulator-5556 reverse tcp:8082 tcp:8082` (the dev server) and `adb -s emulator-5556 reverse tcp:3000 tcp:3000` (our API) once after the emulator starts, and sign-in and data work with the same `.env.development.local`.

## Files

| File | Purpose | Saved to the repository? |
|---|---|---|
| `.env.example` | Names of the settings, no values | Yes |
| `.env.development.local` | Development values: the Cognito pool and app client IDs of the development account (public values); the API address stays empty | No |
| `eas.json` | The three build types and their settings | Yes (no secrets) |
| `backend/.env` | Our API's settings on this computer (copied from `backend/.env.example`; practice values only, no AWS key) | No |
| `backend/drizzle/` | Database changes in order | Yes |

## The documentation website is development-only

The docs website (`npm run docs`) runs **only on this computer** at `http://localhost:5173`. It is never published, because it describes how the system is built. Do not host it publicly.
