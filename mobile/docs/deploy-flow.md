# The deploy flow: how a change reaches testers and the stores

**In plain words:** this page says, in order, how the server and the app get from this computer to real phones, who presses which button, and how testers and the store reviewers are kept away from live data. Each step is made by the owner, one small step at a time.

**State (2026-12-21):** preview is switched on and has deployed once by GitHub (image, migration, service, health check all passed; the three tries are in [aws-setup.md](./aws-setup.md), step 17). Production is not set up yet. The AWS setup (`infra/`) has the network, database, sign-in, files, server and the GitHub sign-in role as code. Why it is built this way: [decision 0099](./decisions/0099-deploy-pipeline.md). The three places: [environments.md](./environments.md). The AWS clicks: [aws-setup.md](./aws-setup.md).

## The three places, and why they never mix

| Place | AWS account | Who uses it | Data |
|---|---|---|---|
| Development | "Al Leith Racing Development" (hand-made) | The owner and Claude, daily | Fake data. The server and database run on this computer. |
| Preview | Its own project, Stockholm for now ([decision 0104](./decisions/0104-preview-in-stockholm-on-the-credits.md)) | Testers on TestFlight and Google Play testing | The public content only, no sample data ([decision 0108](./decisions/0108-preview-has-no-sample-data.md)) |
| Production | Its own project, Stockholm ([decision 0115](./decisions/0115-production-in-stockholm.md)) | Everyone, from the stores | Real data |

Each place has its own AWS account, so its own keys, database, sign-in pool, photo bucket and bill. A tester signs in to the preview pool; the production server only accepts passes from the production pool, so a tester pass is refused there. The preview app is a separate app on the phone (`com.alleithracing.app.preview`, named "Al Leith Preview") that only knows the preview server ([decision 0093](./decisions/0093-app-builds-per-environment.md)).

## Who presses what

| What | Who | How |
|---|---|---|
| Make or change anything in AWS (`cdk bootstrap`, `cdk deploy`, console clicks) | The owner, from their own terminal or the AWS console | Claude explains each step and then checks with read-only commands |
| Put a new version of the server on AWS | GitHub Actions, the workflow `deploy-backend.yml` | Preview: by itself after a change to `backend/` reaches `main`, once switched on. Production: only by hand, and only after the owner approves it in GitHub |
| Build the app and send it to TestFlight, Google Play or the stores | The owner says yes to each one, then `eas build` and `eas submit` run | Never automatic. No workflow starts an app build ([releasing.md](./releasing.md)) |
| Quick fixes to words, images and screens | `eas update` after the owner's yes | Same rule |

**Why the deploy workflow cannot change AWS itself:** the role GitHub gets can send the server image, run the database migration and move the server to the new image. It cannot create or delete anything else (no network, no database, no sign-in pool, no keys, no CloudFormation). If the GitHub account were ever taken over, the worst it could do is put another version of our server on, and for production that still waits for the owner's approval. `cdk deploy` stays with the owner for that reason.

## The order, from nothing to live

Each step is small, and the owner says "done" before the next one.

