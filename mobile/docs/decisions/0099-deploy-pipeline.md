# 0099 — GitHub deploys the server with a short-lived pass, never with stored keys; the owner still deploys the AWS setup

**State:** Accepted (lead's choice under the owner's standing instruction, 2026-12-20)   **Date:** 2026-12-20

**Updated 2026-12-20 by [0101](./0101-two-database-users.md):** the one-off task the role may run is now the migration's own definition, `alr-<place>-migrate`, not a run of the server's. The role may still hand to ECS only roles named `alr-<place>-api-...`, which includes the migration's two.

**In plain words:** GitHub can put a new version of our server on AWS and, in production, copy the database first and delete such copies later. It can do nothing else there. It proves who it is with a token that lives minutes, AWS gives it a pass that lasts at most one hour, and the pass only fits one repository, one workflow, the `main` branch and one place (preview or production). Changing the AWS setup itself (`cdk deploy`) stays with the owner. Production also waits for the owner's approval in GitHub.

## What we decided

- **GitHub OIDC, no stored keys** (root rule, [decision 0035](./0035-aws-only.md)). Each account gets an identity provider for `token.actions.githubusercontent.com` and one role, `alr-<place>-github-deploy`, in the `pipeline` stack. The sign-in follows [GitHub's OIDC guide](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws) and [AWS's condition keys for OIDC](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_iam-condition-keys.html#condition-keys-wif).
- **The trust is exact, with no wildcard.** The role is assumed only when all four hold: the audience is `sts.amazonaws.com`; the subject is `repo:scottii333@145848529/al-leith-racing@1402966785:environment:<place>` (this repository uses GitHub's immutable subject, which carries the owner and repository ids; the first run on 2026-12-21 was refused with the plain form); the repository's GitHub id is ours (a deleted and re-created repository of the same name would not match); and the workflow is `deploy-backend.yml` on `refs/heads/main`. The session lasts at most 1 hour.
- **What the role may do** (all limited to the names of its own place, `alr-<place>-...`): log in to and push images to the server's image store; read and add a numbered copy of the server's task definition (AWS cannot narrow these two to one name, nothing more); run the one-off migrate task on its own cluster; update and watch its own service; hand the server's own roles to ECS tasks and to nothing else; in production only, copy the database (`alr-production-predeploy-...`) before a migration, and tag those copies only (added 2026-12-25: the database hands its tags to each copy, and [AWS checks `rds:AddTagsToResource`](https://docs.aws.amazon.com/service-authorization/latest/reference/list_rds.html) as part of making one); and, in production only, list that database's copies and delete those named `alr-production-predeploy-...` (added 2026-12-26: the privacy policy keeps backups 14 days and AWS never deletes a copy made this way). AWS limits that delete by the name only: the 14 days are in the workflow's script, so a changed workflow could delete such a copy of any age. Automatic and hand-made copies are out of its reach. It has no CloudFormation, no secrets, no IAM changes, no admin policy.
- **`cdk deploy` stays an owner action.** A role that can run CloudFormation can create or delete anything in the account, so it would be an administrator reachable from GitHub. Making infrastructure changes by hand-run `cdk deploy` after reading `cdk diff` is slower and is what the owner chose to learn from (root `CLAUDE.md`).
- **The image is the only thing CI changes.** The deploy copies the live task definition, changes the image, registers it, runs the migration with it, and moves the service. Everything else about the server stays as the owner deployed it.
- **Preview deploys itself, production never does.** Preview on a push to `main`, once the repository variable `PREVIEW_DEPLOY_ENABLED` is `true`. Production only by a manual run, behind the GitHub Environment `production` with the owner as required reviewer and `PRODUCTION_DEPLOY_ENABLED`. Both Environments allow only `main`. A run for an older commit is allowed only when that commit is on `main`.
- **Actions are pinned by their commit id**, not a version tag, so a moved tag cannot change what runs. Versions checked on each action's releases on 2026-12-20: `actions/checkout` v7.0.1 (2026-07-20), `aws-actions/configure-aws-credentials` v6.3.3 (2026-12-15), `aws-actions/amazon-ecr-login` v2.2.1 (2026-12-11). Dependabot proposes updates to them.
- **The GitHub settings are the real lock (added 2026-12-20, security review).** The trust rule cannot tell a reviewed change from an unreviewed one, so required reviewers on `production`, a protected `main`, code owners for the workflow, Docker and infra files (`.github/CODEOWNERS`) and pinned actions in every workflow, the check workflows included, are kept as an owner checklist in [deploy-flow.md](../deploy-flow.md). Dependabot also watches the Docker file now.
- **No automatic app builds.** `eas build`, `eas submit` and `eas update` keep needing the owner's yes ([releasing.md](../releasing.md)).

## Pros (what we gain)

- No AWS key exists to leak or rotate. A stolen GitHub token is worthless to AWS after minutes.
- A mistake or a takeover of GitHub can at worst deploy another build of our server and delete the deploy's own database copies. It cannot change the AWS setup or reach the automatic backups, and production still waits for the owner.
- The deploy is the same every time, runs the migration first and stops when it fails, and keeps a database copy before every production migration, removing its own old ones.
- Preview and production are different accounts with different roles: preview's pass is useless in production.

## Cons and risks (what it costs)

- **Drift from `cdk deploy`:** the image moves outside CloudFormation. So a later `cdk deploy` of the `api` stack must be told which image runs, and stops when it is not (`serverImage`, [0098](./0098-server-as-code.md), 2026-12-25).
- The role names must match what the `api` stack makes (`alr-<place>-api` for the image store, cluster, service and task family; roles named `alr-<place>-api-...`). A test pins the names on this side; the `api` stack uses the same helper (`deployNames`).
- Two statements use `*` because AWS offers no narrower target: the login token for the image store, and reading or registering a task definition. cdk-nag reports the wildcards; the one suppression names this decision.
- GitHub's repository id is written in `infra/lib/config/deploy-names.ts`. If the repository is moved to another owner or re-created, trust fails (safely) until the id and name are updated and the stack is deployed again.
- The workflow reads the migration result from the task's exit code; the reason is in the task's CloudWatch log, which the role cannot read. The owner looks it up in the console.
- The role can delete the copies named `alr-production-predeploy-...` at any age. A deploy does not run on a timetable, so the weekly check by hand is what keeps every copy under 14 days ([runbook](../../../backend/docs/runbook.md#2-copy-the-database-before-a-risky-change)). A delete that fails only warns, because tidying must not stop a release.

## Other options we turned down, and why

- **A stored AWS key in GitHub secrets:** works until someone copies it; against the root rule.
- **A CI role that runs `cdk deploy`:** faster, but an administrator reachable from GitHub, and the owner wants to press each infrastructure change.
- **One role for preview and production:** a single mistake would reach live data; they are separate accounts on purpose.
- **Trusting any branch or any workflow of the repository:** a pull request branch could then get AWS access.
- **A separate read-only role:** nothing in CI needs one yet; the deploy role's reads are part of its own work. Add one when a check of the live place runs on a schedule.
- **Deleting old copies on a schedule instead:** it would also cover weeks without a deploy, but it needs one more job that may delete backups. Add it if deleting by hand is ever forgotten.

## Reconsider when

A second developer joins (add reviewers and branch rules), the server moves off ECS, or the owner wants infrastructure deploys from CI (then only with a role limited to one stack, a protected Environment and `cdk diff` shown first).

## What the first real run taught (2026-12-21)

- GitHub treats Environment names without regard to letter case, so preview uses the Environment `Preview` that Vercel made; production needs a name Vercel does not use.
- The role's ECR statement needs `ecr:BatchGetImage` as well, because `docker push` reads the manifest at the end (pull request #545). It is still limited to the one repository.
