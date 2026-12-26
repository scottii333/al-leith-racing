# Al Leith Racing infra

**In plain words:** this folder is the AWS setup written as code, so the network, database, sign-in, file storage and server can be rebuilt the same way every time instead of being clicked together by hand. It uses the AWS Cloud Development Kit (CDK). The owner presses every deploy button; nothing here runs on its own.

**State (2026-12-23):** the network, data (database), auth and media stacks are built (see below); the pipeline stack (the GitHub deploy role) is built too; the api stack (the server) has its container, secrets and permissions and API Gateway in front (parts 1 to 3); CloudFront with the production firewall comes later. Preview has all six stacks deployed (since 2026-12-21, record in `mobile/docs/aws-setup.md`); production has a project since 2026-12-25 with nothing in it yet (steps: `mobile/docs/go-live.md`).

## The three places

| Place | AWS account | Region | What it is for |
|---|---|---|---|
| `development` | "Al Leith Racing Development" (exists, set up by hand) | Stockholm (`eu-north-1`) | Daily work with fake data. The server and database run on the Mac. It stays hand-made: its set of stacks exists only so the tests cover it and is not deployed. |
| `preview` | its own new project | Stockholm (`eu-north-1`) on the credits, [decision 0104](../mobile/docs/decisions/0104-preview-in-stockholm-on-the-credits.md) | Testers on TestFlight and Google Play testing. No sample data ([decision 0108](../mobile/docs/decisions/0108-preview-has-no-sample-data.md)). |
| `production` | its own new project | Stockholm (`eu-north-1`), [decision 0115](../mobile/docs/decisions/0115-production-in-stockholm.md) | The live app. It starts as small as preview ([decision 0121](../mobile/docs/decisions/0121-production-starts-small.md)), with 14 days of backups and deletion protection. CloudFront and a web firewall are planned, not built yet (see "Not built yet"). |

Three accounts means three separate keys, databases, sign-in pools and bills: a tester can never touch live data. Account numbers are never written in the repository: they are given when the command runs.

## Commands

Needs Node.js 26. Run these inside `infra/`.

| Command | What it does |
|---|---|
| `npm ci` | Installs the exact tools in `package-lock.json` (once, and after each pull). |
| `npm run check` | Types, code rules, formatting and the tests. Run before every commit. |
| `ALR_ACCOUNT_ID=123456789012 npm run synth:all` | Builds the CloudFormation files for all three places with a made-up account number and runs the AWS security rules. Needs no AWS login and creates nothing. |
| `ALR_ACCOUNT_ID=<number> npx cdk synth -c env=preview -c serverImage=bootstrap -c apiCertificateArn=none -c alarmEmail=none -c pushApnsApplicationArn=none` | The same for one place; the files land in `cdk.out/` (ignored by git). |

Where the values come from: `-c env=<place>` or `ALR_ENV`; `-c account=<12 digits>` or `ALR_ACCOUNT_ID`; `-c region=<region>` or `ALR_REGION` (each place has a default region). A missing or wrong value stops the build with a plain message.

`cdk deploy`, `cdk bootstrap` and `cdk destroy` are run by the owner only, from their own terminal, after reading `cdk diff`. Every `cdk` command for preview needs `ALR_ENV=preview` and the account number, for example `ALR_ENV=preview ALR_ACCOUNT_ID=<account number> npx cdk bootstrap aws://<account number>/eu-north-1 --profile al-leith-racing-preview`.

## What is in the stacks so far

| Stack | What it makes | Cost |
|---|---|---|
| `auth` | The Cognito sign-in pool and the phone app's client, a copy of the hand-made development ones: email sign-in, no sign-up (the system admin invites), 12-character password, SRP only, 15-minute pass, 30-day refresh pass that rotates, a pass that reads only its own email and changes only the unused language field, the two invite and code emails from `mobile/docs/emails/`. Production has deletion protection. Prints the pool id, client id and pool ARN. | Free up to 10,000 active people a month |
| `media` | A private S3 bucket (`alr-<place>-media-<account>`) for update, horse and member photos and videos: no public access, S3 encryption, HTTPS only, half-sent uploads removed after one day; production keeps old versions 14 days and keeps the bucket if the stack goes. Plus a log bucket (`...-media-logs-...`) that deletes logs after 90 days. Prints the bucket name and ARN. | Pennies per GB a month; cents for logs |
| `pipeline` | The GitHub sign-in provider and one deploy role per place (`alr-<place>-github-deploy`): GitHub Actions may push the server image, run the database migration and move the server to the new image; in production it may also copy the database and delete those copies. It cannot run CloudFormation or change any other AWS part. Prints the role address `DeployRoleArn` (a public value). | Free |

