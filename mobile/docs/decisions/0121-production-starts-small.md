# 0121 — Production starts small: the cheapest setup that is still secure

**State:** Proposed (waits for the owner's yes)   **Date:** 2026-12-24   **Updates:** [0098](./0098-server-as-code.md), [0094](./0094-network-and-database-as-code.md) and [0115](./0115-production-in-stockholm.md) (the size and the cost of production)

**In plain words:** production was written with two of everything: a second database that waits, a second server that runs, and a bigger database. That costs about 94 US dollars a month, for an app that starts with about 50 people. The owner asked for the cheapest setup that is still secure. So production starts with one of each, about 35 a month. Everything that protects the data stays exactly as it was.

## What changes

| Part | Before | Now | Saves a month |
|---|---|---|---|
| Database | `db.t4g.small`, two copies | `db.t4g.micro`, one copy | about 35 |
| Database disk | 50 GB, twice | 20 GB, grows by itself up to 100 | about 10 |
| Server | 2 copies, up to 4 | 1 copy, up to 2 when busy | about 14 |
| Front door, calls a second for everyone together | 100, short bursts of 200 | 50, short bursts of 100 | 0 |
| Front door, the addresses open without sign-in | 40, bursts of 80 | 20, bursts of 40 | 0 |
| **All of production** | **about 94** | **about 35** | **about 59** |

Estimates from AWS's price list for Stockholm, read on 2026-12-24, before tax and without the web firewall. The front door lets half as many calls through because one small server answers them now; it also halves what a flood of calls could cost.

## What does not change (security)

- The database is private, encrypted with our own key, and takes only encrypted connections from our server.
- 14 days of backups, protection against deleting, and data kept when a stack is deleted.
- Three separate database passwords in Secrets Manager. The running server only has its own.
- The origin secret, the server's own limit for each person (more exact now, because one server counts everything), the ten alarms, 90 days of logs, and sign-in by invitation only.
- **The web firewall is still a separate question,** open in [0115](./0115-production-in-stockholm.md) and issue #559. Our rule stays: it is answered before real traffic, whatever the size.

## What we give up

- **When the server program stops,** AWS starts a new one by itself. Nobody can use the app in between.
- **When the database's computer fails,** AWS starts it again on a new one by itself, usually within 30 minutes, and nothing is lost.
- **When that does not work, or a whole data centre is gone,** the database is brought back from its backup by hand, into a new database. This takes from 10 minutes to hours, and usually loses at most the last 5 minutes. All three facts are [AWS's own](https://aws.amazon.com/blogs/database/amazon-rds-under-the-hood-single-az-instance-recovery/). With a second copy, the other one takes over by itself.
- **[AWS's promise about uptime](https://aws.amazon.com/rds/sla/) is lower:** 99.5% of each month for one copy, 99.95% with a second copy, and problems that come from the micro size are left out of it. AWS recommends a second copy for live apps. We accept this for the start and grow when the app needs it.
- **When the database gets a new size or an update,** the app stops for some minutes. We do it at night.

For a stable's own members this is acceptable. For a shop that loses money every minute it would not be.

## When to grow

Each step is one line for production in `infra/lib/config/environments.ts`, and the owner deploys it.

| Sign | Step | Adds a month |
|---|---|---|
| The memory or CPU alarm of the database comes more than once | `databaseSize: 'small'` | about 12 |
| Members count on the app every day, and an hour without it is not acceptable | `databaseMultiZone: true` | about 15 with the micro size |
| The server alarm comes more than once | `serverTasks: { min: 2, max: 4 }`, and the front door's limits up with it | about 14 |

The disk can grow but never shrink ([AWS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ModifyInstance.Settings.html)), so starting small is also the safe way.

## Pros (what we gain)

- About 59 US dollars less every month.
- Room under the limit of 100 dollars. AWS stops the whole app when that limit is reached, so a busy month is now much less likely to do that.
- Production and Preview have the same size, so what works in Preview is a fair test of production.

## Cons and risks (what it costs)

- One data centre can take the app down (see "What we give up").
- The micro database has 1 GB of memory. Preview's, the same size, had 184 to 236 MB of it free from 21 to 24 December 2026, with almost nobody on it. An alarm warns below 100 MB.
- **Two things must be done once before real members join:** practise bringing the database back from a backup, and send Preview many calls at once to see what one small server can take.

## Other options we turned down, and why

- **Two of everything from the first day:** about 94 a month, for an app that nobody uses yet.
- **One server, but two databases:** about 50. The database is the part that is hardest to bring back, so this is the first step when the app becomes important every day.
- **Only 1 day of backups, or no own key:** saves about 1 dollar and makes the data less safe.
- **Switching production off at night:** people in other countries use it, and push messages must arrive.

## Can it be changed later?

Yes, at any time, one line per part. A second database copy can be added while the app runs.
