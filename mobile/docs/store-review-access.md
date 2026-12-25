# Store review and tester access

**In plain words:** this page says who uses which copy of the system, and exactly what to type into App Store Connect and Google Play so the store reviewers can open the members' area. The short version: **people who test the app before it is released use the preview app and the preview system, which has the public content and no made-up data ([decision 0108](./decisions/0108-preview-has-no-sample-data.md)). The stores' own reviewers test the real app, because that is the file they approve, so they use the production system with three accounts made only for them.** Nothing from preview ever reaches production.

**State (2026-12-24):** the preview system is deployed and has its first system admin and the public content; its first iOS build reached TestFlight and was opened on the owner's iPhone ([aws-setup.md](./aws-setup.md), step 22). The production system is not deployed yet, so its review accounts are created on the day it exists. Reasons: [decision 0100](./decisions/0100-sample-data-only-in-preview.md) and [0093](./decisions/0093-app-builds-per-environment.md).

## Who uses what

| Who | App they install | System it talks to | Data | How they sign in |
|---|---|---|---|---|
| The team, daily work | Development build (`com.alleithracing.app`) | Our server on this computer and the development AWS account | Fake | The three development accounts ([local-accounts.md](./local-accounts.md)) |
| Testers: TestFlight (internal and external) and Google Play internal and closed testing | **Al Leith Preview** (`com.alleithracing.app.preview`), EAS profile `preview` | The **preview** AWS account (`api-preview.al-leithracing.com`) | The public content only, plus whatever testers add ([decision 0108](./decisions/0108-preview-has-no-sample-data.md)) | Accounts the owner invites in the preview system |
| Apple App Review and Google Play review of the **store listing** | **Al Leith Racing** (`com.alleithracing.app`), EAS profile `production`, the exact file that will ship | The **production** AWS account (`api.al-leithracing.com`) | The real public content, and the review accounts' own content | Three review accounts the owner invites in production |
| Real members, after release | Al Leith Racing from the stores | Production | Real | Accounts the system admin invites |

**Why reviewers cannot use preview.** Both stores review the file that will be released, and Apple's rule 2.1 asks us to "turn on your back-end service" for it. A store build that quietly switches to another server for reviewers is rejected or flagged, so we never build one (decision 0093 turned that option down). The production app therefore talks only to production, and the review accounts live there.

**Check against the deploy plan (2026-12-20).** This agrees with the plan's decision D1 and section 4.1, with the three builds in [environments.md](./environments.md) and with `eas.json`. Two corrections to older wording were made: the preview app is called "Al Leith Preview" on the phone (the plan said "ALR Preview"), and TestFlight's external testers are reviewed by Apple against the **preview** app with a **preview** account, not the production review account ([releasing.md](./releasing.md), part 6).

## What a review account may see

There are three review accounts: **Review Owner** (an owner), **Review Trainer** (a trainer) and **Review Delete**, a second owner used only to try Delete account. None is the system admin, so a reviewer cannot change the stable's data or other people's accounts.

Our server marks all three as **review accounts** and keeps them apart from the members, in both directions ([decision 0125](./decisions/0125-review-accounts-are-a-closed-group.md), rule R38):

| | A review account | A member |
|---|---|---|
| Updates, horses, races, a trainer's wins, the Trainers list and profiles | Only those of review accounts | Never those of review accounts |
| Likes, comments, replies, "Seen by" and every number | Only from review accounts | Never from review accounts |
| Notifications and push | About review accounts, and public news (a new public win, a race day) without the admin's name | Never about a review account |
| A link to something of the other side | "Not found", like a link that never existed | The same |
| Public pages, race days, the horse game | Like everyone | Like everyone |

- So a review owner sees **only what the review accounts make**: the review trainer's few clearly named samples, with free stock video or a plain photo, no real person's face or data, and the comments under them.
- The system admin sees both, and "Review account" on all three in Members, on their pages and in the Admin record. A reviewer's report is in Reports, but does not ring the admin's bell.
- The mark is given in the invite and **nobody can change it later**, the admin and the account itself included.
- Keep them: the stores check again on every update. We never delete them; a reviewer may delete Review Delete, and then it is invited again.

## How the owner makes a review account (production)

The owner makes every AWS click and every store entry; Claude never does ([root `CLAUDE.md`](../../CLAUDE.md)).

1. Install the first **production** build (from TestFlight internal testing or Play internal testing, which need no store review) and sign in as the production system admin, made with a one-time task on AWS ([go-live.md](./go-live.md), step 35).
2. Account, Admin, Members, Invite. Name **Review Owner**, role **Owner**, an e-mail address the company controls (a plus-address such as `<company mailbox>+review-owner@<domain>` works), and **turn on "Review account"**. Tap Send: the question must say "Review account: it sees only other review accounts." If it does not, tap Cancel and turn the switch on. Repeat for **Review Trainer**, role **Trainer**, and for **Review Delete**, role **Owner** (`<company mailbox>+review-delete@<domain>`). The invitation e-mail holds a temporary password that lasts **7 days**.
3. In Members, check that **all three** say "Review account" under the name. If one does not, open it, tap Delete account, and invite it again with the switch on. Do this before anyone signs in with it.
4. On a phone, for each of the three, sign in with the temporary password and **choose the real password** (the Set your password screen). The account then shows as "Confirmed" in Cognito. A temporary password left unused would expire and get the app rejected. Choose a long password of your own; no one-time codes are asked anywhere (multi-factor sign-in is off, and Face ID is optional after signing in).
5. Agree to the community rules on the first sign-in, as every member does.
6. Sign in as **Review Trainer**: add two sample horses ("Review Horse One", "Review Horse Two"), post a short **video** on the first and one more update (a photo or a video) on the second, and add one race at least a month ahead. Keep the posts plain and non-sensitive.
7. Sign in as **Review Owner**: check that these appear, and nothing else. **Play the video** and write one short **comment** on it.
8. Sign in as **Review Trainer** again: **reply** to the comment, and check that the video's update shows "Seen by 1 member". The reviewer then has a comment to answer or report, and "Seen by" to open.
9. **Review Delete** posts nothing. Put all three passwords in the company password manager. Never in the repository, chat or documents.