Files reach the phone by short-lived S3 links from our server, so there is no CloudFront for files yet (decision 0096). Emails use Cognito's own sender (about 50 a day) until the SES address exists: it will be set up in Stockholm, the same region as the pool (decision 0115). Why and the differences from the hand-made pool: `mobile/docs/decisions/0095-sign-in-pool-as-code.md`.

## What each part checks

- **Tags:** every resource gets `Project`, `Environment` and `ManagedBy`, so the bill shows which place it belongs to.
- **Security rules (cdk-nag, AWS Solutions pack):** every build fails when a resource breaks a rule, for example a bucket without TLS. An exception needs a reason of at least 30 characters, next to the resource, listed in the pull request (see `CLAUDE.md`).
- **Deletion protection:** all `production` stacks cannot be deleted by accident.
- **Tests:** the loader refuses a wrong place, account or region; the app builds six stacks per place in the right account and region; the deploy role trusts only this repository, this workflow on `main` and its own place's GitHub Environment, with no wildcard and no way to change AWS itself; the security rules really fail the build and an exception without a reason is refused; the sign-in pool and the bucket keep every lock (no sign-up, SRP only, no client secret, no public access, HTTPS only) in all three places.

## The network stack (`alr-<place>-network`)

A private network with two zones. Each zone has a public room (for the server) and an isolated room (for the database) with no route to the internet. There is no NAT Gateway (about 33 US dollars a month each); the free S3 shortcut is the only endpoint. Two doors (security groups): the server's door may only go out to HTTPS and to the database; the database's door lets in only the server, on port 5432, and lets nothing out. Refused traffic is logged. Cost: about 0, under 1 a month for the log. Why and the options we turned down: `mobile/docs/decisions/0094-network-and-database-as-code.md`.

## The data stack (`alr-<place>-data`)

One PostgreSQL 18 database on Amazon RDS, in the isolated rooms of the network, with no public address and only the server's door allowed in (port 5432). The disk is encrypted with our own key, TLS is required, and the password is made by AWS into Secrets Manager (`alr/<place>/database/master`) and never read or printed by us. Backups: development 1 day, preview 1 (the Free plan refuses more, see decision 0094), production 14. Production only: deletion protection and kept on delete. No place pays for a second copy yet (decision 0121).

| Place | Server size | Cost a month (Stockholm prices, 2026-12-23) |
|---|---|---|
| development (not deployed) | db.t4g.micro, 20 GB | about 14 |
| preview | db.t4g.micro, 20 GB | about 14 |
| production | db.t4g.micro, 20 GB | about 14 |

Production starts with the same size as preview; when to grow, and what each step costs, is in decision 0121. Older reasoning: decisions 0094 and 0098. Server size, disk, backup days and the second copy are the lines `databaseSize`, `databaseStorageGb`, `databaseBackupDays` and `databaseMultiZone` in `lib/config/environments.ts`.

## The pipeline stack (`alr-<place>-pipeline`)

**In plain words:** GitHub proves who it is with a token that lives minutes; AWS trades it for a pass that lasts at most one hour. The role only fits this repository, the workflow `.github/workflows/deploy-backend.yml` on `main`, and the GitHub Environment named like the place (`preview` or `production`). There is no stored AWS key and no wildcard in the trust. Why and the options we turned down: `mobile/docs/decisions/0099-deploy-pipeline.md`. The whole deploy order for the owner: `mobile/docs/deploy-flow.md`.

