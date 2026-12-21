# 0100 — Sample data and test accounts live only in preview; a server always knows which place it is

**State:** Accepted (lead's choice under the owner's standing instruction, 2026-12-20)   **Date:** 2026-12-20   **Updated by:** [0108](./0108-preview-has-no-sample-data.md) (preview does not run the sample data task; the place check below still holds)

**In plain words:** testers get their own copy of the system (the preview environment) with made-up horses, races and updates, so every screen has something to show. The live system never gets any of that. To make this hard to get wrong, every server and every one-off task now has to say which place it is (`APP_ENV`), and the command that makes the sample data refuses to run anywhere except preview.

## What we decided

- **`APP_ENV` is the name of the place:** `development`, `preview` or `production`. `NODE_ENV` only says "deployed or not" and preview and production are both deployed, so it cannot tell them apart. A deployed server (`NODE_ENV=production`) refuses to start without `APP_ENV`; a computer or a test run may only say `development` or nothing, so a laptop can never pass for preview or production. The infrastructure sets it from the place's own name (`infra/lib/stacks/api-stack.ts`).
- **One command makes the sample data:** `npm run seed:preview` (on AWS, a one-off task of the same image with the command `node dist/database/preview-seed/preview-seed.command.js`). It runs only when `APP_ENV` is exactly `preview` (a missing, capitalised or misspelt name stops it, production gets its own message), and it checks this before it opens any connection to a database.
- **What it makes, in the database only:** two sample trainers and two sample owners with clearly made-up names ("Sample Trainer One") on the reserved test domain `example.test`; four sample horses with a few upcoming races and one past win each; six sample video updates (free stock clips) with likes, comments and "seen" marks from the sample owners only. It reuses the existing development command for the updates, so there is one list of sample clips, not two.
- **It never makes a sign-in account.** A sample member has no Cognito account, and its account id is not a real one, so nobody can sign in as one. Testers and store reviewers are invited by the system admin as real people ([store-review-access.md](../store-review-access.md)).
- **It makes no system admin,** because `npm run admin:first` refuses once one exists, and the first real admin of each place is made with that command.
- **Safe to run again:** it adds only what is missing, and moves a sample race that is already in the past to a future date, so testers always have races to come.
- **The other one-off commands are for every place.** The migration, `admin:first` and `seed:content` (real public facts) are needed in production and carry no sample data. The development-only command `db:seed:dev` now also refuses when `APP_ENV` says preview or production. `seed:content` now connects the way the server does (encrypted, certificate checked), so it works on AWS.
- **Test clips play in development and preview, not in production** (they are public stock videos). Before, any `NODE_ENV=production` server refused them, which would have shown preview testers empty video boxes.

## Pros

- Production cannot receive sample data by a slip: the server will not start unlabelled, and the command refuses before touching a database.
- Preview is useful straight after the first deploy, with every screen filled, and the owner needs one command.
- The real separation does not depend on this guard alone: preview and production are different AWS accounts with different databases that the other cannot reach.

## Cons and risks

- Preview's sample content is visible to testers with an owner account only; an invited trainer starts with an empty trainer area (they add their own horses and races). The sample trainers cannot be signed into.
- The guard trusts the setting it is given. A task started in the production account with `APP_ENV=preview` would pass it; that task would also need the production database's secret, which only production's own task definition holds, and the infrastructure test checks that the setting is the place's name.
- A new required setting: any other way of starting the server (a hand-made task) must set it.

## Other options we turned down, and why

- **Sample data in the migrations or in the server's start-up:** it would run in production too.
- **Sample accounts in Cognito made by our command:** our code never creates or changes anything in AWS, and sample accounts with known passwords are an open door. Testers are invited like real people.
- **A hidden "demo mode" switch in the production app:** stores reject it and it adds attack surface (see [decision 0093](./0093-app-builds-per-environment.md)).
- **Test only `NODE_ENV`:** preview and production would look the same to it.

## Reconsider when

A second kind of deployed place appears (for example a short-lived test stack), or the stores allow reviewers a separate backend.
