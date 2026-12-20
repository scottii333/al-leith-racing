# Al Leith Racing infra

**In plain words:** this folder is the AWS setup written as code, so the network, database, sign-in, file storage and server can be rebuilt the same way every time instead of being clicked together by hand. It uses the AWS Cloud Development Kit (CDK). The owner presses every deploy button; nothing here runs on its own.

**State (2026-12-20):** the network, data (database), auth and media stacks are built (see below); the other two (api, pipeline) are still empty. Nothing is deployed yet. The real resources arrive one stack at a time, each in its own pull request.

## The three places

| Place | AWS account | Region | What it is for |
|---|---|---|---|
| `development` | "Al Leith Racing Development" (exists, set up by hand) | Stockholm (`eu-north-1`) until the move | Daily work with fake data. The server and database run on the Mac. It stays hand-made: its set of stacks exists only for the later move to the UAE and is not deployed. |
| `preview` | its own new account | UAE (`me-central-1`) | Testers on TestFlight and Google Play testing. Fake and demo data only. |
| `production` | its own new account | UAE (`me-central-1`) | The live app. CloudFront, a web firewall, a second database copy and deletion protection. |

Three accounts means three separate keys, databases, sign-in pools and bills: a tester can never touch live data. Account numbers are never written in the repository: they are given when the command runs.

## Commands

Needs Node.js 26. Run these inside `infra/`.

| Command | What it does |
|---|---|
| `npm ci` | Installs the exact tools in `package-lock.json` (once, and after each pull). |
| `npm run check` | Types, code rules, formatting and the tests. Run before every commit. |
| `ALR_ACCOUNT_ID=123456789012 npm run synth:all` | Builds the CloudFormation files for all three places with a made-up account number and runs the AWS security rules. Needs no AWS login and creates nothing. |
| `ALR_ACCOUNT_ID=<number> npx cdk synth -c env=preview` | The same for one place; the files land in `cdk.out/` (ignored by git). |

Where the values come from: `-c env=<place>` or `ALR_ENV`; `-c account=<12 digits>` or `ALR_ACCOUNT_ID`; `-c region=<region>` or `ALR_REGION` (each place has a default region). A missing or wrong value stops the build with a plain message.

`cdk deploy`, `cdk bootstrap` and `cdk destroy` are run by the owner only, from their own terminal, after reading `cdk diff`.

## What is in the stacks so far

| Stack | What it makes | Cost |
|---|---|---|
| `auth` | The Cognito sign-in pool and the phone app's client, a copy of the hand-made development ones: email sign-in, no sign-up (the system admin invites), 12-character password, SRP only, 15-minute pass, 30-day refresh pass that rotates, the two invite and code emails from `mobile/docs/emails/`. Production has deletion protection. Prints the pool id, client id and pool ARN. | Free up to 10,000 active people a month |
| `media` | A private S3 bucket (`alr-<place>-media-<account>`) for update, horse and member photos and videos: no public access, S3 encryption, HTTPS only, half-sent uploads removed after one day; production keeps old versions 30 days and keeps the bucket if the stack goes. Plus a log bucket (`...-media-logs-...`) that deletes logs after 90 days. Prints the bucket name and ARN. | Pennies per GB a month; cents for logs |

Files reach the phone by short-lived S3 links from our server, so there is no CloudFront for files yet (decision 0096). Emails use Cognito's own sender (about 50 a day) until the SES address exists: SES is not in the UAE region, so it will be set up in Frankfurt (decision 0095). Why and the differences from the hand-made pool: `mobile/docs/decisions/0095-sign-in-pool-as-code.md`.

## What each part checks

