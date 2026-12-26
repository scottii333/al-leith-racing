# The deploy flow: how a change reaches testers and the stores

**In plain words:** this page says, in order, how the server and the app get from this computer to real phones, who presses which button, and how testers and the store reviewers are kept away from live data. Each step is made by the owner, one small step at a time.

**State (2026-12-24):** preview is switched on, and GitHub deploys it after every server change that reaches `main` (first on 2026-12-21; the three tries are in [aws-setup.md](./aws-setup.md), step 17). Production is not set up yet. The AWS setup (`infra/`) has the network, database, sign-in, files, server and the GitHub sign-in role as code. Why it is built this way: [decision 0099](./decisions/0099-deploy-pipeline.md). The three places: [environments.md](./environments.md). The AWS clicks: [aws-setup.md](./aws-setup.md).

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
| Put a new version of the server on AWS | GitHub Actions, the workflow `deploy-backend.yml` | Preview: by itself after a change to `backend/` reaches `main`, once switched on. Production: only by hand, and with the owner's approval in GitHub, which is part of setting production up (step 10) |
| Build the app and send it to TestFlight, Google Play or the stores | The owner says yes to each one, then `eas build` and `eas submit` run | Never automatic. No workflow starts an app build ([releasing.md](./releasing.md)) |
| Quick fixes: only fixes, words and pictures | `eas update` after the owner's yes | Same rule. New features ship in a store build ([releasing.md](./releasing.md)) |

**Why the deploy workflow cannot change the AWS setup:** the role GitHub gets can send the server image, run the database migration and move the server to the new image. In production it can also copy the database, and delete the copies named `alr-production-predeploy-...`. AWS limits that delete by the name only: the 14 days are in the workflow's script, so a changed workflow could delete such a copy of any age. It cannot create or delete anything else: no network, no database, no sign-in pool, no keys, no CloudFormation, and no automatic or hand-made copy. If the GitHub account were ever taken over, it could put another version of our server on and delete those copies, but not change the AWS setup itself. `cdk deploy` stays with the owner for that reason.

## The order, from nothing to live

