# Environments (development vs live)

**In plain words:** we keep a safe practice copy of everything, so we can use and test the whole app (sign in, add, change) without ever touching real people's data. The live app and the practice setup never share keys or data.

**State (2026-12-26):** the app can be built as development, preview or production, each with its own name, ID and settings (below), and a production build refuses to start with development settings. Development is set up: the app signs in with Amazon Cognito in the development AWS account and gets its data from our API, which runs on this computer with its PostgreSQL database in Docker. **Preview's server runs on AWS** at its own address, deploys itself from GitHub, has its first system admin and the public content; the preview iPhone app is on TestFlight (build 5 with an over-the-air fix), and an Android test build (an APK) is tried on the emulator. **Production is being set up:** its AWS project, network and sign-in exist since 2026-12-26 ([go-live.md](./go-live.md)); it has no database or server yet. The backend is AWS only ([decision 0035](./decisions/0035-aws-only.md)). Standard followed: Twelve-Factor App, "config" (see [standards.md](./standards.md)).

## The three environments

| Environment | Used for | Data | Built with |
|---|---|---|---|
| **Development** | Daily work | Our API and Postgres (Docker) on this computer, plus the **development AWS account** (the "Al Leith Racing Development" project, Stockholm `eu-north-1` for now, [0054](./decisions/0054-aws-development-in-stockholm.md)) for Cognito sign-in and S3, with fake sample data | The Expo dev server and our development build (`com.alleithracing.app`, EAS `development` profile) |
| **Preview** (optional) | Testing with other people | The **preview AWS account**: our API on ECS Fargate, RDS PostgreSQL, no sample data ([decision 0108](./decisions/0108-preview-has-no-sample-data.md)) | EAS `preview` profile, a separate app (`com.alleithracing.app.preview`) |
| **Production** | The real app | The **production AWS project**, Stockholm ([0115](./decisions/0115-production-in-stockholm.md)): our API on ECS Fargate, RDS PostgreSQL, real data | EAS `production` profile, the store app (`com.alleithracing.app`) |

## What each environment holds today

**In plain words:** one table to compare the three places, with the reason for each difference. Kept up to date when a part is deployed. Sources: development from [aws-setup.md](./aws-setup.md) (2026-12-20); preview checked read-only in the account on 2026-12-21 and updated on 2026-12-22 and 2026-12-23; in production the account, network and sign-in exist (2026-12-26), the rest is code and plans.

Legend: **done** = exists and works, **code** = written in `infra/` but not deployed, **no** = does not exist and has no code, **n/a** = not needed there.

