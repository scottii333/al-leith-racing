# Deploying the API (backend side)

**In plain words:** this page says how our server is packed up and started on AWS, and what it needs from the AWS setup around it. The AWS setup itself (`infra/`) is built separately and the owner presses every button in AWS ([decision 0035](../../mobile/docs/decisions/0035-aws-only.md)). Nothing here talks to AWS.

**State (2026-12-26):** Preview's server has run on AWS since 2026-12-21 and is deployed by `.github/workflows/deploy-backend.yml`; production has no server yet. What is deployed is listed in [environments.md](../../mobile/docs/environments.md).

## Settings in each environment

Every environment sets the same names; only the values differ. The full list with meanings is in [architecture.md](./architecture.md#settings); the environments themselves are in [mobile/docs/environments.md](../../mobile/docs/environments.md). Settings that are secrets live in AWS Secrets Manager of that environment's own AWS account and are given to the task when it starts.

| Setting | Development (this computer) | Preview (testers) | Production (live) |
|---|---|---|---|
| `NODE_ENV` | `development` | `production` (so `/docs` stays off) | `production` |
| `APP_ENV` | unset or `development` | `preview` | `production` |
| `DATABASE_URL` | practice database in Docker, with its password | the server user and the RDS address, no password (a plain setting) | the same |
| `DATABASE_PASSWORD` | unset | the server user's password, from Secrets Manager | the same |
| `DATABASE_SSL` | unset | `true` | `true` |
| `TRUSTED_PROXIES` | `0` | `1` | `1` (more if a load balancer is added) |
| `ORIGIN_SECRET` | unset | secret, own value | secret, own value |
| `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID` | development pool | preview pool | production pool |
| `MEDIA_BUCKET` | development bucket | preview bucket | production bucket |
| `OPENAI_API_KEY` | optional, in `backend/.env` | secret, from Secrets Manager `alr/<place>/api/openai-key` (decision 0111) | secret, own value |
| `PUSH_APNS_APPLICATION_ARN` | unset (no push from this computer) | plain setting, set by `cdk deploy -c pushApnsApplicationArn=...` (decision 0110) | plain setting, own application |

Preview and production are two AWS accounts with different pools, so a preview pass is refused by the production server, and no secret is shared.

## The container image

The `Dockerfile` in `backend/` makes one image that runs on ECS Fargate. The same image is used for the live server and for the one-off database task, with a different start command.

| Choice | Why |
|---|---|
| Three stages: compile, install only the packages the server runs on, then the final image | The final image has no compiler, tests, docs or `.env`, so it is smaller and has less to attack (OWASP Docker Security, CIS Docker benchmark). About 560 MB, most of it Node itself |
| Base image `node:26.15.1-slim`, pinned by its digest (checked on Docker Hub 2026-12-20, published 2026-12-19) | A rebuild never changes by itself; Dependabot or a monthly check raises the version on purpose. Debian "slim" instead of Alpine, so the database and AWS libraries run on the common C library |
| Runs as the built-in `node` user, never root | A bug in the server cannot change the image's files |
| Listens on `0.0.0.0`, port 3000 (`PORT` changes it) | API Gateway reaches the container from outside it |
| `HEALTHCHECK` asks `/health` (never touches the database) | A database problem does not get a healthy server restarted. ECS uses the same address in the task definition. `/ready` is for the load check, not the restart check |
| `NODE_ENV=production` is set in the image | A forgotten setting can only make the server stricter: production refuses to start without `TRUSTED_PROXIES` |
| No secret in the image: `.dockerignore` keeps `.env` out | Every secret comes from Secrets Manager when the task starts (root `CLAUDE.md`, Security) |
| `certs/` (the Amazon RDS certificates) and `drizzle/` are copied in | The server can check the database's certificate, and the migration task runs from the image |

Try it on this computer (never push it):

```sh
docker build -t alr-api backend
docker run --rm -p 127.0.0.1:3000:3000 \
  -e NODE_ENV=production -e TRUSTED_PROXIES=1 \
  -e DATABASE_URL=postgres://alr:alr_local_only@host.docker.internal:5433/alr \
  -e COGNITO_USER_POOL_ID=<pool id> -e COGNITO_CLIENT_ID=<client id> alr-api
curl localhost:3000/ready
```

## When the AWS setup around the server changes

A new version of the server goes out through GitHub. A new setting, size or permission goes out through the owner's `cdk deploy` of the `api` stack, and that one is told which image runs now: `-c serverImage=<address>`. It then starts the server, the migration and the nightly clean-up from that same image, and it stops with a message when that value, or one of the certificate, the alarm mailbox and the push application, is missing. The read-only command that prints the address, and what to do when such a deploy fails: [infra/README.md](../../infra/README.md#the-values-of-the-api-stack). The full lines for each place: [aws-setup.md](../../mobile/docs/aws-setup.md) (Preview, "Turning the nightly clean-up on") and [go-live.md](../../mobile/docs/go-live.md#the-values-and-what-happens-when-one-is-forgotten) (production).

## The database link: TLS

The link between the server and RDS is encrypted and checked (OWASP ASVS 12.3, AWS RDS guide "Using SSL with a PostgreSQL DB instance"). Two settings do it, both read by the same code for the server and for every one-off task (`src/database/connection.ts`):

| Setting | Value on AWS | Meaning |
|---|---|---|
| `DATABASE_URL` | `postgres://user@<rds endpoint>:5432/alr`, a plain setting with no password; the password comes separately, as `DATABASE_PASSWORD`, from Secrets Manager. The host must be the real RDS endpoint name, because the certificate is checked against it | Never put `?sslmode=` in it: the pg library would let it beat our setting, so the server refuses it |
| `DATABASE_SSL` | `true` | Required for any database that is not on this computer: without it the server does not start |

What "checked" means: the server trusts only the Amazon RDS certificates kept in `backend/certs/rds-global-bundle.pem` (114 public certificates, no key, including `me-central-1` and `eu-north-1`), turns certificate checking on and never off, and needs TLS 1.2 or newer. `DATABASE_SSL_CA_FILE` can name another file, for a test database with its own certificate.

**Refreshing the bundle** (when AWS announces a new RDS certificate authority, or once a year): download `https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem`, check it holds only `BEGIN CERTIFICATE` blocks (`grep -c PRIVATE` must print 0), replace the file in a pull request and note its SHA-256. The file added on 2026-12-20 has SHA-256 `90a6f1a7978a1b1b096dca6c57511ca48d3b8cf052f8e704baf358f34ea2f21b`. Also on the RDS side, the owner chooses a current certificate authority for the instance and `rds.force_ssl` (on by default for PostgreSQL 15 and newer) stays on; that is part of `infra/`.

Checked on 2026-12-20 on this computer against a throw-away PostgreSQL with its own certificate: no `DATABASE_SSL` is refused, the Amazon bundle refuses a server it does not know (`/ready` answers 503), the right certificate file connects, and `?sslmode=disable` is refused.

## Changing the database on AWS (the migrate task)

The change files in `drizzle/` are applied by a small command inside the same image, not by Drizzle Kit (a developer tool the image does not carry): `node dist/database/migrate.command.js` (`src/database/migrate.command.ts`). On this computer, after `npm run build`, `npm run db:migrate:built` does the same.

| Rule | Why |
|---|---|
| Run it as a **one-off ECS task** (the same image as the server, with its own task definition and secrets, the migration user's) **before** the new server version starts. If it exits with 1, the release stops and the old server keeps running | The database is changed once, by one task, never by each server as it starts |
| Safe to run again: files that have run are skipped. A lock in the database makes two tasks started together take turns | A double click or a retried pipeline cannot build a table twice |
| It reads only the database settings (`DATABASE_URL`, `DATABASE_PASSWORD`, `DATABASE_SSL`, `DATABASE_SSL_CA_FILE`, and the four role settings below), with the same TLS rules as the server | The task needs no Cognito settings, and it never talks to the database unencrypted |
| On AWS it runs as the **migration user** (`alr_owner`), not the server's user, and first uses the master user to make the two users (next section) | The running server then holds no right to build or change anything |
| Exit code 0 prints `The database is up to date.`; 1 prints `Not migrated:` and the reason. The password is never printed | A pipeline can act on the code; people can read the reason in CloudWatch |
| Files are forward-only. Never edit one that has run anywhere; write a new file ([CLAUDE.md](../CLAUDE.md)). A release keeps working with the previous release's code for one version (add first, remove in a later release) | Rolling back means starting the previous image, and the database stays as it is |
| Before each production run, take an RDS snapshot (the deploy workflow does it; by hand: [runbook.md](./runbook.md#2-copy-the-database-before-a-risky-change)) | The only way back from a change that went wrong |

Shape of the run (the release pipeline runs it, or the owner; never an AI tool). The real names are in `infra/` (decisions 0098 and 0101): cluster `alr-<place>-api`, task definition `alr-<place>-migrate` with the container `migrate`, and the network settings are the service's own (public rooms, the server's door, a public address). Without `--overrides` that definition runs the migration:

```sh
aws ecs run-task --cluster alr-<place>-api --task-definition alr-<place>-migrate \
  --launch-type FARGATE --network-configuration <same subnets and security group as the server> \
  --overrides '{"containerOverrides":[{"name":"migrate","command":["node","dist/database/migrate.command.js"]}]}'
aws ecs wait tasks-stopped --cluster alr-<place>-api --tasks <task arn>
# then read the task's exit code: 0 continues the release, anything else stops it
```

The first system admin is made the same way (the migrate task's definition, a different command override), once per database, with `node dist/profiles/first-admin.command.js --email ... --name ... --cognito-id ...`. The seed commands use the same encrypted link and run as the migration user, so they run on AWS too (next section).

## The three database users (least privilege)

**In plain words:** the running server must not be able to change the database's shape or the admin record, so it gets its own user with only row rights. The migrate task makes that user (and the migration user that owns the tables) itself, at every release, so nobody types SQL. Why and what was turned down: [decision 0101](../../mobile/docs/decisions/0101-two-database-users.md).

| User | Made by | Used by | May |
|---|---|---|---|
| `alr_admin` (master) | RDS, with a generated password in Secrets Manager | only the first step of the migrate task | make users and give them rights. Never used by the server |
| `alr_owner` (migration user) | the migrate task | the migrate task and the commands run in it (first admin, content seed, preview seed) | own every table, run the change files, create schemas. It has no other power (no superuser, no new users) |
| `alr_app` (server user) | the migrate task | the running server | `SELECT`, `INSERT`, `UPDATE`, `DELETE` on the tables and `USAGE` on the counters. On `app.audit_log` only `SELECT` and `INSERT`. No `TRUNCATE`, no `CREATE`, no ownership, no grants |

Settings of the migrate task (the first four only when the master user is given; they go together, and the task refuses to run with only some):

| Setting | What it is |
|---|---|
| `DATABASE_ADMIN_USER`, `DATABASE_ADMIN_PASSWORD` | The master user, read from the secret RDS made |
| `DATABASE_APP_USER` | The server user's name (default `alr_app`) |
| `DATABASE_APP_PASSWORD` | The server user's password, from its own secret. At least 20 characters |
| `DATABASE_URL` and `DATABASE_PASSWORD` | The migration user's name and the database's address, and the migration user's password (from its own secret) |

The order in the one task (`src/database/migrate.command.ts`): (1) as the master user, make or update the two users and give them the doors they need (`roles.ts`); (2) as the migration user, set default rights so every new table is open to the server user, apply the change files, then give the server user the four row rights on everything that exists and take the update and delete rights off the admin record (`app-access.ts`, `migrate.ts`). All of it can run again with the same result, under the same lock as the change files. A role with extra powers (superuser, create roles or databases, replication) stops the release.

Changing a password: put the new value in its secret and run the release; step 1 sets it on the user. For the master password, change it in RDS and in its secret together (infra README).

Not touched: any table that an earlier setup made under the master user. Preview's first deploy already used these users, so none is expected; if one ever exists, the owner would have to hand its tables to the migration user first (`ALTER TABLE ... OWNER TO`).

On this computer none of this runs: the practice database has one user that does everything, so daily work is unchanged. The tests prove the rule: `test/database-roles.e2e-spec.ts`, and `TEST_AS_APP_ROLE=1 npm run test:e2e` runs the whole suite as the server user.

## Which command runs where

**In plain words:** every one-off command is a small program of the same image. Some are needed in the live system, some must never run there. The server and the commands know the place from `APP_ENV` ([decision 0100](../../mobile/docs/decisions/0100-sample-data-only-in-preview.md)); a deployed server without it does not start.

| Command (an ECS task command, started with `node`) | Development | Preview | Production | What it does |
|---|---|---|---|---|
| `dist/database/migrate.command.js` | yes | yes | yes | Builds and updates the tables. Makes no member |
| `dist/profiles/first-admin.command.js` | yes | yes | yes | The first system admin, once per database. Refuses while one exists |
| `dist/database/content-seed/content-seed.command.js` | yes | yes | yes | The first public content: real facts, no member; its slugs equal the app's bundled snapshot ([content-api.md](./content-api.md)) |
| `dist/cleanup/cleanup.command.js` | yes | yes | yes | The nightly clean-up (decision 0122). Has its own definition, `alr-<place>-cleanup`, started by a schedule; only reports until the place is switched on |
| `dist/seed/dev-test-updates.command.js` | yes, only with a database on this computer | refuses | refuses | Fake updates for the practice database |
| `dist/seed/preview-seed.command.js` (`npm run seed:preview`) | refuses (a computer is not preview) | yes, but not run (decision 0108) | refuses, with its own message | Sample members, horses, races, wins and updates |

All of them connect the way the server does: encrypted, with the database's certificate checked.

## Order in a new environment

**In plain words:** preview and production start the same way, with the real public content and no made-up data ([decision 0108](../../mobile/docs/decisions/0108-preview-has-no-sample-data.md)). Every AWS click is the owner's.

**Production has its own order,** with every command written out: [go-live.md](../../mobile/docs/go-live.md), steps 24 to 36. There the public content comes before the first admin: the content needs no admin, and the admin's first password lasts only 7 days, so that account waits until the store build is on a phone. The list below is Preview's.

1. Run the migration task.
2. Create the first admin: in the Cognito pool of the place add the user (invite by e-mail), copy its "sub", then run the `first-admin` task with `--email`, `--name` and `--cognito-id`. Sign in once in the app and choose the password.
3. Run the `content-seed` task (the public facts the Home screen needs).
4. Invite the testers (preview) or the review accounts (production, with "Review account" on: [store-review-access.md](../../mobile/docs/store-review-access.md)) from the app: Account, Admin, Members, Invite. In preview the members' area starts empty: a trainer adds their own horses, races and updates, and an owner then sees them.

Each step is safe to repeat.

## The sample data command (not run in any deployed place)

**In plain words:** `seed:preview` can fill a preview database with made-up content. The owner decided on 2026-12-21 not to use it ([decision 0108](../../mobile/docs/decisions/0108-preview-has-no-sample-data.md)), so no task runs it. The command and its tests stay in the code until the owner decides to delete them. It creates no sign-in accounts.

What it adds (all names start with "Sample", e-mails end in `@example.test`, a domain reserved for tests):

| Kind | What |
|---|---|
| Members | Two trainers and two owners, active, who cannot sign in (their account id is not a real Cognito id). No system admin |
| Horses | Four, two for each sample trainer, with breed, colour, parents and year |
| Races | One or two upcoming per horse (4 to 25 days ahead of the day it runs). A rerun moves ones already past to the future |
| Wins | One past win per horse, in the trainers' own record |
| Updates | Six video updates of the first sample trainer (free stock clips, which play in preview but not in production), with likes, two comments and "seen" marks from the sample owners only |

The owner runs it as a one-off task, like the migration (names are placeholders for what `infra/` creates):

```sh
aws ecs run-task --cluster alr-<place>-api --task-definition alr-<place>-migrate \
  --launch-type FARGATE --network-configuration <same as the server> \
  --overrides '{"containerOverrides":[{"name":"migrate","command":["node","dist/seed/preview-seed.command.js"]}]}'
```

Each step is safe to repeat. Checked on 2026-12-20 on this computer, with the built commands: with `APP_ENV` unset, `development` or `production` the command prints why and exits 1 without opening the database; with `preview` it adds the sample data, and a second run adds nothing; `first-admin` still works afterwards. Tests: `test/preview-seed.e2e-spec.ts` and `src/seed/preview-seed.safety.spec.ts`.

## Only the gateway may reach the server (the origin secret)

The server's task sits in the AWS network where only API Gateway's security group may reach it, but one wrong setting there would open it to the internet. So the server also checks a shared secret, a second lock (OWASP API8 and API9).

| Part | What happens |
|---|---|
| Setting | `ORIGIN_SECRET`, 32 characters or more, from Secrets Manager (`alr/<place>/api/origin-secret`). **Production refuses to start without it.** On this computer it stays unset, so nothing changes for daily work |
| The gateway side (`infra/`, built, decision 0098) | API Gateway (CloudFront in front of it later, in production) adds the header `x-origin-secret` with the same value to every call. The value is never written in code or in git |
| The server side | `src/common/origin-secret.ts`, the first thing after the security headers: a call without the right header gets `403 {"statusCode":403,"message":"Forbidden"}`, with nothing to tell a wrong guess from a missing one. Compared as digests with a constant-time check, so the time taken tells nothing |
| The one exception | `/health` asked from inside the container itself (the Docker and ECS health check, which never pass the gateway). From outside, `/health` needs the secret like every other address |
| Changing it | Owner steps in [infra/README.md](../../infra/README.md#the-origin-secret-who-can-read-it-and-how-to-change-it): new value in Secrets Manager, deploy the gateway, restart the service. A few calls may get 403 in between. Note that `apigateway:GET` also shows the value, so that action stays off read-only tools |

The secret is no replacement for sign-in: every address still checks the member's Cognito pass.