Each step is small, and the owner says "done" before the next one. **Steps 0 and 3 to 8 are the record of Preview. Production (steps 1, 2 and 9 to 13) is done from [go-live.md](./go-live.md)**, which has every command, the price and what is done. The order there is a little different: the free stacks (`network`, `auth`, `media`) come before the Paid plan, and the public content before the first admin.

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
9. **Repeat steps 3 to 5 for production** once preview has passed the full phone check. Production starts small, with one server and one small database ([decision 0121](./decisions/0121-production-starts-small.md)); practise bringing the database back from a backup once before real members join.
10. **Protect production in GitHub.** Set the rules on the Environment for production (today's code uses the name `production`; another name needs a code change first, see the checklist below): "Required reviewers" = the owner, deployment branches = `main` only, same three variables (production values). Add the repository variable `PRODUCTION_DEPLOY_ENABLED` = `true` only when ready to go live.
11. **Deploy production by hand** (Run workflow, production, and, to ship exactly what was tested in preview, that commit's full id). The run waits for the owner's approval in GitHub, copies the live database first (a snapshot named `alr-production-predeploy-...`), deletes its own earlier copies older than 14 days, runs the migration, then moves the server. If the migration fails, the server is not touched.
12. **Reset the development data** ([issue #377](https://github.com/scottii333/al-leith-racing/issues/377)) and confirm no development address is in the preview or production Expo settings.
13. **Build and submit the store app** (`eas build --profile production`, `eas submit`), each after the owner's yes.

## GitHub settings that guard the deploy (owner checklist)

The deploy role can run any code a deploy workflow run tells it to, with the production database address and the server's permissions, and the trust rule only checks that the run is `deploy-backend.yml` on `main` in the right Environment ([decision 0099](./decisions/0099-deploy-pipeline.md)). So the real lock is who can change `main` and who can approve a production run, and those are GitHub settings, not code. Nobody but the owner can set them (Settings of the repository). Tick each one when done; Claude re-checks them read-only (`gh api repos/scottii333/al-leith-racing/environments`, `.../branches/main/protection`, `.../rulesets`, `.../actions/permissions`).

State checked read-only on 2026-12-20: environments `Preview` and `Production` exist with **no reviewers and no branch limit** (they look like the ones Vercel made, and the case of the names differs from the workflow's `preview` and `production`); `main` has **no protection**; workflow default permission is read-only and Actions cannot approve pull requests (good); secret scanning and push protection are on (good); "require actions pinned to a commit" is off.

**State checked read-only on 2026-12-23:** the repository is public; `Preview` and `Production` still have no reviewers and `main` is still not protected. If the repository is made private again on the free plan, GitHub does not offer required reviewers or branch protection. The workflow uses the name `production` today, so another name (below) needs code changes: owner to decide before the first production deploy.

**State checked read-only on 2026-12-24:** the rules for `main` are on (ruleset `Protect main`), and GitHub now refuses a change put straight on `main` or a merge whose checks are not green. Workflow permissions, secret scanning and push protection are still right. Still open: the reviewer of `production`, actions pinned to a commit, and approval for strangers' pull requests.

**1. The Environment `production` (Settings, Environments)**
- [ ] A name Vercel does not use, for example `production-server`: Vercel's `Production` already exists with no rules, and GitHub ignores letter case in Environment names. Until the owner chooses it, the code uses `production`, and the rules below go on Vercel's `Production`. The AWS trust rule compares the name letter for letter, so the workflow, the trust and GitHub must all use the same one.
- [ ] "Required reviewers": the owner. While the owner is the only developer, leave "Prevent self-review" off (otherwise nobody could approve); turn it on and add the second person when one joins.
- [ ] "Deployment branches and tags": "Selected branches", only `main`.
- [ ] "Allow administrators to bypass" off.
- [ ] Variables only (`AWS_REGION`, `AWS_DEPLOY_ROLE_ARN`, `API_HEALTH_URL`); no secret of any kind is stored in an Environment.
- [ ] The repository variable `PRODUCTION_DEPLOY_ENABLED` stays unset until go-live.

**2. The Environment `preview`**
- [x] The existing `Preview` is used as it is (no branch limit, so Vercel is not affected). It has no reviewer on purpose: preview deploys itself on every push to `main`, which is why the next block matters even more.

**3. Rules for the `main` branch (Settings, Rulesets)**
- [x] Done 2026-12-24: require a pull request before merging, and the check **All checks** green on a branch that is up to date; block force pushes and deleting `main`. The clicks, one by one: [Switch on the rules for `main`](#switch-on-the-rules-for-main-step-by-step-owner). That one line covers Mobile, Backend, Infra and Website ([decision 0119](./decisions/0119-one-check-before-a-merge.md)).
- [ ] Require review from Code Owners (the file `.github/CODEOWNERS` names the owner for `.github/workflows/`, `backend/Dockerfile`, `backend/package.json`, `backend/package-lock.json`, `infra/`, `.github/CODEOWNERS` and `.github/dependabot.yml`). **One-person caveat:** GitHub does not let someone approve their own pull request, so with this rule on and the owner as the only developer, every pull request would block. Either turn this rule on the day a second developer joins, or add the owner to the rule's bypass list. Until then the green checks and the owner's own reading of the pull request are the control, and the file already names who must review.
- [x] No bypass for administrators except the owner, if the bypass list is used. Done 2026-12-24: the bypass list is empty, so the rules hold for everyone, the owner too.

**4. Actions settings (Settings, Actions, General)**
- [x] "Workflow permissions": read only; "Allow GitHub Actions to create and approve pull requests" off (both already so).
- [ ] "Require actions to be pinned to a full-length commit SHA" on. Every workflow already pins by commit id, so this only stops a future mistake.
- [ ] "Approval for running fork pull request workflows from contributors": choose "Require approval for all external contributors" (on 2026-12-24 it is still "first-time contributors"). Until you approve, a stranger's pull request then runs nothing. Even when it runs, it can only read the code: GitHub gives it no secret and no way into AWS.

**5. The owner's account**
- [ ] Two-step sign-in on GitHub with a security key or an authenticator app; a stolen GitHub login is the most direct way into the deploy role.
- [x] Secret scanning, push protection and Dependabot alerts stay on (already on).

## Switch on the rules for `main`, step by step (owner)

**In plain words:** `main` is what goes live. Without these rules, GitHub accepts a change put straight on it, or a merge whose checks are red. These steps make GitHub itself refuse that. It takes about five minutes, costs nothing, and can be switched off again in one click. The steps follow GitHub's own guides, read on 2026-12-24 (a button may be worded a little differently on the screen: [making a ruleset](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository), [what each rule does](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)).

**Before you start**
- The pull request that adds `.github/workflows/checks.yml` is merged, and at least one pull request after it shows a green line **All checks**. Without that, GitHub waits for a line that never comes and nothing can be merged.
- The repository is public. On GitHub's free plan a private repository does not get these rules.

**The steps**
1. Open the repository on GitHub and press **Settings** (the last tab at the top).
2. In the left list, under "Code, planning, and automation", press **Rulesets** (the group may also be called "Rules"), then **Rulesets** again.
3. Press **New ruleset**, then **New branch ruleset**.
4. **Ruleset name:** type `Protect main`.
5. **Enforcement status:** change "Disabled" to **Active**.
6. **Bypass list:** leave it empty.
7. **Target branches:** press **Add target**, then **Include default branch**. The page then shows that it applies to `main`.
8. **Restrict deletions:** leave it ticked.
9. **Require a pull request before merging:** tick it. In the settings that open under it, set **Required approvals** to `0`, leave the other boxes as they are, and in **Allowed merge methods** keep only **Squash**.
10. **Require status checks to pass:** tick it. In the settings that open under it:
    - tick **Require branches to be up to date before merging**;
    - press **Add checks**, type `All checks`, and choose the line that has **GitHub Actions** next to it. If there is a plus sign, press it, so that `All checks` appears in the list.
    - Add no other check: not Mobile, Backend, Infra, Website or Vercel. A check that does not run for a change would block that change forever.
11. **Block force pushes:** leave it ticked.
12. Leave every other box empty and press **Create** at the bottom.
13. Say "done". Claude reads the rules back (`gh api repos/scottii333/al-leith-racing/rules/branches/main`, read only) and says if anything differs from this list.

**What each setting does**

| Setting | What it does | Why we want it |
|---|---|---|
| Active | The rules work from the moment you press Create | "Disabled" only saves them |
| Bypass list, empty | Nobody may skip the rules, the owner included | A hurried moment is exactly when a mistake gets in |
| Restrict deletions | Nobody can delete `main` | `main` is our history and what goes live |
| Require a pull request | Nothing goes straight to `main` | Every change is written down and checked first |
| Required approvals: 0 | You can merge your own pull request | GitHub does not let you approve your own, so with 1 you could never merge. Change it to 1 the day a second developer joins |
| Allowed merge methods: Squash | One tidy commit per pull request | This is how we already work, and it makes undoing a change easy |
| Require status checks: `All checks` | The merge button stays closed until that line is green | A red change can no longer be merged, not even in a hurry |
| GitHub Actions as the source | Only checks that ran on GitHub count | Another tool with access could otherwise report a line with the same name |
| Up to date before merging | The change was tested together with the newest `main` | Two changes that are green apart can break together. The price: when another pull request was merged first, press **Update branch** and wait for the checks again |
| Block force pushes | Nobody can rewrite the history of `main` | Finished work cannot vanish |

**How to test it (nothing goes live)**
1. **Straight to `main` is refused.** Open any file on `main`, press the pencil, add a space and press **Commit changes...**. GitHub must not let you commit to `main` itself and must point you to a new branch. Press **Cancel**.
2. **Green can be merged.** Open a pull request that changes only a `.md` file. In about a minute "All checks" is green and the merge button works. The Mobile, Backend, Infra and Website checks say "Skipped", which is right.
3. **Red cannot be merged.** Ask Claude for a test pull request with a mistake on purpose. "All checks" turns red and the merge button stays closed. Close that pull request without merging it.

**When a pull request stays blocked**

| What you see | What it means | What to do |
|---|---|---|
| "All checks" is red | A part that changed failed its check | Open the red check above it, fix it on the same branch |
| "This branch is out-of-date" | Another change reached `main` first | Press **Update branch** and wait for the checks |
| "All checks", "Expected", waiting | The checks have not started for this pull request: it is older than these rules, was moved to `main` from another branch, has a conflict, or its last commit message says `[skip ci]` | Solve the conflict if there is one, press **Update branch**, or close and reopen the pull request |
| "All checks" was green more than seven days ago | GitHub accepts a green line for seven days only | Press **Update branch**, or run the checks again |

**How to undo it**
- **For a moment** (for example GitHub's checks are down and a fix cannot wait): Settings, **Rulesets**, open `Protect main`, change **Active** to **Disabled**, press **Save changes** at the bottom. Put it back to **Active** right after.
- **For good:** open `Protect main`, press the three dots next to its name, then **Delete ruleset**. Nothing else changes: the checks keep running, they only stop deciding.

## What the workflow does, in plain words

1. Checks that the commit is already on `main` (as long as `main` is not protected, this does not yet prove the code was reviewed).
2. Runs the Backend check on exactly that commit. Red stops here: nothing has touched AWS yet.
3. Checks the settings exist, then gets a pass from AWS that lasts at most one hour. GitHub proves who it is with a short-lived token; AWS accepts it only for this repository, this workflow, the `main` branch and this place's GitHub Environment.
4. Builds the server image from `backend/` and sends it to the place's image store, tagged with the commit id. A repeat run for the same commit reuses the image.
5. Makes a new version of the server's definition that differs only in the image (the owner's own settings stay).
6. Production only: copies the database, then deletes its own earlier copies that are older than 14 days. A delete that fails only warns.
7. Makes a new version of the migration's own definition (`alr-<place>-migrate`, the only one with the owner's and master's database passwords) with the same image, runs it as a one-off task (it makes the two database users, then applies the change files) and stops if it fails.
8. Moves the server to the new image and waits until AWS says it is steady. When the new server does not start, AWS puts the old one back by itself; the run sees that the running version is not the one it sent, and turns red.
9. Gives the nightly clean-up (`alr-<place>-cleanup`, [decision 0122](./decisions/0122-nightly-clean-up.md)) the same image, so its next night runs the new code. A place without a clean-up yet is skipped.
10. Asks the `/health` address once if one is set.

Rolling back: deploy the previous good commit the same way (its check runs first, about 3 minutes). A database change is never undone by a rollback, so each migration must keep the previous version of the server working for one release (add first, remove later).

Before going back to a release without [decision 0125](./decisions/0125-review-accounts-are-a-closed-group.md), remove the access of the review accounts (Members, their page, **Remove access**): that older server does not keep the two groups apart. What they posted then shows to the members until the server is new again; delete the accounts instead when that must not happen.

## Testers and reviewers: which environment they use

| Who | Gets | Environment | Why |
|---|---|---|---|
| Internal and external testers (TestFlight, Google Play internal and closed testing) | The **preview** app | Preview | A separate app, server and database with no sample data: nothing they do touches live data. Their invitations come from the preview admin. |
| Apple App Review and Google Play review of the store app | The **store** app with three review accounts (an owner, a trainer and a second owner for trying Delete account, never an admin) | **Production** | Both stores test the exact app that ships, and it talks to the production server. Switching servers only for reviewers is not allowed. So the review accounts live in the production pool. |
| The owner and Claude | The development build | Development | Fake data on this computer |

How review stays safe, decided 2026-12-20 (the lead's choice under the owner's standing instruction, plan section 4.1): the reviewers are checked **before launch**, when production holds only the stable's public facts and a few clearly labelled sample entries made by the review trainer. After launch the accounts stay, are named "Review Owner", "Review Trainer" and "Review Delete" so they stand out in the admin record, and their passwords sit in the company password manager, never in the repository. Their passwords are set permanent (a new account's temporary password ends after 7 days). Our server keeps them apart from the members, in both directions ([decision 0125](./decisions/0125-review-accounts-are-a-closed-group.md)). The texts to paste in both stores, how a review account is made and how its password is changed after a review: [store-review-access.md](./store-review-access.md).

## Phone app releases

EAS builds are started by hand, after the owner's yes, and this stays so: no workflow builds or submits the app. The server deploy above never touches the phone app, and an app build never touches the server. Order for a first store release: preview server live, phone check on preview, production server live and empty, review accounts and sample entries, store build, submit, launch, real members invited ([releasing.md](./releasing.md)).

## Checks that run before any of this

`Infra check` (the AWS setup code and its security rules), `Backend check` (the server and its tests), `Mobile check` and `Website check` (the website's code rules and types) run on every pull request that touches their part. `Library check` runs when a `package-lock.json` changes ([maintenance.md](./maintenance.md#when-library-check-is-red)). All end in one line, `All checks`. The deploy workflow runs the `Backend check` again on the exact commit that goes out, and deploys only when it is green ([decision 0119](./decisions/0119-one-check-before-a-merge.md)). A workflow file itself is checked with `actionlint` (run locally with `docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:1.7.12`).
