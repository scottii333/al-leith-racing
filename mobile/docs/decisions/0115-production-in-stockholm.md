# 0115 — Production runs in Stockholm, not in the UAE

**State:** Accepted (owner, 2026-12-23)   **Date:** 2026-12-23   **Updates:** [0035](./0035-aws-only.md), [0054](./0054-aws-development-in-stockholm.md), [0095](./0095-sign-in-pool-as-code.md) and [0104](./0104-preview-in-stockholm-on-the-credits.md) (where production runs)

**In plain words:** the live app was planned for Amazon's data centres in the UAE. Those were damaged in March 2026, and Amazon has told its customers to use other places. So the live system goes to Stockholm, where our test system already works.

## Context

- **The UAE region is damaged.** On 30 April 2026 AWS wrote that it is "currently unable to reliably support customer applications" and recommended moving to other regions. On 15 September 2026 it wrote that data kept only in one of its three zones cannot be restored, and that the other two are still being repaired. No newer update was found on 2026-12-23. The nearest region, Bahrain, was hit too.
- Source: a [copy of the AWS status page](https://awsdown.com/incidents/evt-AWS_MULTIPLE_SERVICES_OPERATIONAL_ISSUE_5E6B8_EF2498889B5) and [Techzine](https://www.techzine.com/news/infrastructure/144322/aws-cant-recover-all-data-from-data-centers-hit-in-middle-east/). AWS's own page could not be read by our tools, so the owner can check it at [health.aws.amazon.com](https://health.aws.amazon.com/health/status).
- The UAE also needs "Activate advanced features", which cannot be undone and removes every spend limit ([AWS](https://docs.aws.amazon.com/accounts/latest/reference/activate-advanced-features.html)). Stockholm does not.

## Decision

- Production is a new AWS Settings project, "Al Leith Racing Production", in Stockholm (`eu-north-1`), apart from development and preview.
- It runs on the **Paid plan**. The upgrade is pressed just before the database is made, because the steps before it are free or cost cents.
- It has a **spend limit of 100 US dollars a month** (owner).
- "Activate advanced features" is **not** pressed for now.
- `infra/` gives production `eu-north-1`, and the app's build guard expects a Stockholm pool. The region no longer tells the live pool from the others, so the guard also knows the live address `api.al-leithracing.com`. The live pool's ID is added the day it exists.

## Cost a month (US dollars, AWS price list read 2026-12-23, before tax)

| Part | Stockholm | UAE |
|---|---|---|
| Database, `db.t4g.small`, 50 GB, with a second copy | about 59 | about 69 |
| Server, two copies with public addresses | about 27 | about 31 |
| Secrets, encryption key, alarms, logs | about 5 | about 5 |
| **Total** | **about 91** | **about 105** |
| The same without the second database copy | about 62 | about 70 |

Calls to the server (1.06 per million), photos, email and the firewall come on top.

## Good and bad

- Good: a region that works, already proven by preview, and about 13 percent cheaper.
- Good: a real spend limit, and no step that cannot be undone except the Paid plan.
- Good: email can be sent from the same region. A UAE pool would have to send through Frankfurt or London ([AWS](https://docs.aws.amazon.com/cognito/latest/developerguide/user-pool-email.html)).
- Bad: Stockholm is farther from the UAE, so each request takes longer. Not measured yet.
- Bad: members' data is kept in Sweden. The Privacy page must say so before launch.
- Bad: **the spend limit switches the app off.** When it is reached AWS stops everything in the project, and deletes the data after 90 days if nobody acts ([AWS](https://docs.aws.amazon.com/accounts/latest/reference/create-spend-limit.html)). With an estimate of 91 there is little room: two extra server copies running all month (about 27) would pass it.
- Bad: the Paid plan covers every project of the company at once, Midline Hub too, and cannot be undone ([AWS](https://docs.aws.amazon.com/accounts/latest/reference/upgrade-account.html)). The credits stay.

## Can it be changed later?

| When | How hard |
|---|---|
| Before the database and sign-in are made | One line in `infra/lib/config/environments.ts` and one in `mobile/app.config.ts` |
| After they are made, before real members | Make a new project and deploy again; nothing of value is lost |
| After real members joined | Hard: the data and files are copied, every member must choose a new password, and the app needs a new build |

## Still open

- **The web firewall.** CloudFront with the firewall needs "Activate advanced features", and that removes the spend limit. Before real members, choose: activate and rely on budget emails, or a front door that takes the firewall without CloudFront (costs more a month, not checked yet). Issue [#559](https://github.com/scottii333/al-leith-racing/issues/559).
- ~~Whether production starts without the second database copy, to leave more room under the limit.~~ Answered in [0121](./0121-production-starts-small.md): it starts without, and with one server, for about 35 a month.

## Other options we turned down, and why

- **Wait for the UAE:** AWS gives no date.
- **Bahrain:** damaged too.
- **Frankfurt or Mumbai:** both need "Activate advanced features" for our kind of account, and neither has been tried by us.

## Reconsider when

AWS says the UAE region is fully back, a law or the owner requires the data to stay in the UAE, or people in the UAE find the app slow.