0. **Make the preview project first, on the credits (decision 0104).** In AWS Settings: Project, Create project, "Al Leith Racing Preview" (it lands in Stockholm), then a monthly cost budget with several alarms. Done 2026-12-20. Steps 3 to 8 below then run for preview.
1. **Make the production project** the same way ([decision 0115](./decisions/0115-production-in-stockholm.md)): "Al Leith Racing Production", check that its Region is Stockholm, then a monthly cost budget with email alerts. Do **not** press "Activate advanced features": it cannot be undone and removes every spend limit.
2. **Upgrade to the Paid plan, only just before production's `data` stack** (AWS Settings, Billing, Upgrade; needs a card). It covers every project of the company at once, Midline Hub too, and cannot be undone. Then set production's **spend limit to 100 US dollars** (Billing, Cost by project, Spend limit). When the limit is reached AWS stops the live app.
3. **Bootstrap the AWS tool once per account** (`npx cdk bootstrap`), from the owner's terminal.
4. **Deploy the stacks in this order**, preview first, each with `cdk diff` read first and `cdk deploy` run by the owner: `network`, `data`, `auth`, `media`, `api`, `pipeline`. The `pipeline` stack makes the GitHub sign-in provider and the deploy role; its output `DeployRoleArn` is a public address, not a secret. Claude checks each stack read-only afterwards.
5. **Create the first system admin** in the preview pool (as on 2026-12-14), and the one-off database setup. Then run the public content task. Preview and production both get the public content and no sample data ([decision 0108](./decisions/0108-preview-has-no-sample-data.md), which updates [0100](./decisions/0100-sample-data-only-in-preview.md)); the steps are in [backend deploy.md](../../backend/docs/deploy.md#order-in-a-new-environment).
6. **Tell GitHub about the preview place** (Settings, Environments, no keys anywhere):
   - Use the Environment `Preview` that already exists (GitHub ignores letter case in Environment names, so a lowercase `preview` cannot be made next to Vercel's). It was left without a branch limit on purpose, so Vercel is not affected.
   - In it, add three **variables** (not secrets): `AWS_REGION` (`eu-north-1` for both), `AWS_DEPLOY_ROLE_ARN` (the `DeployRoleArn` output) and, when the server has its address, `API_HEALTH_URL` (the server's `/health` address, so the deploy checks it answers).
   - In Settings, Secrets and variables, Actions, Variables (the repository ones), add `PREVIEW_DEPLOY_ENABLED` = `true`. This is the switch: delete it or set it to anything else and preview deploys stop.
7. **Run the first preview deploy by hand** (Actions, Deploy backend, Run workflow, preview) and watch it. From then on, every change to `backend/` that reaches `main` deploys to preview by itself.
8. **Build the preview app** (`eas build --profile preview`, after the owner's yes) and send it to TestFlight and the Google Play internal testing track for testers.
9. **Repeat steps 3 to 5 for production** once preview has passed the full phone check. Before the first production deploy choose the database size and Multi-AZ ([decision 0094](./decisions/0094-network-and-database-as-code.md)).
10. **Protect production in GitHub.** Create the Environment `production`: "Required reviewers" = the owner, deployment branches = `main` only, same three variables (production values). Add the repository variable `PRODUCTION_DEPLOY_ENABLED` = `true` only when ready to go live.
11. **Deploy production by hand** (Run workflow, production, and, to ship exactly what was tested in preview, that commit's full id). The run waits for the owner's approval in GitHub, copies the live database first (a snapshot named `alr-production-predeploy-...`), runs the migration, then moves the server. If the migration fails, the server is not touched.
12. **Reset the development data** ([issue #377](./decisions/0054-aws-development-in-stockholm.md)) and confirm no development address is in the preview or production Expo settings.
13. **Build and submit the store app** (`eas build --profile production`, `eas submit`), each after the owner's yes.

## GitHub settings that guard the deploy (owner checklist)

The deploy role can run any code a deploy workflow run tells it to, with the production database address and the server's permissions, and the trust rule only checks that the run is `deploy-backend.yml` on `main` in the right Environment ([decision 0099](./decisions/0099-deploy-pipeline.md)). So the real lock is who can change `main` and who can approve a production run, and those are GitHub settings, not code. Nobody but the owner can set them (Settings of the repository). Tick each one when done; Claude re-checks them read-only (`gh api repos/scottii333/al-leith-racing/environments`, `.../branches/main/protection`, `.../rulesets`, `.../actions/permissions`).

State checked read-only on 2026-12-20: environments `Preview` and `Production` exist with **no reviewers and no branch limit** (they look like the ones Vercel made, and the case of the names differs from the workflow's `preview` and `production`); `main` has **no protection**; workflow default permission is read-only and Actions cannot approve pull requests (good); secret scanning and push protection are on (good); "require actions pinned to a commit" is off.

**State checked read-only on 2026-12-23:** the repository is public; `Preview` and `Production` still have no reviewers and `main` is still not protected. If the repository is made private again on the free plan, GitHub does not offer required reviewers or branch protection. The workflow uses the name `production` today, so another name (below) needs code changes: owner to decide before the first production deploy.

**1. The Environment `production` (Settings, Environments)**
- [ ] A name Vercel does not use, for example `production-server`: Vercel's `Production` already exists with no rules, and GitHub ignores letter case in Environment names. The AWS trust rule compares the name letter for letter, so the workflow, the trust and GitHub must all use the same one.
- [ ] "Required reviewers": the owner. While the owner is the only developer, leave "Prevent self-review" off (otherwise nobody could approve); turn it on and add the second person when one joins.
- [ ] "Deployment branches and tags": "Selected branches", only `main`.
- [ ] "Allow administrators to bypass" off.
- [ ] Variables only (`AWS_REGION`, `AWS_DEPLOY_ROLE_ARN`, `API_HEALTH_URL`); no secret of any kind is stored in an Environment.
- [ ] The repository variable `PRODUCTION_DEPLOY_ENABLED` stays unset until go-live.

**2. The Environment `preview`**
- [x] The existing `Preview` is used as it is (no branch limit, so Vercel is not affected). It has no reviewer on purpose: preview deploys itself on every push to `main`, which is why the next block matters even more.

**3. Rules for the `main` branch (Settings, Rules, Rulesets, or Branches)**
- [ ] Require a pull request before merging, and the check **All checks** green. That one line covers Mobile, Backend and Infra ([decision 0119](./decisions/0119-one-check-before-a-merge.md)); do not require those one by one, or a pull request that does not touch a part waits for it forever.
- [ ] Block force pushes and deleting `main`.
- [ ] Require review from Code Owners (the file `.github/CODEOWNERS` names the owner for `.github/workflows/`, `backend/Dockerfile`, `backend/package.json`, `backend/package-lock.json`, `infra/`, `.github/CODEOWNERS` and `.github/dependabot.yml`). **One-person caveat:** GitHub does not let someone approve their own pull request, so with this rule on and the owner as the only developer, every pull request would block. Either turn this rule on the day a second developer joins, or add the owner to the rule's bypass list. Until then the green checks and the owner's own reading of the pull request are the control, and the file already names who must review.
- [ ] No bypass for administrators except the owner, if the bypass list is used.

**4. Actions settings (Settings, Actions, General)**
- [ ] "Workflow permissions": read only; "Allow GitHub Actions to create and approve pull requests" off (both already so).
- [ ] "Require actions to be pinned to a full-length commit SHA" on. Every workflow already pins by commit id, so this only stops a future mistake.
- [ ] "Approval for running workflows from outside collaborators": require approval for all.

**5. The owner's account**
- [ ] Two-step sign-in on GitHub with a security key or an authenticator app; a stolen GitHub login is the most direct way into the deploy role.
- [ ] Secret scanning, push protection and Dependabot alerts stay on (already on).

## What the workflow does, in plain words

1. Checks the settings exist and that the commit is already on `main` (`main` is not protected today, so this does not yet prove the code was reviewed).
2. Gets a pass from AWS that lasts at most one hour. GitHub proves who it is with a short-lived token; AWS accepts it only for this repository, this workflow, the `main` branch and this place's GitHub Environment.
3. Builds the server image from `backend/` and sends it to the place's image store, tagged with the commit id. A repeat run for the same commit reuses the image.
4. Makes a new version of the server's definition that differs only in the image (the owner's own settings stay).
5. Production only: copies the database.
6. Makes a new version of the migration's own definition (`alr-<place>-migrate`, the only one with the owner's and master's database passwords) with the same image, runs it as a one-off task (it makes the two database users, then applies the change files) and stops if it fails.
7. Moves the server to the new image and waits until AWS says it is steady, then asks the `/health` address once if one is set.

Rolling back: deploy the previous good commit the same way. A database change is never undone by a rollback, so each migration must keep the previous version of the server working for one release (add first, remove later).

## Testers and reviewers: which environment they use

| Who | Gets | Environment | Why |
|---|---|---|---|
| Internal and external testers (TestFlight, Google Play internal and closed testing) | The **preview** app | Preview | A separate app, server and database with no sample data: nothing they do touches live data. Their invitations come from the preview admin. |
| Apple App Review and Google Play review of the store app | The **store** app with two review accounts (an owner and a trainer, never an admin) | **Production** | Both stores test the exact app that ships, and it talks to the production server. Switching servers only for reviewers is not allowed. So the review accounts live in the production pool. |
| The owner and Claude | The development build | Development | Fake data on this computer |

How review stays safe, decided 2026-12-20 (the lead's choice under the owner's standing instruction, plan section 4.1): the reviewers are checked **before launch**, when production holds only the stable's public facts and a few clearly labelled sample entries made by the review trainer. After launch the two accounts stay, are named "Review Owner" and "Review Trainer" so they stand out in the admin record, and their passwords sit in the company password manager, never in the repository. Their passwords are set permanent (a new account's temporary password ends after 7 days). A review owner can read what every owner can read; if real members make that too open, the next step is a flag that shows review accounts only their own content. The texts to paste in both stores, how a review account is made and how its password is changed after a review: [store-review-access.md](./store-review-access.md).

## Phone app releases

EAS builds are started by hand, after the owner's yes, and this stays so: no workflow builds or submits the app. The server deploy above never touches the phone app, and an app build never touches the server. Order for a first store release: preview server live, phone check on preview, production server live and empty, review accounts and sample entries, store build, submit, launch, real members invited ([releasing.md](./releasing.md)).

## Checks that run before any of this

`Infra check` (the AWS setup code and its security rules), `Backend check` (the server and its tests) and `Mobile check` run on every pull request that touches their part, and end in one line, `All checks`. The deploy workflow runs the `Backend check` again on the exact commit that goes out, and deploys only when it is green ([decision 0119](./decisions/0119-one-check-before-a-merge.md)). A workflow file itself is checked with `actionlint` (run locally with `docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:1.7.12`).