- **What the role may do:** log in to and push to the server's image store, read and register a task definition, run the one-off migrate task, update its own service, hand the server's own roles to ECS (and nothing else), and in production copy the database before a migration, put the database's own tags on that copy, list that database's copies and delete those named `alr-production-predeploy-...`. The workflow deletes one only when it is older than 14 days, but AWS limits the delete by the name only, not by age. Automatic and hand-made copies are out of its reach. It has no CloudFormation, secrets or IAM changes: `cdk deploy` stays the owner's.
- **Names the `api` stack must use** (one helper, `deployNames()` in `lib/config/deploy-names.ts`, so the two stacks cannot drift): the image store, ECS cluster, service and task definition family are all `alr-<place>-api`; the roles the server runs as start with `alr-<place>-api-`; the database is `alr-<place>-database`. The server's container is the first one in the task definition. The image is built for the amd64 processor (GitHub's runner), so the task must not ask for ARM. The pipeline copies the live definition with each new image, outside this code; so every deploy of the `api` stack is told which image runs now (`serverImage`, see "The values of the api stack").
- **What the owner does:** deploy this stack with the others (order in `deploy-flow.md`), copy the `DeployRoleArn` output into the GitHub Environment variable `AWS_DEPLOY_ROLE_ARN` of the same place, and create the Environments.
- The development place has the same stack so the tests cover it, but nothing is deployed there.

## The api stack (`alr-<place>-api`), part 1: the server

**In plain words:** the server as a small always-on container on AWS Fargate, with its image store, logs, its secrets and the exact permissions it needs, plus a separate one-off task that changes the database (decision 0101) and a small nightly clean-up (decision 0122). API Gateway in front of it is part 2 and the alarms are part 3 (both below). Why, the cost, and the choice to run in the public rooms with no NAT Gateway: `mobile/docs/decisions/0098-server-as-code.md`.

