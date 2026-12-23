# 0054 — AWS development runs in Stockholm until the live setup

**State:** Accepted (owner's choice, 2026-12-12).   **Date:** 2026-12-12

**Update 2026-12-23, region:** production now runs in Stockholm, not in the UAE ([0115](./0115-production-in-stockholm.md)). Where this page says the UAE for production, 0115 wins.

**In plain words:** our AWS for practice (development) lives in the "Al Leith Racing Development" project, which AWS placed in Stockholm, Sweden. The live app will run in the UAE as planned. We move to the UAE when we prepare the live setup, not before.

## What we found
- The company signed up with AWS's new project model (settings.aws.com), with one login, appdev@midline-investment.com (an AWS Builder ID). Each project ("Al Leith Racing Development", "Midline Hub Development") is its own AWS account inside an AWS-managed organization, with one shared bill and Free plan (about $120 of credits left, until 2027-05-09).
- In this model AWS picks each project's Region from the contact country. A UAE address gives Stockholm (`eu-north-1`). The UAE Region (`me-central-1`) cannot be used until **"Activate advanced features"** is pressed ([AWS: Regions for your projects](https://docs.aws.amazon.com/accounts/latest/reference/project-regions.html)).
- Activating needs the Paid plan, **cannot be undone**, removes spend limits, and covers the whole organization, so Midline Hub and Al Leith Racing at once ([AWS: activate advanced features](https://docs.aws.amazon.com/accounts/latest/reference/activate-advanced-features.html)). It unlocks the UAE, one login for every account (IAM Identity Center) and separate live accounts, all under appdev@.

## What we decided
- **Now:** development uses the existing Stockholm project. Its data is fake, and the server and database still run on this computer.
- **Before the live release:** activate advanced features (one decision with Midline Hub), then create the live accounts in the UAE, and move development to the UAE as well, so testing matches live. The team name is the company's ("Midline-Investment"), not a person's.
- **Before anything is created:** a zero-spend budget in the project (`al-leith-racing-dev-zero-spend`, alerts to appdev@; created 2026-12-12), and MFA on the Builder ID (on).
- Everything we create on AWS is written as code (AWS CDK, `infra/`), so it can be built again in the UAE in minutes.

## Pros (what we gain)
- We can start on real sign-in (Cognito) now, on the free credits, without an irreversible step.
- One login (appdev@) and no new email boxes, as the owner asked.

## Cons and risks (what it costs)
- **Development is in a different Region from live for a while.** A service could behave differently or be missing in the UAE. Before moving, each service is checked in `me-central-1`.
- **The move is extra work later:** the setup is rebuilt in the UAE and the app's development settings change.
- The Free plan ends on 2027-05-09 or when the credits run out, whichever comes first.

## Other options we turned down, and why
- **Activate advanced features now:** it cannot be undone, it ends the Free plan and its spend limits, and nothing is live yet.
- **A fresh standard AWS sign-up in the UAE:** it would need new root emails (or plus-addresses) and a second bill, and it would leave the existing projects aside.

## Reconsider when
The live setup is being prepared, or AWS offers the UAE Region to new-experience projects.