- **Tags:** every resource gets `Project`, `Environment` and `ManagedBy`, so the bill shows which place it belongs to.
- **Security rules (cdk-nag, AWS Solutions pack):** every build fails when a resource breaks a rule, for example a bucket without TLS. An exception needs a reason of at least 30 characters, next to the resource, listed in the pull request (see `CLAUDE.md`).
- **Deletion protection:** all `production` stacks cannot be deleted by accident.
- **Tests:** the loader refuses a wrong place, account or region; the app builds six stacks per place in the right account and region; the security rules really fail the build and an exception without a reason is refused; the sign-in pool and the bucket keep every lock (no sign-up, SRP only, no client secret, no public access, HTTPS only) in all three places.

## The network stack (`alr-<place>-network`)

A private network with two zones. Each zone has a public room (for the server, later) and an isolated room (for the database) with no route to the internet. There is no NAT Gateway (about 33 US dollars a month each); the free S3 shortcut is the only endpoint. Two doors (security groups): the server's door may only go out to HTTPS and to the database; the database's door lets in only the server, on port 5432, and lets nothing out. Refused traffic is logged. Cost: about 0, under 1 a month for the log. Why and the options we turned down: `mobile/docs/decisions/0094-network-and-database-as-code.md`.

## The data stack (`alr-<place>-data`)

One PostgreSQL 18 database on Amazon RDS, in the isolated rooms of the network, with no public address and only the server's door allowed in (port 5432). The disk is encrypted with our own key, TLS is required, and the password is made by AWS into Secrets Manager (`alr/<place>/database/master`) and never read or printed by us. Backups: development 1 day, preview 7, production 14. Production only: a second copy in the other zone, deletion protection and kept on delete.

| Place | Server size | Cost a month (UAE prices, 2026-12-18) |
|---|---|---|
| development (not deployed) | db.t4g.micro, 20 GB | about 18 |
| preview | db.t4g.micro, 20 GB | about 18 |
| production | db.t4g.medium with a second copy, 50 GB | about 126 |

Cheaper production sizes and the reasoning: decision 0094. Server size, disk, backup days and the second copy are the lines `databaseSize`, `databaseStorageGb`, `databaseBackupDays` and `databaseMultiZone` in `lib/config/environments.ts`.

## Choices, with pros and cons

| Choice | Good | Cost |
|---|---|---|
| CDK in TypeScript (decision 0035) | Same language as the server and the app; the compiler and tests catch mistakes before AWS does | One more tool to learn; CDK releases often, so Dependabot proposes updates weekly |
| cdk-nag 3 with the AWS Solutions pack | AWS's own security rules run on every build, for free | It can be strict; every exception has to be explained |
| Vitest, not Jest | Same as `backend/`; runs TypeScript directly | CDK's own examples use Jest, so a few online snippets need a small change |
| `tsx` runs the app, no build step | No compiled files to keep in sync | A fresh synth starts a second slower than compiled code (not noticeable) |
| No NAT Gateway, no interface endpoints (decision 0094) | Saves about 33 US dollars a month per place and about 7 per endpoint per zone | The server sits in a public room and is protected by its security group and a secret header, so those must be tested |
| Secrets Manager for the database password | AWS fills and reads it itself; nobody sees it | About 0.40 a month more than SSM; no automatic rotation yet |
| Empty stacks first | The checks, the names and the pipeline are proven before anything costs money | Empty stacks cannot be deployed yet; they say so in the code |

## Versions (checked 2026-12-20 on the npm registry)

`aws-cdk-lib` 2.279.0 (2026-12-11), `aws-cdk` 2.1151.0 (2026-12-16), `constructs` 10.8.1, `cdk-nag` 3.1.0 (2026-11-20), `vitest` 5.1.2 (2026-12-16), `typescript` 6.0.3, `oxlint` 1.98.0, `prettier` 3.10.3, `tsx` 4.23.16. TypeScript stays on 6 like `backend/`; TypeScript 7 (2026-12-17) is left for a later joint move.

## Next

The pull requests that fill the stacks: the server (`api`), then the GitHub sign-in roles and the deploy workflows. Each one updates `mobile/docs/aws-setup.md` with what the owner clicks or runs.