- **What it makes:** the image store (`alr-<place>-api`, tags cannot be reused, scanned on push, last 30 kept); an ECS cluster and service of the same name; three task definitions (x86, 0.25 core, 512 MB each, all from the image named by `serverImage`): the server (`alr-<place>-api`, one container called `api`, with its own health check) and the one-off migration (`alr-<place>-migrate`, one container called `migrate`, command `node dist/database/migrate.command.js`) and the nightly clean-up (`alr-<place>-cleanup`, below); log groups `/alr/<place>/api`, `/alr/<place>/migrate` and `/alr/<place>/cleanup`; a private name (Cloud Map) the gateway will find the server by; four secrets, all made by Secrets Manager itself: `alr/<place>/api/origin-secret`, `alr/<place>/api/openai-key` (made with a throwaway value; the owner puts the real OpenAI key in by hand, decision 0111), and the two database passwords `alr/<place>/database/server` (the user the running server connects as) and `alr/<place>/database/owner` (the user that owns the tables and runs the changes), the last two encrypted with the database's own key; and seven roles: `alr-<place>-api-task` and `alr-<place>-api-execution` for the server, `alr-<place>-api-migrate-task` (no permission at all) and `alr-<place>-api-migrate-execution` for the migration, and three for the clean-up.
- **The nightly clean-up (`lib/stacks/cleanup-task.ts`, decision 0122; in Preview since 2026-12-25, where it only reports; production not deployed yet):** EventBridge Scheduler starts the newest copy of `alr-<place>-cleanup` at 23:40 UTC (03:40 in the UAE). It may list the names in the media bucket. Only when `cleanUpDeletes` is `true` for the place in `lib/config/environments.ts` may it also delete the members' files and forget phones at SNS; today it is `true` for production only (owner, 2026-12-26), so Preview and development only report. Roles: `alr-<place>-api-cleanup-task`, `alr-<place>-api-cleanup-execution`, and `alr-<place>-cleanup-schedule`, which may start this task and nothing else. The switch travels with the schedule, so turning it on needs only `cdk deploy`.
- **Copies:** 1 to 2 in all three places, one more when the CPU stays above 60 percent (`serverTasks` in `lib/config/environments.ts`). A failed new version rolls back by itself.
- **What the server may do (the task role):** read, write and delete files in `updates/`, `horses/` and `profiles/` of the media bucket, read and write (never delete) the public team and wins photos in `content/trainers/`, `content/wins/` and `content/wins-news/`, and list those six prefixes; create, delete, disable and sign out a member in its own Cognito pool. **Only when the owner passes `-c pushApnsApplicationArn=<the application's address>`** (decision 0110): create an endpoint on that one Apple push application, and publish to and delete the endpoints under it (SNS checked the application's address for a publish to one phone, in Preview on 2026-12-25, so the role names that address beside the phones' ones); the server also gets the setting `PUSH_APNS_APPLICATION_ARN`. The address holds the account number, so it is never written in the repository; a wrong account, region or kind of address stops the build. With `none` the server has no push permission at all. No database, key or secret permission. The start-up role may only pull this image, write to this log group, read the origin secret, the OpenAI key and the server user's password, and open the database key for the latter (`kms:Decrypt`, only for that secret and only through Secrets Manager). The migration's start-up role may read the three database passwords (master, owner, server) and open the key for those three, and nothing in S3 or Cognito.
- **Settings it gets:** `NODE_ENV=production`, `APP_ENV` (the place's own name, decision 0100), `DATABASE_SSL=true`, `TRUSTED_PROXIES=1`, the region, the pool and client ids, the bucket name (public values); `DATABASE_URL` is the address of the server's own database user with no password in it (a plain setting); `DATABASE_PASSWORD` (the server user's secret) and `ORIGIN_SECRET` come from Secrets Manager, never from plain settings. The migration gets the owner's address, the master user's name and the server user's name as plain settings, and `DATABASE_PASSWORD` (owner), `DATABASE_APP_PASSWORD` (server user) and `DATABASE_ADMIN_PASSWORD` (the `password` field of the secret RDS made, read when the task starts, so no copy can go stale) as secrets. The running server never has the owner's or the master's password.
- **Where it runs:** the public rooms with a public address, because there is no NAT Gateway; its door has no inbound rule from the internet, only from API Gateway's connection.
- **The migration:** a run of the `alr-<place>-migrate` definition (the deploy workflow makes a new copy of it for each image, as it does for the server's, and runs it). It first makes the two database users from the master user, then applies the change files as the owner (decision 0101, `backend/docs/deploy.md`). The first system admin and the seed commands are runs of the same definition with another command, for example `node dist/profiles/first-admin.command.js --email ... --name ... --cognito-id ...`, container name `migrate`.
- **Database passwords:** the two new passwords are set on the database users at every migration, so changing a password is: put the new value in its secret, then run the deploy (or the migration task) once; the server picks it up when its tasks restart (a deploy restarts them). The master password is changed in RDS and the secret `alr/<place>/database/master` together; the migration reads it fresh each time, and nothing else holds a copy.
- **First deploy:** `cdk deploy alr-<place>-api -c withServer=false` (no service yet; the mailbox and the push application are given here too, or `none`), the owner pushes a first image tagged `bootstrap` and runs the migration by hand, then `cdk deploy alr-<place>-api -c serverImage=bootstrap` with the other three values makes the service and the copies start; from then on the deploy workflow does the images. Steps for the owner: `mobile/docs/aws-setup.md` for preview, `mobile/docs/go-live.md` for production, which also says what each `-c` value does when it is forgotten and why the first deploy of each production stack uses `--no-rollback`.
- **API Gateway (part 2, `lib/stacks/api-gateway.ts`):** one HTTP API (IPv4 and IPv6) with a catch-all route for everything that needs a sign-in, plus five named routes for the addresses open to everyone (`GET /health`, `GET /ready`, `GET /content`, `POST /devices`, `POST /devices/unregister`), each with its own small cap (`/ready` 1 a second because it asks the database, `/health` 2, the other three 5 in preview and 20 in production, in `gatewayThrottle` of the config), a private connection (VPC link) with its own door (nothing in, out only to the server on port 3000), the origin secret added as the header `x-origin-secret` from Secrets Manager, a cap of 20 calls a second in preview (50 in production), and an access log `/alr/<place>/api-gateway` with no headers or bodies. With `-c apiCertificateArn=<ACM certificate>` it also serves our own address (`apiDomain` in the config) and switches the AWS-made one off; the owner points the DNS name at the output `ApiDomainTarget`. **AWS WAF cannot be attached to an HTTP API**, so the production firewall comes with CloudFront later (decision 0098, see "Not built yet"). Outputs: `ApiUrl` (the AWS-made address, for testing).
- **Alarms (part 3, `lib/stacks/api-alarms.ts`):** the topic `alr-<place>-alarms` and eleven alarms: the nightly clean-up not finished for two days (it also mails once after the first deploy, until the first run), no server copy reporting, server CPU and memory, gateway 5xx and slow calls, database CPU, memory and disk, and two of the server's log lines: "Cognito did not ..." (a removed member whose access Cognito did not end) and "Storage did not delete ..." (a deleted member's files that stayed in S3). Mail goes to the address given with `-c alarmEmail=<address>` (not in the code); the owner confirms the subscription mail. About 1.10 a month. No budget in code: the owner makes it by hand first (decision 0098).
- **Outputs:** the image store address, cluster, service, task family, the public room ids and the server's door id (all public values).

| Place | Cost a month (Stockholm prices, 2026-12-23) |
|---|---|
| development (not deployed) | about 17 |
| preview, 1 copy | about 17 |
| production, 1 copy | about 17 |

API Gateway adds 1.06 per million calls and a log group (cents); the eleven alarms at most 1.10 a month; the clean-up itself about 2 cents.

With the database, alarms, photos and logs: preview about 34, production about 35, before the production firewall (later).

## The values of the api stack

`cdk diff`, `cdk deploy` and `cdk synth` of the `api` stack stop with a message when one of these is missing or empty. The other stacks need none of them, so always name the stack: a command without a name builds all of them, and asks for these values too.

| Value | What to give |
|---|---|
| `-c serverImage=...` | The full address of the image the server runs now. `bootstrap` only while the place has no server yet. Not asked with `-c withServer=false` |
| `-c apiCertificateArn=...` | The certificate of our own address, in the place's own account and Region. Not asked with `-c withServer=false` |
| `-c alarmEmail=...` | The mailbox that gets the alarms, written the same way as last time |
| `-c pushApnsApplicationArn=...` | The Apple push application in SNS |

**The word `none`** leaves one of the last three out on purpose: `-c alarmEmail=none`. In a place that has the part, it takes the part away. A forgotten value used to do that without a word, so now only `none` does.

**Read the image that runs now** (it changes nothing; do it right before the deploy, while no **Deploy backend** run is busy on GitHub, and start none until the deploy is done):

```sh
IMAGE=$(aws ecs describe-task-definition --query 'taskDefinition.containerDefinitions[0].image' --output text \
  --task-definition "$(aws ecs describe-services --cluster alr-<place>-api --services alr-<place>-api --query 'services[0].taskDefinition' --output text)")
echo "$IMAGE"
```

It ends with `alr-<place>-api:` and the commit that runs. Then give `-c serverImage=${IMAGE:?}`. An image of another place or account is refused.

**Why:** GitHub brings each new image outside this code. CloudFormation compares the new files with the ones of its own last deploy and does not see GitHub's change. So a deploy that changes the server's definition starts the server, the migration and the clean-up from the image named here. The store keeps the last 30 images, so an old one can be gone, and then the new server cannot start.

**What you see:** when the image differs from the one in the last `cdk deploy`, the diff shows it in the task definitions, and the server restarts once on the same image, the new copy before the old one stops.

**If such a deploy fails,** CloudFormation goes back to its own last files, and so to the image named there, not to the one that ran. Run **Deploy backend** once for the commit that ran before, and check that it is green. When that old image is no longer kept, going back fails too and the stack says `UPDATE_ROLLBACK_FAILED`: [AWS's guide](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-updating-stacks-continueupdaterollback.html) says how to finish it, before any next deploy.

## Not built yet: CloudFront and the web firewall

The root rules promise a web firewall (WAF) on production. It is **not built**: AWS WAF cannot be attached to an HTTP API, so it needs CloudFront in front of the gateway (a web ACL in US East with AWS's common rules and a rate rule for each address, then the origin secret is added there too, and the server's `TRUSTED_PROXIES` becomes 2). It is the next pull request for production and must be done before real traffic. The setting `edgeProtection` that used to say "production gets it" was removed on 2026-12-20, because nothing read it and a switch that silently does nothing hides the gap. Until then production has the gateway's caps (one for everyone, a smaller one for each open address) and the server's own limit for each person.

## The origin secret: who can read it, and how to change it

The gateway adds the secret `alr/<place>/api/origin-secret` as the header `x-origin-secret` to every call, and the server refuses a call without it. CloudFormation writes the value into the gateway's connection settings while deploying, so **anyone allowed `apigateway:GET` on the API can read it** (`aws apigatewayv2 get-integration`), even though they never get `secretsmanager:GetSecretValue`. Rules that follow:

- Never give `apigateway:GET` (nor `AmazonAPIGatewayAdministrator`, `ReadOnlyAccess` or `ViewOnlyAccess`, which include it) to a role or tool that must not see secrets: the AI tools' read-only profile, a monitoring tool, a helper. Use a custom read-only policy that leaves it out, or deny it on `arn:aws:apigateway:*::/apis/*/integrations/*`.
- The first lock is the server's security group (only the gateway's private connection may come in); the secret is the second lock. If the group's rule ever changes, the secret is the only lock left, so the test of that rule must stay.
- The cdk-nag exception `AwsSolutions-SMG4` (no automatic rotation) stays because rotation is a manual job with a short downtime, written below, not because rotation is unneeded.

**Changing the secret (owner steps, no automation; do it in a quiet hour, and also after anyone who could read the API's settings leaves).** Between steps 3 and 4 the server refuses every call (`403`), so the app does not work for a few minutes: do step 4 at once. For `<place>` use `preview` or `production`:

1. Put a new random value into the secret, without printing it: `aws secretsmanager put-secret-value --secret-id alr/<place>/api/origin-secret --secret-string "$(aws secretsmanager get-random-password --password-length 48 --exclude-punctuation --query RandomPassword --output text)"`.
2. Read the diff: `npx cdk diff -c env=<place> alr-<place>-api -c originSecretRound=<n>` with the values of the last deploy and the image that runs now ("The values of the api stack"), where `<n>` is a whole number one higher than last time (the first rotation uses `2`). The diff should show only the gateway connection's description changing, and the image if GitHub deployed since the last `cdk deploy`. CloudFormation reads a secret again only when the resource changes, and the round number is that change.
3. `npx cdk deploy -c env=<place> alr-<place>-api -c originSecretRound=<n>` (with the same values as in step 2). The gateway now sends the new value.
4. Restart the server so it reads the new value: `aws ecs update-service --cluster alr-<place>-api --service alr-<place>-api --force-new-deployment`, then `aws ecs wait services-stable ...` with the same names.
5. Check: `https://<our own address>/content` answers 200 (the AWS-made `ApiUrl` is switched off once we have our own). Write the date and the round number in the PR or issue where you track it, and use the next number next time.
6. If calls keep failing with 403 after step 4, deploy again with the same round number plus one: it makes CloudFormation read the secret again.

## Choices, with pros and cons

| Choice | Good | Cost |
|---|---|---|
| CDK in TypeScript (decision 0035) | Same language as the server and the app; the compiler and tests catch mistakes before AWS does | One more tool to learn; CDK releases often, so Dependabot proposes updates weekly |
| cdk-nag 3 with the AWS Solutions pack | AWS's own security rules run on every build, for free | It can be strict; every exception has to be explained |
| Vitest, not Jest | Same as `backend/`; runs TypeScript directly | CDK's own examples use Jest, so a few online snippets need a small change |
| `tsx` runs the app, no build step | No compiled files to keep in sync | A fresh synth starts a second slower than compiled code (not noticeable) |
| No NAT Gateway, no interface endpoints (decisions 0094 and 0098) | Saves about 33 US dollars a month per place and about 9 per endpoint per zone (about 80 for the five a private server would need) | The server sits in a public room and is protected by its security group and a secret header, so those are tested |
| Secrets Manager for the database passwords (master, owner, server user) | AWS fills and reads them itself; nobody sees them; the running server holds only its own user's password | About 0.40 a month more per secret than SSM; no automatic rotation yet (changing one is a documented hand step) |

## Versions (checked 2026-12-20 on the npm registry)

`aws-cdk-lib` 2.279.0 (2026-12-11), `aws-cdk` 2.1151.0 (2026-12-16), `constructs` 10.8.1, `cdk-nag` 3.1.0 (2026-11-20), `vitest` 5.1.2 (2026-12-16), `typescript` 6.0.3, `oxlint` 1.98.0, `prettier` 3.10.3, `tsx` 4.23.16. TypeScript stays on 6 like `backend/`; TypeScript 7 (2026-12-17) is left for a later joint move.

## Next

The `api` stack still lacks, for production, CloudFront with the firewall (see "Not built yet"). The deploy workflow (`.github/workflows/deploy-backend.yml`) runs for preview (switched on 2026-12-21); for production it does nothing until the owner sets the GitHub variables in `mobile/docs/deploy-flow.md`. Each pull request updates `mobile/docs/aws-setup.md` with what the owner clicks or runs.
