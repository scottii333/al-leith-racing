# Infra (the AWS setup as code) — Rules

Rules for `infra/`. The root `CLAUDE.md` applies too; security rules only ever get stricter here. Why AWS and why this shape: `mobile/docs/decisions/0035-aws-only.md` and `0054`. What gets built next is tracked in issue #324.

## What this is

The AWS CDK app that describes everything we run on AWS (network, database, sign-in, files, the server) as TypeScript, one set per place: `development`, `preview` and `production`. The development account is made by hand (root `CLAUDE.md`), so its set exists only so the config and tests cover it for the later move to the UAE (decision 0054); nothing is deployed to it from here. **Today:** the network, data, auth, media and pipeline stacks are built; the api stack has the server's container, secrets, permissions and API Gateway and alarms. Nothing costs money yet. Each stack gets its resources in its own small pull request.

## Who changes AWS

**The owner makes every AWS change** (root `CLAUDE.md`). So here Claude writes and checks code, and never runs `cdk deploy`, `cdk bootstrap`, `cdk destroy` or any `aws ... create/update/delete`. Allowed: `npm run check`, `cdk synth`, and `cdk diff` only without credentials. The owner runs the first deploy from their own terminal and Claude then checks the result with read-only commands.

## The stack (do not swap a piece without asking the owner)

| Piece | Tool | Rule |
|---|---|---|
| Infrastructure as code | AWS CDK v2 (`aws-cdk-lib`, the `aws-cdk` tool through `npx`), TypeScript, ESM | Versions pinned exactly in `package.json`; Dependabot proposes the update, and `aws-cdk-lib`, `aws-cdk` and `cdk-nag` move together. |
| Running the app | `tsx` (`cdk.json`: `npx tsx bin/infra.ts`) | No build step and no compiled files in git. |
| Security rules | `cdk-nag` 3, pack `AwsSolutionsChecks` | Runs on every synth and fails the build. See "Exceptions" below. |
| Tests | Vitest | The same test tool as `backend/`, so the two TypeScript projects work alike; it runs TypeScript as it is, with no extra setup. |
| Code checks | oxlint, Prettier, TypeScript strict | `npm run check` must pass before every commit. |

## Where things go

- `bin/infra.ts`: the only entry point. It reads the place and builds the app.
- `lib/config/`: the three places and what differs between them (`environments.ts`), and the loader that reads and checks the place, account number and region (`load-config.ts`).
- `lib/stacks/`: one file per stack (`network`, `data`, `auth`, `media`, `api`, `pipeline`), all built on `AlrStack`, which sets the stack name `alr-<place>-<part>`, the account and region, and deletion protection.
- `lib/aspects/`: rules that apply to every resource: the standard tags and the security checks.
- `lib/app.ts`: puts the stacks and the rules together. Tests build the app from here.
- `test/`: `*.spec.ts`.
- The data stack reads the network's rooms and database door through `DataStackProps` (see `lib/app.ts`). Everything that differs per place (size, disk, backup days, second copy) is in `lib/config/environments.ts`.
- Tests build one place with `templateOf(place, part)` from `test/helpers.ts` and assert on the template (no NAT, no public database door, encryption, backups).
- A resource goes in the stack that owns its part. A setting that differs between places goes in `lib/config/environments.ts`, never in an `if` on a name inside a stack.

## Rules

- **No real account number, secret or key in the repository, ever.** The account comes from `ALR_ACCOUNT_ID` or `-c account=...`, the region from `ALR_REGION` or `-c region=...`, the place from `ALR_ENV` or `-c env=...`. CI uses AWS's documented example number `123456789012`. `cdk.context.json` is ignored by git because it can hold looked-up account facts.
- **Secrets are never created or read here.** A password or key lives in Secrets Manager (what this code uses) or SSM Parameter Store and the code refers to it by name. A stack never prints a secret in an output.
- **The origin secret is readable with `apigateway:GET`** (CloudFormation writes it into the gateway's connection). Never grant that action to a read-only role or tool; the steps to change the secret are in `README.md`.
- **Least privilege.** Every role and policy lists the exact actions and the exact resources. `*` is a reason to stop and ask.
- **No NAT Gateway** unless the owner decides it (cost, decision 0035). Cost of every new resource goes in the pull request, in plain words.
- **Data is kept.** A database or bucket in `production` has deletion protection on and a retention policy; `config.keepDataOnDelete` is the one switch for it.
- **Every resource is tagged** `Project`, `Environment`, `ManagedBy` (done once, in `lib/aspects/standard-tags.ts`).
- **Deployed settings come from the config, not from a file.** Development never holds deployed keys; the three places are three separate AWS accounts.

## Exceptions to a security rule (cdk-nag)

A rule is only switched off through `suppress(construct, { id, reason })` in `lib/aspects/security-checks.ts`:

1. Next to the one resource it is about, never on a whole stack or the app.
2. The reason is at least 30 characters, in plain words, and says why it is safe here and not only what the rule is (the code refuses a short one).
3. The exact rule or finding id is used (`AwsSolutions-IAM5[Action::s3:*]`), not a wider one, when the rule gives one.
4. The pull request lists every new exception under its own heading, so the owner reads each one. `/security-review` is run before merging.

## The deploy pipeline

GitHub Actions reaches AWS only through the `pipeline` stack's OIDC role (decision 0099): no stored key, trust limited to this repository, `deploy-backend.yml` on `main` and the place's GitHub Environment, one hour at most. **Never give that role CloudFormation, IAM, secrets or a `*` action**: `cdk deploy` stays an owner action. The names it may touch come from `lib/config/deploy-names.ts` (the server's family and the migration's own, `alr-<place>-migrate`, the only one it may run); the `api` stack must use the same helper. Workflows pin every action by its commit id (the check workflows too), grant `id-token: write` only to the deploy job, and are checked with `actionlint`. The GitHub settings that guard the role (reviewers, protected `main`, `.github/CODEOWNERS`) are in `mobile/docs/deploy-flow.md`.

## Daily work

`README.md` has the commands. In short: `npm ci`, `npm run check`, and `npm run synth:all` (with `ALR_ACCOUNT_ID` set to the example number) before a pull request. The CI workflow `.github/workflows/infra-check.yml` runs the same.

## Comments and docs

- A code comment is at most 2 sentences, says why, in plain words. No commented-out code.
- When a stack gets resources, update `README.md`, `mobile/docs/aws-setup.md` (what the owner clicks or runs), `mobile/docs/environments.md` and the decision record in the same pull request.
