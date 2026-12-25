# Runbook: what to do when it matters

**In plain words:** four jobs that must be done calmly and in the right order: cutting off an account at once, copying the database before a risky change, changing a secret ([issue #558](https://github.com/scottii333/al-leith-racing/issues/558)), and bringing the database back. The owner does every AWS step; Claude explains and checks.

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
| A normal production deploy through GitHub | Made by itself, named `alr-production-predeploy-...`. Removed by the weekly tidy-up below, or by a later deploy once it is older than 14 days |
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

**Going back** is [section 4](#4-bring-the-database-back). Stop and decide together first: often a new change file that repairs the mistake is the better way.

**Before the server uses a restored or rebuilt database, switch off the nightly clean-up.** The clean-up deletes the files that no row names ([decision 0122](../../mobile/docs/decisions/0122-nightly-clean-up.md)), so photos and videos that the new database does not know, like those posted after the copy, look unused to it.

1. AWS console, **Amazon EventBridge**, **Scheduler**, **Schedules**: disable `alr-<place>-cleanup`. Then `aws scheduler get-schedule --name alr-<place>-cleanup --query State` says `DISABLED`.
2. While it is off, look after every deploy that it still is. Its alarm `alr-<place>-CleanUpMissed` mails after two days, which is expected.
3. Enable it again only after checking that nothing still needed would go. A file is counted only once it is 2 days old, so wait at least 2 days after the switch. Then start the task by hand, which only reports: `aws ecs run-task --cluster alr-<place>-api --launch-type FARGATE --task-definition alr-<place>-cleanup --network-configuration "awsvpcConfiguration={subnets=[<PublicSubnetIds>],securityGroups=[<ServerSecurityGroupId>],assignPublicIp=ENABLED}"` (both values are outputs of the `api` stack), and read `aws logs tail /alr/<place>/cleanup --since 1h`. The count is right only if the task reads the same database as the server.

**Tidy up, once a week.** The privacy policy says database backups are kept for 14 days. A production deploy deletes its own `alr-production-predeploy-...` copies that are older than that, and no other copy. But a deploy does not run on a timetable and never touches a hand-made copy.

So once a week, in production **and** in Preview, open RDS, Snapshots, Manual, and delete every copy that is 7 days old or more, made by hand or by a deploy. Seven and not 14, because a copy that is 13 days old at one check would be 20 days old at the next. Put a weekly reminder in the company calendar: "Delete old database copies of Al Leith Racing", with a link to this page. A copy costs about 0.09 US dollars a month for each GB above what AWS includes.

A deploy that cannot delete an old copy shows a yellow warning and goes on. Delete the copy by hand, then check that the production `pipeline` stack is deployed from the newest `main` (step 29 of [go-live.md](../../mobile/docs/go-live.md)).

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

## 4. Bring the database back

Use this when data was lost or damaged and a new change file cannot repair it. AWS never puts a copy over the running database: it makes a **new** one, and everything written after the chosen moment is missing in it. So decide together first. The new database gets the old one's name, so the server finds it at the same address ([AWS's way](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_RenameInstance.html#USER_RenameInstance.RR)). The app shows errors from step 4 until the new database runs. These steps were checked against `infra/lib/stacks/data-stack.ts` and AWS's pages, but **not tried in an account yet**: practise them once on Preview ([go-live.md](../../mobile/docs/go-live.md), step 41).

1. **Keep things still.** No **Deploy backend** run is busy, and you start none. In Preview, merge no server change. Disable the schedule `alr-<place>-cleanup` (EventBridge Scheduler), so the nightly clean-up deletes nothing meanwhile: `aws scheduler get-schedule --name alr-<place>-cleanup --query State` then says `DISABLED`.
2. **Choose the copy, or the moment.** After a bad change file, take the copy made just before it: the `predeploy` one in production; in Preview, the one made by hand ([section 2](#2-copy-the-database-before-a-risky-change)), because its deploys make none. With no such copy, or for other damage, choose a moment just before the damage. A moment can be up to 14 days back (1 day in Preview) and is written in UTC, which is UAE time minus 4 hours: `2027-01-31T08:15:00Z`.

   ```sh
   aws rds describe-db-snapshots --db-instance-identifier alr-<place>-database --query 'DBSnapshots[].[DBSnapshotIdentifier,SnapshotCreateTime,SnapshotType]' --output table
   ```

3. **Note three settings** that the new database must get. Stay in this terminal window: step 5 uses them. You see three names.

   ```sh
   read -r SUBNETS DOOR SETTINGS <<< "$(aws rds describe-db-instances --db-instance-identifier alr-<place>-database --query 'DBInstances[0].[DBSubnetGroup.DBSubnetGroupName,VpcSecurityGroups[0].VpcSecurityGroupId,DBParameterGroups[0].DBParameterGroupName]' --output text)"
   echo "$SUBNETS / $DOOR / $SETTINGS"
   ```

4. **Rename the old database.** The app stops working now. Wait about 10 minutes, then run the second line until it says `available` ("DBInstanceNotFound" means wait).

   ```sh
   aws rds modify-db-instance --db-instance-identifier alr-<place>-database --new-db-instance-identifier alr-<place>-database-old --apply-immediately --query DBInstance.DBInstanceStatus
   aws rds describe-db-instances --db-instance-identifier alr-<place>-database-old --query 'DBInstances[0].DBInstanceStatus'
   ```

5. **Make the new one.** From a copy:

   ```sh
   aws rds restore-db-instance-from-db-snapshot \
     --db-instance-identifier alr-<place>-database \
     --db-snapshot-identifier <the copy> \
     --db-subnet-group-name "$SUBNETS" --vpc-security-group-ids "$DOOR" \
     --db-parameter-group-name "$SETTINGS" --no-publicly-accessible \
     --copy-tags-to-snapshot --enable-cloudwatch-logs-exports postgresql upgrade \
     --deletion-protection --query DBInstance.DBInstanceStatus
   ```

   Or from a moment:

   ```sh
   aws rds restore-db-instance-to-point-in-time \
     --source-db-instance-identifier alr-<place>-database-old \
     --target-db-instance-identifier alr-<place>-database --restore-time <the moment> \
     --db-subnet-group-name "$SUBNETS" --vpc-security-group-ids "$DOOR" \
     --db-parameter-group-name "$SETTINGS" --no-publicly-accessible \
     --copy-tags-to-snapshot --enable-cloudwatch-logs-exports postgresql upgrade \
     --deletion-protection --query DBInstance.DBInstanceStatus
   ```

   In Preview, leave out `--deletion-protection`. If AWS refuses, correct the line and type it again, or give the old database its name back (step 4 with the two names swapped). Then wait, and run the line again if it gives up:

   ```sh
   aws rds wait db-instance-available --db-instance-identifier alr-<place>-database
   ```

6. **Give it the other settings.** In Preview the number of backup days is `1`. Add `--multi-az` if `databaseMultiZone` is on in `infra/lib/config/environments.ts`.

   ```sh
   aws rds modify-db-instance --db-instance-identifier alr-<place>-database --max-allocated-storage 100 --backup-retention-period 14 --preferred-backup-window 22:00-22:30 --preferred-maintenance-window sun:23:00-sun:23:30 --apply-immediately --query DBInstance.DBInstanceStatus
   ```

7. **Run Deploy backend** (GitHub, Actions, Run workflow, branch `main`) for the place, with a full commit ID, and approve it in production. If a change file or new server code caused the damage, take the commit that ran before that change came in. If not, take the one that runs now, so no later fix is lost. The green runs show both. It gives the two database users today's passwords, runs the change files up to that commit and restarts the server. If it says the password of `alr_admin` is wrong, that password was changed after the copy: stop and ask. A change file or server code that caused the damage must leave `main` before the next deploy, or it runs again.
8. **Check.** You see `available`, `false`, `true`, `true` (Preview `false`), `14` (Preview `1`), `100`, and the second and third name of step 3. Then do the check at the end of section 3.

   ```sh
   aws rds describe-db-instances --db-instance-identifier alr-<place>-database --query 'DBInstances[0].[DBInstanceStatus,PubliclyAccessible,StorageEncrypted,DeletionProtection,BackupRetentionPeriod,MaxAllocatedStorage,VpcSecurityGroups[0].VpcSecurityGroupId,DBParameterGroups[0].DBParameterGroupName]'
   ```

9. **Redo what the copy does not know.** Compare Cognito (User pools, `alr-<place>-members`, Users) with Account, Admin, Members. A member with no Cognito user deleted their account after the moment: delete it again. A switched-off user shown as active was removed after it: remove access again. A Cognito user who is not a member was invited after it: delete that user in Cognito, then invite again. Updates and comments removed after the moment are back too.
10. **Turn the clean-up on again**, after deciding about photos and videos posted after the moment. The database no longer knows them, so where deleting is on, the clean-up removes them once they are 2 days old (a hidden copy stays 14 more days in production).

**The old database** stays until you agree that nothing in it is needed. It holds members' data and costs about 14 US dollars a month in production, so decide within 14 days, the time the privacy policy gives backups. Deleting it is its own step, never part of these. After the practice on Preview: `aws rds delete-db-instance --db-instance-identifier alr-preview-database-old --skip-final-snapshot`.
