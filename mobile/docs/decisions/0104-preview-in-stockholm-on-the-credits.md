# 0104 — Preview runs in Stockholm on the free credits; production stays in the UAE

**State:** Accepted (owner, 2026-12-20)   **Date:** 2026-12-20   **Updates:** [0035](./0035-aws-only.md) and [0054](./0054-aws-development-in-stockholm.md) (where preview runs)   **Related:** [0093](./0093-app-builds-per-environment.md), [0100](./0100-sample-data-only-in-preview.md)

**Update 2026-12-23, region:** production now runs in Stockholm, not in the UAE ([0115](./0115-production-in-stockholm.md)). Where this page says the UAE for production, 0115 wins.

**Update 2026-12-23:** Preview now runs on Fargate in this project, so the open point about the Free plan allowing it is settled.

**In plain words:** the owner needs company staff and friends to try the app on iPhone and Android before paying for the live setup. So the **preview** system (fake data, for testers) is built first, in its own AWS project in **Stockholm**, paid by the free credits. The **production** system (real data, the store app) stays in the **UAE** and is made later, after the owner presses "Activate advanced features". Nothing in production changes.

## What we decided
- Preview is a new AWS Settings project, "Al Leith Racing Preview", made **before** "Activate advanced features" (after it AWS only allows member accounts, [AWS](https://docs.aws.amazon.com/accounts/latest/reference/activate-advanced-features.html)). Its Region is Stockholm, as for development, because AWS picks it from the contact country.
- `infra/` gives preview `eu-north-1` by default and production `me-central-1`. The app's build guard checks the sign-in pool's Region per kind of build: preview `eu-north-1`, production `me-central-1`.
- The guard now reads an address by its words split on dots **and dashes**, so `api-preview.al-leithracing.com` (the name used in `infra/` and the docs) counts as a preview address.
- Production does not run on the Free plan, even for a while: the account closes when the credits run out, and moving real members later would force every password to be reset and a new store review.
- Version 1 has one system admin ([#524](https://github.com/scottii333/al-leith-racing/issues/524) waits).

## Pros (what we gain)
- Staff and friends can test on TestFlight and Google Play internal testing soon, which lets the owner ask the company for the monthly budget.
- The whole deploy path (domain, certificate, stacks, migration, builds) is tried on credits before the live money is spent.
- No irreversible step is taken yet.

## Cons and risks (what it costs)
- **Preview no longer matches production's Region.** SES email does not exist in the UAE and Cognito mail there must go through Frankfurt ([aws-setup.md](./../aws-setup.md)), and prices differ a little. Testers will not meet those limits. A check in the UAE is needed before launch.
- **The Free plan may refuse something.** Not verified: whether a second project is allowed, whether RDS backups longer than one day, or Fargate, are allowed. `cdk diff` and the first deploy will show; a shorter backup (`databaseBackupDays: 1`) may be needed in preview.
- **The credits are shared** with Midline Hub and end on 2027-05-09; preview costs about 35 a month ([environments.md](./../environments.md)).
- **The preview address needs a domain, a certificate and a DNS record** at Namecheap. The AWS-made address cannot be used in the app (decision 0035).
- Later, preview must be rebuilt or deleted when production exists; its data is fake, so nothing is lost.

## Other options we turned down, and why
- **Wait for the UAE and activate advanced features now:** irreversible, ends the Free plan and its limits, and nothing is ready to show.
- **Use the development project for testers:** testers would share keys and data with daily work, and the server must run all day, not on the Mac.
- **Production on the credits first, move later:** see above; it breaks real members' sign-in on the move.

## Reconsider when
Activating advanced features, or before the first store submission, when production is made in the UAE and the Region check for preview runs.
