# 0098 — Our server is written as code: a small Fargate container, in the public rooms with its own door, no NAT Gateway and no private-link endpoints

**State:** Accepted. All three parts are built, 2026-12-20: part 1 (the server itself), part 2 (API Gateway in front) and part 3 (alarms). Nothing is deployed.   **Date:** 2026-12-20

**Update 2026-12-23:** Preview was deployed on 2026-12-21, so "Nothing is deployed" is old. The server has since been given two more permissions: sending push through Amazon SNS ([0110](./0110-real-push-in-preview-iphone-first.md)) and reading the OpenAI key ([0111](./0111-openai-key-in-secrets-manager.md)).

**Updated 2026-12-24 by [0121](./0121-production-starts-small.md):** production starts with 1 to 2 server copies, one `db.t4g.micro` database and half the calls a second at the front door, so the sizes, limits and costs of production below are the old plan.

**Updated 2026-12-20 by [0101](./0101-two-database-users.md):** the database address secret (`database-url`) is gone: the server gets its own database user's address as a plain setting (no password) and its password as a secret, and the migration has its own task definition `alr-<place>-migrate` with its own roles. Where a row below says otherwise, 0101 wins.

**Updated 2026-12-25, the image:** a `cdk deploy` of this stack is now told which image runs (`-c serverImage=...`) and stops without it. Before, it named the first image (`bootstrap`) every time, so a deploy that changed the server's definition put that old image back, and the store keeps only the last 30. The rows "Image in the stack" and "The image lives outside CloudFormation" below say what holds now.