| Part | Development | Preview (Stockholm, `eu-north-1`) | Production (Stockholm, `eu-north-1`) | Why they differ |
|---|---|---|---|---|
| AWS account | done: "Al Leith Racing Development" | done: "Al Leith Racing Preview", account number kept out of the repository | done: "Al Leith Racing Production", made by the owner, account number kept out of the repository | One account per place, so one cannot reach another's data. Production is a new project; it does not need "Activate advanced features" ([0115](./decisions/0115-production-in-stockholm.md)) |
| How it was made | done, by hand in the console | code (CDK), the owner deploys | code (CDK), same files | Hand-made in development so the owner learns AWS; CDK in the other two so they are made the same way every time |
| Budget alarm | done: zero-spend | done: 35 USD a month, four alerts | done: a budget of 45 USD a month, four alerts (2026-12-26); planned: a spend limit of 100 USD a month, which stops the app when reached | Development costs nothing; preview will hold a database and a server |
| Domain and certificate | n/a | done: `api-preview.al-leithracing.com` works, with its certificate (2026-12-21) | no (`api.al-leithracing.com`) | The app cannot use an address made by AWS ([0035](./decisions/0035-aws-only.md)); in development the API is on this computer |
| Network (VPC) | n/a | done: deployed 2026-12-21 (stack `alr-preview-network`) | done: deployed 2026-12-26 (stack `alr-production-network`), no NAT Gateway | In development the API and database run in Docker on the Mac |
| Database | done: PostgreSQL in Docker, fake data | done: deployed 2026-12-21, PostgreSQL 18.3 on `db.t4g.micro`, 1 day of backups (the Free plan's limit) | code: RDS `db.t4g.micro`, one copy, deletion protection, 14 days of backups ([0121](./decisions/0121-production-starts-small.md)) | Real data needs more days of backups and protection against deleting |
| Sign-in (Cognito) | done: pool `eu-north-1_iZByxbCxz`, three accounts | done: deployed 2026-12-21, pool `eu-north-1_bQJeWzA9g`, four accounts, all confirmed (checked 2026-12-22) | done: deployed 2026-12-26, pool `eu-north-1_WKUsrXtmj`, no accounts yet | A pool per place so an account of one never works in another |
| Photos and videos (S3) | done: private bucket, hand-made | done: deployed 2026-12-21, private bucket and log bucket | code | Files stay apart per place |
| Nightly clean-up ([0122](./decisions/0122-nightly-clean-up.md)) | by hand: `npm run cleanup` | deployed 2026-12-25; only reports | code; will delete once deployed (switched on 2026-12-26) | Deletes photos and videos nobody needs, once switched on for the place |
| API server | done: runs on this computer | done: runs on ECS Fargate since 2026-12-21 (1 copy; `/health` and `/ready` answer 200); GitHub puts each new image on it, the last deploy (2026-12-22) passed | code: ECS Fargate | A deployed place needs a server that runs all day |
| Gateway in front of the server | n/a | done: API Gateway with an origin secret, on our own address (the address AWS made is off) | code | Protects the server; in development nothing is public |
| Arabic written by the server (OpenAI, [0105](./decisions/0105-ai-translation-on-the-server.md)) | done: the key is in `backend/.env`, works | done: the key is in the secret `alr/preview/api/openai-key` and the server has it ([0111](./decisions/0111-openai-key-in-secrets-manager.md), 2026-12-21); **not tried yet**, it needs the new app build | no | The key is never in the code; each place has its own secret. Development and preview use the same OpenAI key for now, with no monthly limit confirmed |
| Live updates (AppSync Events) | no | no | no | Not set up anywhere yet |
| Push messages (SNS) | no | built; new-win and new-horse pushes reached a real iPhone in Preview on 2026-12-25, a tap opening its page is not tried yet ([0110](./decisions/0110-real-push-in-preview-iphone-first.md), [0112](./decisions/0112-push-sent-mark-and-visitors-new-wins.md)): the Apple key, the SNS platform application `alr-preview-ios`, the server's permission, the sending and the app's registration are in place (2026-12-22). Android: Firebase project and SNS application `alr-preview-android` made, the app and server code do not send Android pushes yet | no | In version 1 ([0102](./decisions/0102-real-push-notifications-iphone-first.md)); preview is tried first because it is a copy of production |
| Email (SES) | no | no | no | Not set up yet; planned in Stockholm, the same region as the sign-in pool ([0115](./decisions/0115-production-in-stockholm.md)) |
| Data inside | done: fake sample data | done: none, only the public content (14 trainers, 55 horses, 22 wins) and the first admin ([0108](./decisions/0108-preview-has-no-sample-data.md)) | the same as preview, then real members | Fake data never goes into production; preview behaves like production |
| App build | done: `com.alleithracing.app`, development build | done: `com.alleithracing.app.preview`. iPhone build 1.0.0 (5) is on TestFlight; it crashed on a push address loop, fixed by an over-the-air update ([#615](https://github.com/scottii333/al-leith-racing/pull/615)), confirmed on the owner's iPhone on 2026-12-22. A `preview-simulator` build also exists. Android build 2 (an APK file, 2026-12-24) is tested on the emulator, not yet on a real phone | code: `com.alleithracing.app`, the store app | Preview is its own app so both can sit on one phone |
| Deploy from GitHub | n/a | done: deploy role and workflow, switched on, first deploy passed (2026-12-21) | code: a manual run; the owner's approval step still has to be set in GitHub | Only production needs a reviewer |
| CloudFront and WAF | n/a | no | no, code not written yet | Production only, before going live |
| Monthly cost (estimate) | about 0 | about 34 USD, on the free credits | about 35 USD plus the firewall | Production starts as small as preview ([0121](./decisions/0121-production-starts-small.md)) |

**Free plan (preview account, read-only check 2026-12-21):** plan `FREE`, active, about 120 USD of credits left, ending 2027-05-09; when the credits or the six months run out the account closes. AWS does not publish which services the Free plan refuses (its pages only say "select services"). Found at the first `data` deploy on 2026-12-21: the Free plan refuses a database backup longer than one day, so preview keeps 1 day (decision 0094). RDS is accepted (the database deployed). Fargate is accepted too: the migration task and the server ran on 2026-12-21.

**Who uses which system:** testers (TestFlight, Google Play testing) use the preview app and the preview system; the stores' own reviewers use the production app with three review accounts. Details, the texts to paste in the stores and how the systems are kept apart: [store-review-access.md](./store-review-access.md). Preview has no sample data: testers start with the public content and an empty members' area ([decision 0108](./decisions/0108-preview-has-no-sample-data.md), which updates [0100](./decisions/0100-sample-data-only-in-preview.md)).

What is set up in the development account, setting by setting: [aws-setup.md](./aws-setup.md). Each AWS account has its own keys and data and a monthly budget alarm. Development never holds production keys. Cognito has no official local copy, which is why development uses its own AWS account.

## The three builds of the app

**In plain words:** the same code is built three ways. Each way has its own settings, so a test build can never talk to the live server, and a tester's account and data never touch the live ones. `app.json` holds what is the same everywhere; `app.config.ts` adds what differs, from one setting, `APP_VARIANT`. [Decision 0093](./decisions/0093-app-builds-per-environment.md) has the reasons.

| | Development | Preview | Production |
|---|---|---|---|
| Who uses it | Us, daily | Testers (TestFlight, Google Play internal testing) | Everyone, from the stores |
| `APP_VARIANT` (set by the EAS profile) | `development` (also when nothing is set on this computer) | `preview` | `production` |
| Name on the phone | Al Leith Racing | Al Leith Preview | Al Leith Racing |
| iPhone ID and Android package | `com.alleithracing.app` | `com.alleithracing.app.preview` | `com.alleithracing.app` |
| Link start (Maestro, sign-in links) | `alleithracing://` | `alleithracing-preview://` | `alleithracing://` |
| EAS profile, environment, update channel | `development` | `preview` | `production` |
| Server and sign-in pool | Computer's API and the development pool | Preview AWS project (Stockholm for now, [0104](./decisions/0104-preview-in-stockholm-on-the-credits.md)) | Production AWS project (Stockholm, [0115](./decisions/0115-production-in-stockholm.md)) |
| Android permissions removed | none (the developer menu needs the overlay one) | overlay, storage, icon number and install referrer ones | the same as preview |

- **Preview sits beside the store app on one phone** because its ID is different. It also gives Apple and Google a separate app record for testers, so a preview build can never be released as the store app.
- **Development keeps today's ID** (decision 0093): it is never sent to a store, and a new ID would change all 19 Maestro flows and the folder names Expo generates. The cost: the development build and the store app cannot be installed on the same phone.
- **The guard** (`app.config.ts`, tested in `config/app-config.test.ts`) runs whenever Expo reads the app's settings, including every EAS build and update. A **production** build stops, listing every problem, when its API address is missing, not https, a computer or private address, or names `dev`, `preview`, `staging` or `test`; when its address is not `api.al-leithracing.com`; when its sign-in pool is not in Stockholm; or when its address, pool or app client is not the one we wrote down or belongs to another environment. A kind of build with no pool or app client written down stops with "is not set up yet". A **preview** build stops when its address has no `preview` in its name (a dot or a dash both count, so `api-preview.al-leithracing.com` passes), when its sign-in pool is not in Stockholm or is the development pool, when its app client is not the preview one, or when anything belongs to production. A **development** build stops if it is given a preview or production address, pool or app client. A cloud build or a quick fix with no `APP_VARIANT` stops too.
- **Quick fixes are guarded too (2026-12-24, issue #552).** `eas update` never tells our settings file which `--environment` was picked, so the guard compares the values that came with it: an update made as `preview` with another environment's values stops, and so does the other way round. The channel cannot be checked here. There the build mark helps: preview, development and production each have their own, so an update sent to the wrong channel is not taken by its phones.
- **Known values:** the list `KNOWN` in `app.config.ts` holds the public server address, pool ID and app client ID of each environment. Production's pool and app client were added on 2026-12-26; a production build also needs the same values in Expo's `production` environment ([go-live.md](./go-live.md), step 31).

### Owner steps in Expo (once per environment)

1. On [expo.dev](https://expo.dev), project `al-leith-racing`, Environment variables: create the environments `development`, `preview` and `production` if they are missing. In each, add three variables with visibility "Plain text" (public values, never a secret): `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_COGNITO_USER_POOL_ID`, `EXPO_PUBLIC_COGNITO_CLIENT_ID` (command: `eas env:set`). `APP_VARIANT` comes from the build profile in `eas.json`. Development leaves the API address empty. Preview is done (2026-12-21).
2. Say yes to each build one by one (the rules in [releasing.md](./releasing.md)). Claude never starts a build or a submit. On this computer, run builds and submits inside `eas env:exec <environment> "APP_VARIANT=<environment> ..."` so the build guard sees the same values as the cloud build.
3. Quick fixes, from `mobile/`: `npx eas-cli@latest env:exec preview "APP_VARIANT=preview npx eas-cli@latest update --channel preview --environment preview --platform ios"`. The word `preview` stands four times and must be the same each time. `APP_VARIANT` makes the update match its builds' runtime version, and the `env:exec` around it gives the guard the values it checks: without it the guard stops the command (corrected 2026-12-24).

### How the servers get deployed

The server is put on preview and production by GitHub Actions through a short-lived AWS role (no stored keys), as explained in [deploy-flow.md](./deploy-flow.md) and [decision 0099](./decisions/0099-deploy-pipeline.md). Preview deploys after a change to `backend/` reaches `main`, and since 2026-12-21 the owner's `PREVIEW_DEPLOY_ENABLED` is set. Production only by a manual run; the owner's approval step (a required reviewer on the GitHub Environment) is not set up yet. The AWS setup itself (`cdk deploy`) and every app build stay with the owner.

## Development: what runs where

**In plain words:** the parts that cost money every hour (the server and the database) run on this computer for free. Only the parts that are charged per use run in the development AWS account, where light practice use costs almost nothing.

| What the app needs | Daily work | Where | Cost for daily work | State |
|---|---|---|---|---|
| Database | **PostgreSQL in Docker** (`npm run db:up` in `backend/`) | This computer | Free | Built |
| Who may do what (the rules) | **Our NestJS server**, run with `npm run start:dev` in `backend/` | This computer | Free | Built |
| Sign-in | **Amazon Cognito** (no official local copy exists) | Development AWS account | Free up to 10,000 active people a month | Built by hand in development; written as code for preview and production ([0095](./decisions/0095-sign-in-pool-as-code.md)) |
| Photos and videos | **Amazon S3** | Development AWS account | Charged per stored gigabyte and request, cents with practice files | Built by hand in development; written as code for preview and production ([0096](./decisions/0096-media-bucket-as-code.md)) |
| Live updates | **AWS AppSync Events** | Development AWS account | Charged per message and connection time, cents with practice use | Planned, not set up anywhere |
| Push notifications | **Amazon SNS** (iPhone first, decision [0102](./decisions/0102-real-push-notifications-iphone-first.md)) | Preview, not development ([0110](./decisions/0110-real-push-in-preview-iphone-first.md)) | Free up to one million notifications a month | Not used in daily work |
| Emails (invites, password reset) | **Cognito's own emails** today; **Amazon SES** later (sandbox: sends only to checked addresses) | Development AWS account | Charged per email, cents with practice use | Cognito emails built, SES planned |
| Looking at the data | Drizzle Studio (`npm run db:studio` in `backend/`) | This computer | Free | Built |

Free limits as stated on the AWS pricing pages, checked 2026-11-12 ([0035](./decisions/0035-aws-only.md)).

**Good to know for daily work:**

- Signing in during development **needs the internet**, because Cognito lives in the development AWS account.
- The full AWS setup (API Gateway, Fargate server, RDS PostgreSQL) is **not** run in the development account: nothing from `infra/` is deployed there. It is tried in preview.

## Keeping development almost free

**Cost estimate:** worked out from AWS's own price list for the UAE region on 2026-12-07, for 20 to 50 people: [the AWS cost page](https://claude.ai/artifact/4XnfXRuhFEHPHY5BU2nFPy#costs) in "Al Leith Racing: how the system works" (a private page for the owner and developers). The rows marked "as written in `infra/`" are newer than the other planning figures.

| Setup | Cost (USD) |
|---|---|
| Development, daily work | Under 1 a month |
| Development, full setup switched on for a test | About 0.09 an hour, about 7.43 for 10 test days of 8 hours in a month |
| Development, full setup left on all month by mistake | About 16 a month if the database pauses when idle, about 68 if it never pauses |
| Production, lean setup (chosen 2026-12-08, [0035](./decisions/0035-aws-only.md)) | About 42 a month |
| Production, lean setup plus a standby database copy (Multi-AZ) | About 58 a month (planning figure of 2026-12-07) |
| Production as written in `infra/`: one server, one `db.t4g.micro` database, 20 GB ([0121](./decisions/0121-production-starts-small.md); Stockholm prices of 2026-12-24) | About 35 a month before the firewall |
| Production with two servers and two copies of a `db.t4g.small` database (the first plan, [0115](./decisions/0115-production-in-stockholm.md)) | About 94 a month before the firewall |
| Preview as written in `infra/`, the same size (Stockholm prices of 2026-12-24) | About 34 a month |
| Production, with a load balancer (later, only if traffic needs it) | About 70 a month |

- **Daily work costs almost nothing:** the server and database run on this computer, and the per-use AWS parts cost cents with practice accounts and fake data.
- **The full AWS setup costs money every hour it is on**, mostly the server, the database and the public internet address. Preview stays on and is paid from credits.
- **No NAT Gateway** (an hourly charge that is easy to miss), as decided in [0035](./decisions/0035-aws-only.md).
- **A budget alarm is set before anything is created**, with emails at several amounts so a part left on by mistake is caught early.
- **New-account credits:** AWS gives a new customer $100 in credits, and up to $100 more for finishing set-up activities (AWS Free Tier page, checked 2026-12-07). Development needs about $9 a month, so the credits cover it.
- **The development account uses the AWS Free plan (owner's choice, 2026-12-07).** Nothing is charged to the card. The account closes after 6 months or when the credits run out, whichever comes first, and AWS keeps its content for 90 days. That risk is small here: the data is fake and the setup is code that rebuilds it. Guards:
  - A reminder one month before the 6 months end, to decide whether to upgrade to the Paid plan.
  - No AWS Organization while on the Free plan: joining one moves the account to the Paid plan and ends the credits at once ([0035](./decisions/0035-aws-only.md)).
  - AWS Fargate is not named on the Free plan's service list, but the preview deploy showed it works on 2026-12-21.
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
- Settings that start with `EXPO_PUBLIC_` are public. Only the API address and the Cognito pool and app client IDs go there. Preview and production values live in the matching EAS environment, never in a file in the repository. See [security.md](./security.md).
- Every database change is a numbered instruction file (a "migration"): Drizzle files in `backend/drizzle/`. It runs on the practice database on this computer first, then preview, then production. Nobody edits live tables by hand.
- Development has sample data, so the app is fully usable with no real person involved.
- On AWS, secrets (the database password and signing keys) are kept in AWS's secret storage (Secrets Manager), never in files in the repository and never in the app.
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
| `eas.json` | The three build types, their channel, environment and `APP_VARIANT` | Yes (no secrets) |
| `app.config.ts` | What differs per build (name, ID, link start, removed Android permissions) and the guard that stops a build with the wrong settings | Yes |
| `backend/.env` | Our API's settings on this computer (copied from `backend/.env.example`; practice values only, no AWS key) | No |
| `backend/drizzle/` | Database changes in order | Yes |

## The documentation website is development-only

The docs website (`npm run docs`) runs **only on this computer** at `http://localhost:5173`. It is never published, because it describes how the system is built. Do not host it publicly.