## What to paste in the stores

The texts live in one place, [store-listing.md](./store-listing.md), so they cannot drift apart. Both stores read English. E-mails and passwords are typed only in the store's own form.

- **Apple:** App Store Connect, the version, App Review Information: sign-in required **on**, the Review Owner's e-mail and password, and the [review notes](./store-listing.md#review-notes), which hold the Review Trainer's. In the pasted notes, under DELETE ACCOUNT, replace the sentence that starts "If you try it" with: "To try it, please use [REVIEW DELETE EMAIL] with [ITS PASSWORD], an account made only for that."
- **Google:** Play Console, App content, **Sign-in details**: part of the app is restricted, then one set for each of the three accounts ([texts](./store-listing.md#sign-in-details)); the text for Review Delete says "Only for trying Delete account. Sign in the same way." A fourth set for Google's automatic test before launch is optional: a separate account made the same way, because the test may sign in often.
- Sign-in details must work at all times, from any country, with no expiry (Google's rule, [releasing.md](./releasing.md)). The live firewall must not block countries.

### TestFlight external testers and Play internal or closed testing: the **preview** app

- In App Store Connect, the **Al Leith Preview** app record, Test Information: sign-in required, a preview owner account and a preview trainer account made as below, and a note saying the app is a test copy that holds only what the testers add.
- In Google Play, the preview app's testers list is by e-mail. Each tester needs their own invited account in the preview system.

## How the owner prepares preview (testers)

Once the preview system is deployed (steps with the commands: [backend deploy.md](../../backend/docs/deploy.md#order-in-a-new-environment)):

1. Run the migration, make the first system admin and sign in once to choose its password.
2. Run the public content task. Preview has **no sample data** ([decision 0108](./decisions/0108-preview-has-no-sample-data.md)), so the members' area starts empty.
3. In the preview app, as the admin: Account, Admin, Members, Invite one account per tester (a trainer adds the first horses, races and updates; an owner then sees them). Give each tester their e-mail and tell them to sign in within 7 days and choose a password.
4. For TestFlight external review, invite a **Preview Review Owner** and **Preview Review Trainer** the same way, with "Review account" on, and paste them into Test Information.

## Changing a review password after a review

Apple warns that credentials that "expire or change before your review starts" can reject a submission. So:

1. Change a password only **after** the store has finished reviewing (approved or rejected), never while a submission is waiting.
2. Sign in to the production app as the review account, Settings, Change password (the current one, then a new one of at least 12 characters twice). Our server never sees either password.
3. Put the new password in the company password manager, then in App Store Connect and Play Console **before the next submission**.
4. If a reviewer deleted an account (it should be Review Delete), the system admin invites the same e-mail again (Members, Invite, **"Review account" on**), and steps 3 to 5 of "How the owner makes a review account" are repeated. A new password goes into the password manager and both stores, as in step 3 above. For Review Owner, repeat steps 7 and 8 too (the comment and its reply went with the account). For Review Trainer, repeat steps 6 to 8 (the horses, posts and race went with it).
5. If a password was shared by mistake, change it at once and check the admin record (Account, Admin, Record) for what the account did.

## What keeps the two systems apart

| Layer | Preview | Production | What it means |
|---|---|---|---|
| AWS account | Own account | Own account | Keys, roles, bills and permissions cannot cross. Nothing in one account can reach the other's database |
| Database (RDS) | Own, in the preview account | Own, in the production account | A preview server has no password for the production database and cannot reach it |
| Sign-in pool (Cognito) | Own pool and app client | Own pool and app client | A tester's pass is signed by another pool: the production server accepts only its own pool and client, so it turns a preview pass away |
| File storage (S3) | Own bucket | Own bucket | Photos and videos stay apart |
| Server address | `api-preview.al-leithracing.com` | `api.al-leithracing.com` | The app is built for one address |
| Server setting | `APP_ENV=preview` | `APP_ENV=production` | A deployed server without it does not start; the place name stays checked on every server (decision 0100, updated by 0108) |
| The app | Own name, ID, link scheme and update channel | Store app | Preview sits beside the store app on a phone and is never released as it |
| Build guard | Stops a preview build whose address or pool is production's or is not named preview | Stops a production build whose address or pool is development's, preview's, a computer or a non-https one | A test build cannot be sent to a store by mistake: the build fails in seconds with a list of what is wrong ([environments.md](./environments.md)) |

The guard knows the exact pool IDs and addresses only after each system exists: the day it does, they are added to `KNOWN` in `app.config.ts` ([decision 0093](./decisions/0093-app-builds-per-environment.md)). Preview's are in since 2026-12-21; until production exists, its build is only checked by shape.

## Checklist before each store submission

- [ ] The production system is up, and all three review accounts sign in on a phone with the production build.
- [ ] All three show "Confirmed" in Cognito; the passwords in the password manager match the stores.
- [ ] All three say "Review account" in Members.
- [ ] The review trainer's sample posts are there, and the review owner sees nothing else.
- [ ] The comment and the reply are there, the video shows "Seen by" to the review trainer, and the sample race is still ahead.
- [ ] The notes and sign-in details from [store-listing.md](./store-listing.md) are pasted in both stores, with Review Delete's added and a working contact.
- [ ] The firewall does not block countries.
- [ ] The preview app's Test Information holds the preview accounts, not the production ones.