**Updated 2026-12-25, nothing is left out by accident:** the certificate, the alarm mailbox and the push application are values of each `cdk deploy` too. One that is missing or empty now stops the build; the word `none` leaves the part out on purpose. Before, a forgotten value took the part away without a word. The list: [infra/README.md](../../../infra/README.md#the-values-of-the-api-stack).

**In plain words:** the server (our NestJS API) now has its place in `infra/` (the `api` stack): an image store, a small always-on container on AWS Fargate, its logs, the two secrets it needs, and the exact permissions it may use. The owner deploys it with `cdk deploy`; GitHub only puts new versions of the server image on it ([0099](./0099-deploy-pipeline.md)). The server runs in the network's public rooms with a public address so it can reach AWS without a NAT Gateway; its door lets in nobody but API Gateway's connection , and the server also checks a secret header.

## What we decided

| Part | Choice | Why |
|---|---|---|
| Image store | One ECR repository per place, `alr-<place>-api`, tags that cannot be reused, scan on every push, only the last 30 images kept | A running version can never be replaced silently by pushing the same tag again; old images do not pile up. |
| Where it runs | One ECS cluster `alr-<place>-api` with one service of the same name; the server is the first and only container | The names come from `deployNames()` so the GitHub deploy role can be limited to them ([0099](./0099-deploy-pipeline.md)). |
| Size | 0.25 core and 512 MB per copy, on **x86** (Intel/AMD). Preview 1 to 2 copies, production 2 to 4, one more copy when the CPU stays above 60 percent | The GitHub runner builds an amd64 image, so the task must be x86. ARM would save about 20 percent (about 2 US dollars a month per copy) but needs the workflow to build for arm64 (an ARM runner). The image already supports it (the base image is multi-platform); moving later is one word in `api-stack.ts` plus the workflow. |
| Image in the stack | The three task definitions hold the image given with `-c serverImage=...`: the one that runs now, read with one read-only command ([infra/README.md](../../../infra/README.md#the-values-of-the-api-stack)), or `bootstrap`, the first image the owner pushes by hand. Between two `cdk deploy`s the deploy workflow copies the live definition, swaps the image, and moves the service | The server, the migration and the clean-up all stay on the running version. CloudFormation cannot see GitHub's change by itself: it [compares with its own last template](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/stacks.html). Turned down: letting the code look the image up in AWS (the build would then need an AWS login, also on GitHub), and running the workflow after each deploy (members use an old server until it is done, and it is easily forgotten). |
| Database address | A second secret, `alr/<place>/api/database-url`, that CloudFormation fills from the generated database password and the database's address while deploying. ECS hands it to the server as `DATABASE_URL` when a task starts | The server (`backend/`) reads one address, not separate parts. Nobody types, reads or prints the password. The database password is made of letters, digits and `- . _` only (a data-stack change), so it can sit inside a web address without escaping. |
| Origin secret | A secret made by Secrets Manager itself, `alr/<place>/api/origin-secret`, given to the server as `ORIGIN_SECRET` (part 2 gives the same value to API Gateway, which adds it as the header `x-origin-secret`) | A second lock: the server answers 403 to anyone who did not come through the gateway (`backend/docs/deploy.md`). |
| Permissions of the running server (the "task role") | Media bucket: read, write and delete files only in `updates/`, `horses/` and `profiles/`; read and write (never delete) the public team and wins photos in `content/trainers/`, `content/wins/` and `content/wins-news/`; list only those six prefixes. Cognito: create, delete, disable and sign out a member, only in this place's pool. Nothing else (no database, key or secret permission) | These are exactly the calls the server code makes (`media-storage.ts`, `member-accounts.ts`). |
| Permissions at start-up (the "execution role") | Pull the image from this repository, write logs to this log group, read the two secrets above | This is the role ECS uses to start the task; the server's own code never reads a secret. |
| Database changes | No second task definition: the migration runs as a run of the server's own definition with another start command (`node dist/database/migrate.command.js`), the way the deploy workflow does it | One definition, one set of settings; nothing to keep in step. |
| Live scaling | CPU target 60 percent, copies added after 1 minute and removed after 5 | Cheap and enough for a members-only app. |
| Safe deploys | A failed new version rolls back by itself (deployment circuit breaker); never fewer healthy copies than wanted while changing | A bad image never takes the server down. |
| How API Gateway finds it | A private name (AWS Cloud Map) with the task's address and port, registered by ECS | API Gateway's private connection looks the server up by this name. About 0.60 a month. |
| Logs | CloudWatch log group `/alr/<place>/api`, kept 14, 30 or 90 days; production keeps it if the stack is deleted | Same as the other stacks. |
| First deploy | `cdk deploy ... -c withServer=false` makes the image store, roles, secrets and task definition but no service. The owner pushes a first image tagged `bootstrap`, runs the database migration by hand from the definition, then `cdk deploy` again (without the switch) makes the service | A service whose image does not exist cannot become healthy, so CloudFormation would roll the whole stack back. Making the service only after the image exists avoids that, and avoids changing a running service later just to start it. |

## How the server reaches AWS with no NAT Gateway (the question of private rooms)

The task has to pull its image from ECR, write logs to CloudWatch, read two secrets from Secrets Manager and call Cognito. With no NAT Gateway there are two ways to do it:

| Choice | Monthly cost (UAE prices, AWS price list 2026-12-20) | Security |
|---|---|---|
| **A. The task runs in the public rooms with its own public address (chosen)** | A public address costs 0.005 an hour, **3.65 per copy**: 3.65 in preview, 7.30 in production | The address alone gives nothing: the server's door (security group) has **no inbound rule from the internet at all**. Only API Gateway's private connection may come in , and the server checks a secret header on top. Outbound is limited to HTTPS and the database. A test fails if an inbound rule from `0.0.0.0/0` ever appears. |
| B. The task runs in private rooms, with private-link endpoints for ECR (two), CloudWatch Logs, Secrets Manager and Cognito | 5 endpoints at 0.0121 an hour in each of 2 zones is **about 88**, plus traffic, plus a new set of private rooms | The server has no address on the internet at all. A mistake in the door could not expose it. |

**Chosen: A.** B is about 80 US dollars a month more in production than A, which is as much as the whole rest of the server (about 33). A mistake that exposes the task needs two failures at once (the door and the origin secret), and both are covered by tests and by the rule that every change is read in a pull request before the owner deploys. The lead's earlier preference for private rooms in production was weighed against this cost and not followed; the change is small if the club grows (new private rooms in the network stack, five endpoints, `assignPublicIp` off), and it is the first thing to reconsider if a security review asks for it. This also follows decision [0094](./0094-network-and-database-as-code.md), which already chose public rooms for the server.

## Cost, in plain words (US dollars a month, from AWS's own price list for the UAE, 2026-12-20)

| Part | Preview | Production |
|---|---|---|
| Server copies (Fargate x86, 0.25 core and 0.5 GB: 11.72 each; 1 copy and 2 copies) | 11.72 | 23.44 |
| Public addresses (3.65 each) | 3.65 | 7.30 |
| Two secrets (0.40 each) | 0.80 | 0.80 |
| Private name (hosted zone 0.50, 0.10 per copy) | 0.60 | 0.70 |
| Logs, images | under 1 | under 1 |
| **This stack** | **about 17** | **about 33** |
| The database (decision 0094; production now db.t4g.small with a second copy) | about 18 | about 70 |
| **Total so far** | **about 35** | **about 103** |

API Gateway adds 1.22 per million requests (cents for us). CloudFront and the web firewall for production come later (see "Not in part 1"). Each extra copy when busy costs about 15. The earlier planning figure of 42 to 58 for production assumed a smaller database and no second copy (decision 0035).

## Production database size (the lead's choice, 2026-12-20)

`databaseSize` for production moves from `medium` to **`small`** (db.t4g.small with a second copy in the other zone: about 70 instead of about 126). Two gigabytes of memory is enough for tens of members; one word in `lib/config/environments.ts` moves it up again (the server restarts for a few minutes). Also in the data stack: the generated password avoids characters that need escaping in a web address (see the table above); not deployed yet, so nothing is replaced.

## Pros (what we gain)

- The same server in every place, reviewed in a pull request, with a deploy that cannot change anything but its image.
- The server can touch exactly six folders of one bucket (delete in three of them) and four Cognito steps of one pool, and nothing else.
- No secret in the code, in a setting, or in a log; the server's password address is made by CloudFormation.
- Cheap: no load balancer, no NAT Gateway, no endpoints.

## Cons and risks (what it costs)

- **The server has an internet address.** Mitigations are listed above; this is the main risk of choice A.
- **The image lives outside CloudFormation.** Every `cdk deploy` of this stack needs the running image, and restarts the server once when GitHub changed the image since the last one. If such a deploy fails, CloudFormation goes back to the image of its own last deploy, so the deploy workflow must run once more.
- ~~The database address secret copies the database password.~~ Gone with decision 0101: nothing is copied any more.
- **The first deploy has several steps** (`mobile/docs/aws-setup.md`) because an image has to exist before the server can start.
- Fargate's default limits in the UAE are low (6 cores); fine for 2 to 4 small copies.

## Other options we turned down, and why

- **Private rooms plus five endpoints (B above):** about 80 a month more for a protection we already have twice over.
- **A NAT Gateway:** about 33 a month per place ([0094](./0094-network-and-database-as-code.md)).
- **A load balancer instead of API Gateway:** about 16 a month plus traffic; API Gateway is enough ([0035](./0035-aws-only.md)).
- **Separate database parts in the server's settings** (host, user, password): cleaner, but needs a backend change; the composed address secret needs none. Worth doing if the secret copy ever becomes a problem.
- **Container Insights** (per-task metrics): bills every metric; plain CPU and memory metrics are free. Suppressed with a reason next to the cluster.
- **ARM (Graviton) now:** see the size row.
- **A second task definition for the migration:** first turned down (one definition, nothing to keep in step); built after all in decision 0101, because the migration now needs the owner's and the master's passwords, which the running server must not hold.

## Part 2: the front door (API Gateway)

| Part | Choice | Why |
|---|---|---|
| Kind | API Gateway **HTTP API** (not the REST kind), dual-stack (IPv4 and IPv6), one catch-all route `$default` | Cheapest (1.22 per million calls in the UAE, nothing per hour) and enough: every address of our server is passed on unchanged. |
| Path to the server | A VPC link (a private connection) in the public rooms, with its own door: nothing in, out only to the server on port 3000. The server's door gets exactly one inbound rule: from that connection's door | This is the one rule the server door has; a test fails if any rule from the internet appears. |
| Finding the server | The private name from part 1 (Cloud Map, address and port) | The task's address changes at every start. |
| Origin secret | API Gateway overwrites the header `x-origin-secret` on every call with the secret's value, which CloudFormation reads from Secrets Manager while deploying | Nobody types or reads it; the server refuses any call without it. The value is visible to anyone allowed `apigateway:GET` on the API (they can read the connection's settings), so that action is kept off read-only roles and tools; how to change it is in `infra/README.md`. |
| Limits | A cap for everyone together: preview 20 calls a second (burst 40), production 100 (burst 200). The addresses open to everyone are named routes with their own caps: `GET /ready` 1 a second (it asks the database), `GET /health` 2, `GET /content`, `POST /devices` and `POST /devices/unregister` 5 in preview and 40 in production; everything else falls to the catch-all route. Our server also limits each person | Cheap protection against a flood: one visitor can no longer use up the whole cap with the public addresses. It still cannot tell one visitor from another, so production's per-address limit (the firewall) comes with CloudFront. |
| Access log | `/alr/<place>/api-gateway`, kept 14, 30 or 90 days, in production also when the stack is deleted (only a log whose own first deploy failed is removed, so the next try is not blocked; [`RetainExceptOnCreate`](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-attribute-deletionpolicy.html), 2026-12-25); request id, address, time, method, route, status, size, delay. No headers, query strings or bodies | Troubleshooting and probing without passes or personal data in the log. |
| Own address | Optional: `cdk deploy -c apiCertificateArn=<ACM certificate>` makes `api-preview.al-leithracing.com` or `api.al-leithracing.com` (TLS 1.2 or newer, dual-stack) and switches the AWS-made address off. The owner then points the DNS name at the output `ApiDomainTarget` | The app must call our own address, never an AWS-made one (decision 0035). The certificate and DNS are the owner's steps (deploy plan A5). |

Exceptions (`AwsSolutions-APIG4`, "no authorizer on the route", on the catch-all and on each of the four open routes): the server checks the Cognito pass on every private address and leaves these four open on purpose, so a gateway check would block the public pages.

**AWS WAF cannot be attached to an HTTP API** (AWS's WAF guide covers REST APIs only). Production's firewall therefore comes with CloudFront in front, as decision 0035 planned (a web ACL in US East, N. Virginia, with AWS's managed common rules and a per-address rate rule), in a later pull request; until then production has the gateway's cap and the server's own limits. A REST API with a network load balancer would take a regional firewall but costs about 16 a month more and changes the shape of everything in this record. When CloudFront is added in front, `TRUSTED_PROXIES` becomes 2 in the server's settings, because two servers add their address.

**Cost of part 2:** about 0 (1.22 per million calls; a log group under 1 a month; the VPC link has no hourly charge).

## Part 3: alarms

One SNS topic per place, `alr-<place>-alarms`, with ten alarms (CloudWatch charges 0.10 a month each, about 1 in all, plus 0.30 for each of the two custom numbers):

| Alarm | Fires when | Why |
|---|---|---|
| `NoServerRunning` | No server copy has reported its CPU for 5 minutes in a row | ECS sends the number every minute while a copy runs; the plain metrics have no "running count" (that needs Container Insights, which bills every metric) |
| `ServerCpuHigh`, `ServerMemoryHigh` | Above 85 percent for 15 minutes | The copies are at their most or too small |
| `GatewayServerErrors` | 5 or more server errors (5xx) in 5 minutes | Something is broken; also fires when no copy answers |
| `GatewaySlow` | The slowest 5 percent of calls take over 3 seconds for 15 minutes | Users feel it before anything fails |
| `DatabaseBusy`, `DatabaseLowMemory`, `DatabaseLowDisk` | CPU above 80 percent, memory under 100 MB, or under 10 percent of the starting disk free, for 15 minutes | Move up a size, or look for a slow query |
| `CognitoStepFailed` | The server wrote "Cognito did not ..." (it could not disable or sign out a removed member) | An admin must do it by hand in the user pool; the server's database check already refuses the person |
| `StorageStepFailed` | The server wrote "Storage did not delete ..." (a deleted member's files stayed in S3; added 2026-12-20, security review) | An admin removes the files named in that log line by hand; the member's account is already gone, so the files are only left-over data |

**Fix 2026-12-22:** `NoServerRunning` first used the default "at or above 0" test, which is always true when a number arrives, so it stayed in alarm in Preview with a running server and a real outage would have changed nothing (no mail). It now uses "below 0" with missing numbers counted as breaching, so only five silent minutes raise it.

- **Mail:** the address is given at deploy time (`-c alarmEmail=<address>`), never written in the code. With `alarmEmail=none` the topic exists and the owner subscribes in the console. Either way the owner must confirm the subscription from the mail AWS sends.
- **The topic** only accepts calls over TLS, and only CloudWatch alarms of this place and account may publish to it. It is not encrypted with our own key: it carries alarm names and numbers, and CloudWatch cannot use the AWS-made SNS key (one cdk-nag exception, `AwsSolutions-SNS2`, with this reason).
- **No budget in code.** A budget alarm per account is the owner's first step before anything is created (deploy plan A4); the budget service's support in the UAE region as code is unverified, and the first two budgets are free by hand.

## Not yet built

- CloudFront and the production firewall (see part 2). The config setting `edgeProtection` was removed on 2026-12-20: nothing read it, and a setting that does nothing hides the gap. It returns together with the code that uses it.

## Reconsider when

The club or its risk grows enough that a private server is worth about 80 a month; the image or the migration takes more than 512 MB or 30 seconds; the deploy workflow is moved to ARM runners; or a backend change lets the server read its database settings in parts.
