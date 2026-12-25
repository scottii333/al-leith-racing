# Runbook: what to do when it matters

**In plain words:** three jobs that must be done calmly and in the right order: cutting off an account at once, copying the database before a risky change, and changing a secret ([issue #558](https://github.com/scottii333/al-leith-racing/issues/558)). The owner does every AWS step; Claude explains and checks.

`<place>` is `preview` or `production`. The commands expect that place's own sign-in on the Mac (`AWS_PROFILE` and `AWS_REGION` set, as in step 7 of [go-live.md](../../mobile/docs/go-live.md)). Check the account number first with `aws sts get-caller-identity`.

## 1. Cut off an account at once

**Always use the app first.** An admin opens Account, Admin, Members, the person, **Remove access**.

| What | When it stops |
|---|---|
| Everything the person asks our server | At the next request. The server looks the member up every time |
| Renewing the sign-in, on every phone | At once. The server also switches the Cognito account off and signs it out everywhere |
| A photo or video link that the phone already has | At most one hour after it was made |

Then look at what the account did: Account, Admin, Record. The app cannot undo a removal.

**If the alarm `alr-<place>-CognitoStepFailed` sends a mail,** the server already refuses the person, but Cognito did not answer. Do the two steps by hand. The log `/alr/<place>/api` names the account in a line that holds "Cognito did not". If that line says "did not delete", delete the account by hand in the console instead:

```sh
aws cognito-idp admin-disable-user --user-pool-id <pool id> --username "<the account in that line>"
aws cognito-idp admin-user-global-sign-out --user-pool-id <pool id> --username "<the account in that line>"
```

**Only the Cognito console is not enough.** An account switched off there cannot sign in or renew, but a pass that was already given out works until it ends, at most 15 minutes later. So use the console alone only when nobody can open the app as an admin, and remove the person in the app as soon as that is possible.

**If it is the admin's own account,** the app cannot do it: there is one admin, and nobody can remove an admin in the app. Do it by hand, and only for a moment, because without an admin nobody can invite or remove people:

1. Make sure the admin's mailbox is safe first (new password there), because the new code goes to it.
2. Type the two commands above with the admin's User ID (Cognito, User pools, `alr-<place>-members`, Users, the admin). They switch the account off and end every renewal.
3. Wait 15 minutes, so that every old pass has ended.
4. Switch it on again and ask for a new password. The admin gets a code by mail and uses it in the app, under Forgot password:

```sh
aws cognito-idp admin-enable-user --user-pool-id <pool id> --username "<the User ID>"
aws cognito-idp admin-reset-user-password --user-pool-id <pool id> --username "<the User ID>"
```

5. Read Account, Admin, Record for what was done.

Never delete the admin's account in Cognito: a new one gets another ID, and our database would not know it.

If a password was shared by mistake and the person stays, they change it in the app: Settings, Change password.

## 2. Copy the database before a risky change

AWS already keeps backups by itself (14 days in production, 1 day in Preview). A copy made by hand marks one exact moment and stays until you delete it.

**When.** Database changes only go forward: a file that has run is never undone, and putting the old server back does not bring a dropped column back.

| Change | Copy |
|---|---|
| A normal production deploy through GitHub | Made by itself, named `alr-production-predeploy-...` |
| A change that drops a table or column, or gives one another type, in Preview | By hand, before the pull request is merged, because Preview deploys itself after the merge |
| `cdk deploy` of a `data` stack that changes the database, or a new PostgreSQL version | By hand, before the deploy |
| Anything typed by hand in a deployed database | Not allowed at all ([CLAUDE.md](../../CLAUDE.md), DevOps) |

**How.**

```sh
NAME=alr-<place>-manual-$(date +%Y%m%d-%H%M)
aws rds create-db-snapshot --db-instance-identifier alr-<place>-database --db-snapshot-identifier $NAME
aws rds wait db-snapshot-available --db-snapshot-identifier $NAME
aws rds describe-db-snapshots --db-snapshot-identifier $NAME --query 'DBSnapshots[0].[Status,Encrypted]'
```

You see `available` and `true`. Only then make the change.

**Going back.** A copy is never put over the running database: AWS makes a **new** database from it, with a new address, and everything written after the copy is missing there. So stop and decide together first, and never delete the old database. Often a new change file that repairs the mistake is the better way. The first practice is step 41 of [go-live.md](../../mobile/docs/go-live.md).

**Before the server uses a restored or rebuilt database, switch off the nightly clean-up.** The clean-up deletes the files that no row names ([decision 0122](../../mobile/docs/decisions/0122-nightly-clean-up.md)), so photos and videos that the new database does not know, like those posted after the copy, look unused to it.

1. AWS console, **Amazon EventBridge**, **Scheduler**, **Schedules**: disable `alr-<place>-cleanup`. Then `aws scheduler get-schedule --name alr-<place>-cleanup --query State` says `DISABLED`.
2. While it is off, look after every deploy that it still is. Its alarm `alr-<place>-CleanUpMissed` mails after two days, which is expected.
3. Enable it again only after checking that nothing still needed would go. A file is counted only once it is 2 days old, so wait at least 2 days after the switch. Then start the task by hand, which only reports: `aws ecs run-task --cluster alr-<place>-api --launch-type FARGATE --task-definition alr-<place>-cleanup --network-configuration "awsvpcConfiguration={subnets=[<PublicSubnetIds>],securityGroups=[<ServerSecurityGroupId>],assignPublicIp=ENABLED}"` (both values are outputs of the `api` stack), and read `aws logs tail /alr/<place>/cleanup --since 1h`. The count is right only if the task reads the same database as the server.

**Tidy up.** Hand-made and pre-deploy copies are never deleted by themselves. About 0.09 US dollars a month for each GB above what AWS includes. Once a month, delete the ones older than the last three good releases: RDS, Snapshots, Manual.

## 3. When to change each secret

**At once** when it was shown to someone who should not have it, or when a person who could read it leaves. **Otherwise once a year,** in a quiet hour, Preview first. AWS does not do it by itself in our setup, so put one yearly reminder in the company calendar: "Change the secrets of Al Leith Racing", with a link to this page. Write the date below on the day it is done.

| Secret | How | What people notice | Last changed |
|---|---|---|---|
| Database password of the server, `alr/<place>/database/server` | New value (below), then run **Deploy backend** once for the place, with the commit that runs there now (its last green run shows it). An empty field would send the newest code | New database connections can fail for some minutes, until the new server runs | Preview: made 2026-12-21 |
| Database password of the migration user, `alr/<place>/database/owner` | The same | Nothing | Preview: made 2026-12-21 |
| Master password of the database, `alr/<place>/database/master` | In RDS and in the secret together ([aws-setup.md](../../mobile/docs/aws-setup.md#preview-and-production-the-server-as-code-written-2026-12-20-decision-0098-preview-deployed-2026-12-21-production-not-yet), number 10). Ask for the exact steps first | Nothing, but the next deploy fails if the two differ | Preview: made 2026-12-21 |
| Origin secret between gateway and server, `alr/<place>/api/origin-secret` | The six steps in [infra/README.md](../../infra/README.md#the-origin-secret-who-can-read-it-and-how-to-change-it) | The app does not work for a few minutes, between the new gateway and the restarted server | Preview: made 2026-12-21 |
| OpenAI key, `alr/<place>/api/openai-key` | Make the new key at OpenAI, put it in as in step 22 of [go-live.md](../../mobile/docs/go-live.md), restart the server (below), try one translation, then delete the old key at OpenAI | Nothing | |
| Apple push key (kept inside Amazon SNS) | Make a second key at Apple, put it in every push application that uses it, send a test, and only then revoke the old one. Midline Hub may use it too: ask first | Nothing, if done in this order | Made 2026-12-21 |
| Google's key for Android push (kept inside Amazon SNS) | New key in the Firebase project, put it in the push application, then delete the old one | Nothing: Android push is not built yet | Made 2026-12-22 |
| Apple key for building and uploading the app | Revoke it after each use, make a new one next time | Nothing | Revoked after each use |
| Passwords of the review accounts | After a review, never during one ([store-review-access.md](../../mobile/docs/store-review-access.md#changing-a-review-password-after-a-review)) | A reviewer cannot sign in if it is done too early | |

GitHub has no AWS key to change: each deploy gets a pass that ends within an hour.

**A new random value,** made and stored without showing it (for the two database passwords and the origin secret):

```sh
aws secretsmanager put-secret-value --secret-id <the secret> --secret-string "$(aws secretsmanager get-random-password --password-length 48 --exclude-punctuation --query RandomPassword --output text)"
```

**Restart the server,** so that it reads a new value:

```sh
aws ecs update-service --cluster alr-<place>-api --service alr-<place>-api --force-new-deployment --query service.status
aws ecs wait services-stable --cluster alr-<place>-api --services alr-<place>-api
```

**Check after every change:** `https://<the server's address>/ready` answers 200, and one sign-in in the app works. Never open a secret to look at it, and never paste one in the chat.
