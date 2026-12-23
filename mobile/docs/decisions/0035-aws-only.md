# 0035 — AWS only: the whole backend runs on Amazon's AWS, no Supabase

**State:** Accepted (approved by the project owner, 2026-11-12). Partly built: Cognito sign-in in development and our API on this computer; step 6 done 2026-12-16 (Supabase removed, pull requests for issue #128). Updated 2026-12-08: the server's front door is API Gateway (the lean setup), not a load balancer, until traffic needs one. Updated 2026-12-14: the owner sets up the development account by hand in the AWS console, step by step, and the CDK starts with preview and production. Replaces [0002](./0002-backend-provider.md), and the Supabase parts of [0008](./0008-realtime.md), [0012](./0012-nestjs-api-on-aws.md), [0017](./0017-profiles-roles-and-dev-admin.md), [0019](./0019-ai-tools.md) and [0028](./0028-real-sign-in.md).   **Date:** 2026-11-12

**Update 2026-12-23, region:** production now runs in Stockholm, not in the UAE ([0115](./0115-production-in-stockholm.md)). Where this page says the UAE for production, 0115 wins.

**Update 2026-12-23:** Preview was deployed on 2026-12-21. Some choices below have changed: the database is a small RDS PostgreSQL, not Aurora Serverless ([0094](./0094-network-and-database-as-code.md), [0098](./0098-server-as-code.md)); secrets are kept in Secrets Manager ([0101](./0101-two-database-users.md), [0111](./0111-openai-key-in-secrets-manager.md)); photos and videos use short-lived S3 links with no CloudFront yet ([0096](./0096-media-bucket-as-code.md)). CloudFront and WAF for production are not written yet.

**In plain words:** everything behind the app (sign-in, our server, the database, photos and videos, live updates, notifications, email) now comes from one company: Amazon Web Services (AWS). We no longer use Supabase. The phone app and the website still never touch the database: they talk to our own NestJS server, which runs on AWS. Until the switch is built, the sign-in practice copy on this computer still uses the local Supabase, only for development.

## What we decided

| What the app needs | AWS service | What it does for us |
|---|---|---|
| Sign-in | **Amazon Cognito** (user pool) | Email and password. Open sign-up is **off**: the system admin invites each person. The role (trainer, owner, system admin), the trainer link and the name go into the sign-in pass through a small "pre token generation" function, as the Supabase hook did. Face ID or fingerprint stays on the phone ([0013](./0013-sign-in-and-biometrics.md)). |
| Our server (NestJS API) | **Amazon ECS on AWS Fargate**, reached through **Amazon API Gateway** (HTTP API) | Runs our server in a container that is always on. No slow first request. Starts with one small task; more are added when needed. API Gateway is the front door and is paid per request, not per hour (see "The front door" below). |
| Database | **Amazon RDS for PostgreSQL** | Still Postgres, so the tables we designed (profiles, roles, trainers) carry over. Not reachable from the internet: only our server can reach it. Automatic backups. |
| Photos and videos | **Amazon S3** (private) + **Amazon CloudFront** | Files are locked. Our server hands out short-lived signed links, so only members see them. The phone uploads straight to S3 with a one-time link from our server. |
| Video for phones | **AWS Elemental MediaConvert** (later) | Turns a video into versions that play smoothly on mobile data (HLS). Not at the start: short update clips are shrunk on the phone and served as MP4 first. |
| Live updates | **AWS AppSync Events** | Live channels. Our server publishes (a new update, a "seen by", a race result) and the app listens while the screen is open. Works the same with one or many server tasks ([0008](./0008-realtime.md)). |
| Push notifications | **Amazon SNS** (mobile push) | Our server sends through SNS to Apple (APNs) and Google (FCM). Every phone notification passes through Apple or Google, whichever company we use. The app keeps using `expo-notifications` to ask permission and get the phone's address. |
| Email (invites, password reset) | **Amazon SES** | Sends Cognito's and our server's emails. |
| Secrets | **SSM Parameter Store** (SecureString), Secrets Manager only where rotation is needed | Database password and other keys. Never in the repository, never in an app. |
| Protection | **AWS WAF** (production) | Blocks floods of requests and known attacks before they reach our server. |
| Watching | **Amazon CloudWatch** | Logs, alarms when something breaks. |
| Setup written as code | **AWS CDK** (TypeScript) | The whole AWS setup lives in the repository, can be rebuilt and reviewed like any code. |
| Separate environments | Separate **AWS accounts** for development, preview and production | Real and fake data never mix, and each has its own keys. |
| Region | **Middle East (UAE), `me-central-1`** for production; development in Stockholm (`eu-north-1`) for now ([0054](./0054-aws-development-in-stockholm.md)) | Data stays in the UAE. Before creating anything, check each service above is offered there; if one is not, use the nearest region (Middle East, Bahrain, `me-south-1`) for that service only. |

**Stays as it is (not backend):** Expo and EAS build the app and send it to the App Store and Google Play. GitHub Actions runs our checks and will reach AWS without stored keys (OIDC). The website stays on Vercel for now.

## The front door: lean first, load balancer later (owner's choice, 2026-12-08)

**In plain words:** every request from a phone needs a front door before it reaches our server. A load balancer is the usual door, but it is paid every hour even when nobody uses the app. API Gateway does the same job for us and is paid per request, which at our size is cents.

How a request travels: the phone calls **our own address** (for example `api.al-leithracing.com`, the exact name is chosen when `infra/` is built) → **CloudFront**, with **AWS WAF** on production → **API Gateway** (HTTP API) → a private link (VPC link, which finds the server with **AWS Cloud Map**) → our server on **Fargate**.

| Setup | Front door | Production cost for 20 to 50 people |
|---|---|---|
| **Lean (chosen)** | API Gateway, with WAF on CloudFront in front of it | About $42 a month |
| Standard (later, only if needed) | Application Load Balancer, with WAF on it | About $70 a month (the load balancer is paid every hour, plus two more public addresses) |

Prices from the cost estimate in [environments.md](../environments.md), read 2026-12-07.

**Rules that keep the later move easy and safe:**
- The app always calls our own address, never an address AWS made. Then the front door can change without a new app in the stores.
- CloudFront adds a secret header, and our server refuses any request without it, so nobody can skip the firewall by calling API Gateway directly. The secret lives in SSM Parameter Store.
- AWS requires the WAF rules for CloudFront to be created in US East (N. Virginia). They hold rules only, no member data.

**Move to a load balancer when** (CloudWatch alarms watch each one):
- traffic stays above about 23 million requests a month, where the load balancer becomes the cheaper door;
- the server needs many copies, each checked on its own;
- a request must run longer than 30 seconds, API Gateway's limit. Photos and videos go straight to S3, so they do not count.

**How the move is done:** one change to the CDK code adds the load balancer next to API Gateway, our address is pointed at it, and API Gateway is removed once all is well. The server code and the app do not change.

**Keeping the cost down with Fargate:**
- One small task to start, more only when the numbers say so.
- **No NAT Gateway** (an hourly charge that is easy to miss): reach AWS services through VPC endpoints or another design chosen when `backend/` is built.
- WAF only on production. Everywhere, our server also limits how often one person may call it (rate limits inside NestJS), which costs nothing.
- A small RDS PostgreSQL for production. Development and preview use **Aurora Serverless v2**, which pauses when nobody uses it (it takes about 15 seconds to wake, so never for live).
- **SSM Parameter Store** (SecureString, free standard tier) for secrets first; Secrets Manager only where automatic password rotation is needed.
- Videos start as MP4 shrunk on the phone; MediaConvert is added when longer videos need it.
- A cost estimate in the AWS Pricing Calculator and a monthly **budget alarm** before anything is created.

## Who sets it up: the owner, step by step (owner's choice, 2026-12-14)

**In plain words:** the owner makes every AWS change with their own clicks in the AWS console, to learn how AWS works. Claude is the guide and the checker, never the one who changes AWS.

How each step goes:
1. Claude explains one small step: what the AWS part is, why we need it, what each setting means, and what it costs.
2. The owner does it in the console (development: project "Al Leith Racing Development", region `eu-north-1`, decision [0054](./0054-aws-development-in-stockholm.md)) and says "done".
3. Claude checks with read-only commands (describe, list, get) and reports what matches and what does not.
4. The settings are written down in `mobile/docs/aws-setup.md`, so the next person can repeat them.

Claude never creates, changes or deletes anything in AWS, and never reads secret values. If the sign-in to AWS has expired, the owner runs `aws login --profile al-leith-racing-dev`.

**Development by hand, preview and production as code.** The rule above (everything set up as code with the CDK) changes for the development account only:

| Account | How it is set up | Why |
|---|---|---|
| Development | By hand in the console, by the owner | Learning AWS by doing it. Development holds only fake data, so a mistake costs little. |
| Preview and production | As code with the AWS CDK (`infra/`), copied from the settings in `aws-setup.md` | Production must be exact, reviewed in a pull request, and easy to rebuild or roll back. |

- **Pros:** the owner learns each part of AWS; nothing is built that the owner has not seen; mistakes stay in the development account.
- **Cons:** clicks are not reviewed in a pull request, and development can drift from what the CDK later builds. To limit this, every setting goes into `aws-setup.md` in the same step, and the CDK for preview and production is written from that record. Development may be moved into the CDK later if drift becomes a problem.

## The switch, in order (each step is its own pull request, each asked first)
1. These docs and rules (this decision).
2. The AWS accounts for Midline Investment (the owner creates or grants access). Note: joining an AWS Organization ends the new-account Free Tier credits at once, so plan when to do it.
3. The development account, set up by hand by the owner (see above): Cognito first (user pool created 2026-12-14, issue #127), then the database, S3, AppSync Events and SNS. `infra/` with the AWS CDK follows for preview and production.
4. The app's sign-in moves from Supabase to Cognito inside `src/lib/auth`, with amazon-cognito-identity-js version 10 ([0057](./0057-cognito-sign-in-library.md)). Two screens are added: "Set a new password" after an invite, and "Forgot password".
5. `backend/` (NestJS on Fargate): the data the app now keeps on the phone (updates, races, horses, who watched) moves to the server.
6. Then the `supabase/` folder, the Supabase package and the Supabase AI tools are removed. **Done 2026-12-16** (pull requests for issue #128).

## Pros (what we gain)
- One company, one bill, one place for security settings and access rules.
- The data stays in the UAE.
- Every part can grow with the club, and AWS meets the usual security and compliance standards.
- Our server was already going to run on AWS ([0012](./0012-nestjs-api-on-aws.md)), so the extra delay and settings of a second company go away.
- Cognito is free up to 10,000 active people a month, and SNS up to one million notifications a month (AWS pricing pages, checked 2026-11-12).

## Cons and risks (what it costs)
- **A monthly bill even with few users:** the database and the Fargate task (with its public address) run day and night.
- **More parts to set up and look after** than one Supabase project: this is our DevOps work now.
- **Development is no longer all on this computer.** The database still runs here (Postgres in Docker), but Cognito has no official local copy, so development signs in against a Cognito pool in the **development AWS account**, with practice accounts and fake data only.
- **Work already done is redone:** the sign-in code (`src/lib/auth`), the Supabase sign-in hook and the seed move to Cognito and RDS.
- Database "row-level security" in Supabase's style goes away. Who may do what is enforced in our server and tested carefully, and the server's database user has only the rights it needs.

## Other options we turned down, and why
- **Keep Supabase behind our server ([0012](./0012-nestjs-api-on-aws.md)):** works, but two companies, two bills and data outside AWS. The owner chose AWS only.
- **AWS Lambda instead of Fargate:** cheaper with very few users, but a slow first request after a quiet time and a different way of writing the server. The owner chose Fargate.
- **Amazon Pinpoint for push:** AWS ended its support on 2026-10-30.
- **Expo's push service:** free and simple, but outside AWS. SNS is also free at our size.
- **DynamoDB instead of Postgres:** free up to 25 GB, but our data is linked (trainers, horses, races, updates, views), which Postgres handles better.

## Reconsider when
Costs grow past the budget alarm, a needed service is not offered in the UAE region, or the club grows enough that the server needs a different setup.
