# Go live: the road to the App Store and Google Play

**In plain words:** one list, in order, from an empty production project to "both stores can review the app", and then to the release. Each step says why, what to click or type, what you should see, what it costs, what can go wrong and how we check it. The reasons and the long explanations stay in the linked pages.

**State (2026-12-26):** Preview runs on AWS and its app is on the owner's iPhone. In production the owner has done steps 5 to 7 and 10 to 12: the budget, the AWS tool's helper, the private network and the sign-in pool exist. There is no database, file store or server there yet. The app knows production's sign-in (step 14), and the Apple app record exists. Nothing has been sent to a store. The commands of the steps not yet run were checked against the code in `infra/` with a made-up account number only.

## How to use it

- **One step at a time.** The owner makes every AWS, GitHub, Expo, Apple and Google click. Do one step, compare with "You see", say "done", and wait for the check before the next one. Write the date in the table on the day it is done.
- **The check lines only read.** Run them in your own terminal and paste the answer in the chat; Claude compares it with the code. Production is never connected to Claude.
- **Never paste a password or a key in the chat.** The numbers and addresses that AWS prints are not passwords. The account number may go in the chat, never in the repository, because the repository is public.
- **Prices** are US dollars a month, before tax, from AWS's price list for Stockholm (read 2026-12-24). "So far" is what production costs a month once that step is done.
- A button may be worded a little differently on the screen. When something does not match, stop and ask.

## The whole list

"Today" means nothing stands in the way. Otherwise the step it waits for is named.

| # | Step | Who | When | Adds | So far | Done |
|---|---|---|---|---|---|---|
| 1 | Answer the open questions | Owner | Today | 0 | 0 | No |
| 2 | Check the policy, the Terms and the Arabic | Claude | Today | 0 | 0 | No |
| 3 | Try everything in the Preview app | Owner | Today | 0 | 0 | No |
| 4 | Finish the code the release needs | Claude | Today | 0 | 0 | No |
| 5 | Check the production project | Owner | Today | 0 | 0 | 2026-12-26 |
| 6 | The monthly budget | Owner | After 5 | 0 | 0 | 2026-12-26 |
| 7 | Sign in on the Mac, and the settings file | Owner | After 5 | 0 | 0 | 2026-12-26 |
| 8 | The certificate of our address | Owner | After 7 | 0 | 0 | No |
| 9 | Prove our domain to the email service | Owner | After 5 | 0 | 0 | No |
| 10 | The helper of the AWS tool | Owner | After 7 | Cents | Cents | 2026-12-26 |
| 11 | `network`: the private network | Owner | After 10 | Under 1 | Under 1 | 2026-12-26 |
| 12 | `auth`: sign-in | Owner | After 10 | 0 | Under 1 | 2026-12-26 |
| 13 | `media`: photos and videos | Owner | After 10 | Cents | Under 1 | No |
| 14 | Tell the app about the live sign-in | Claude | After 12 | 0 | Under 1 | 2026-12-26 |
| 15 | Apple: agreement, app ID, app record | Owner | Today | 0 | Under 1 | 2026-12-26 |
| 16 | Apple push, connected to AWS | Owner | After 1, 7, 15 | 0 | Under 1 | No |
| 17 | Google: the app and its package name | Owner | Today | 0 | Under 1 | No |
| 18 | Fill in both stores' forms | Owner | After 1, 2, 4 | 0 | Under 1 | No |
| 19 | Paid plan and the 100 dollar limit | Owner | After 11, 12, 13 | 0 | Under 1 | No |
| 20 | `data`: the database | Owner | After 19 | 15.50 | About 16 | No |
| 21 | `api` without a server, and the alarm mail | Owner | After 8, 16, 20 | 2 | About 18 | No |
| 22 | The key for Arabic translation | Owner | After 21 | By use | About 18 | No |
| 23 | The first server image | Owner | After 21 | Cents | About 18 | No |
| 24 | Build the tables | Owner | After 23 | 0 | About 18 | No |
| 25 | Start the server | Owner | After 22, 24 | 15 | About 33 | No |
| 26 | Point our address at the server, and test it | Owner | After 25 | 0 | About 33 | No |
| 27 | Load the public content | Owner | After 26 | 0 | About 33 | No |
| 28 | Lock production in GitHub | Owner | After 1 | 0 | About 33 | No |
| 29 | `pipeline`: let GitHub deploy | Owner | After 27, 28 | 0 | About 33 | No |
| 30 | The first deploy by GitHub | Owner | After 29 | Cents | About 33 | No |
| 31 | The live settings in Expo | Owner | After 14, 26 | 0 | About 33 | No |
| 32 | Check a fresh build against the store rules | Claude | After 4, 31 | 0 | About 33 | No |
| 33 | iPhone build to TestFlight | Owner | After 15, 30, 32 | 0 | About 33 | No |
| 34 | Android build to Google's internal test | Owner | After 17, 30, 32 | 0 | About 33 | No |
| 35 | The first system admin | Owner | After 33 or 34 | 0 | About 33 | No |
| 36 | The review accounts | Owner | After 4, 35 | 0 | About 33 | No |
| 37 | Try everything with the store builds | Owner | After 36 | 0 | About 33 | No |
| 38 | Pictures | Both | After 37 | 0 | About 33 | No |
| 39 | The last checklist | Claude | After 18, 38 | 0 | About 33 | No |
| 40 | **Send both apps to review** | Owner | After 39 | 0 | About 33 | No |
| 41 | While the stores review | Both | After 40 | See step | About 35 | No |
| 42 | Release in both stores | Owner | After approval and 41 | 0 | About 35 | No |
| 43 | After the release | Both | After 42 | 0 | About 35 | No |

"About 35" is the estimate with logs, photos and calls of a small group ([decision 0121](./decisions/0121-production-starts-small.md)). It does not hold the web firewall (step 41).

**What can be done today, in this order:** 1, 2, 3, 5 to 13, 15 and 17 (step 5 is only a look). Together they cost less than 1 dollar a month. The first step that costs real money is 20.

## Part 1. Answers and checks

### 1. Answer the open questions

Some later steps cannot start without these answers.

1. Read the table in [store-listing.md](./store-listing.md#what-still-waits-for-the-owner) and answer each line in the chat. Line 1 (push in the first release) decides step 16.
2. Choose the name of GitHub's lock for production. It decides step 28:

| Choice | Good | Cost |
|---|---|---|
| Keep `production`, the name in today's code | Nothing to build. GitHub already has this Environment | Vercel made it and uses it too. If it is ever deleted and Vercel makes it again, it comes back without our rules |
| A name of our own, `production-server` (advice) | Only our deploy uses it | One small code change, merged before step 29 |

### 2. Check the policy, the Terms and the Arabic (Claude)

Both stores ask for a privacy policy, and it must be right in both languages. The owner decided on 2026-12-26 that no lawyer and no hired Arabic reader is needed: Claude checks both. Claude's check is not legal advice, so a legal mistake is still the company's.

1. Claude reads the privacy policy and the Terms against what the app and the server really do ([privacy-facts.md](./privacy-facts.md)).
2. Claude reads the Arabic of the app, of both pages and of the store texts.
3. You answer what only you can decide ([#566](https://github.com/scottii333/al-leith-racing/issues/566)). A change to the two pages goes out only with your yes, because merging it publishes the website.

### 3. Try everything in the Preview app

Production runs the same code as Preview. A mistake found here costs nothing.

1. Say yes to the newest update of the Preview apps.
2. On a real iPhone and a real Android phone, try the game, Arabic, notifications, and Delete account with a throw-away account. What to try, and what is already proven: [testing.md](./testing.md).
3. Write what looks wrong in the chat.

### 4. Finish the code the release needs (Claude)

- Correct four facts in the app ([#248](https://github.com/scottii333/al-leith-racing/issues/248)) and [what does not match yet](./store-listing.md#what-does-not-match-yet), the privacy policy too.
- Review accounts are kept apart from the members: built ([decision 0125](./decisions/0125-review-accounts-are-a-closed-group.md)).
- Android permissions and the other points of [#133](https://github.com/scottii333/al-leith-racing/issues/133). They change the native app, so they are merged before steps 33 and 34.

## Part 2. The free part of production on AWS

The same steps were done for Preview in December 2026; what happened there is in [aws-setup.md](./aws-setup.md#the-preview-account-made-2026-12-20-decision-0104).

### 5. Check the production project

A project is a separate AWS account. Live data then never shares a place with test data ([decision 0115](./decisions/0115-production-in-stockholm.md)). You already made it, so do not make a second one.

1. Open [settings.aws.com](https://settings.aws.com/), then **Project**, **Al Leith Racing Production**.
2. **Overview**, **Additional Info**. Read the Region and the account number (12 digits), and send both in the chat.

**You see:** the Region is Europe (Stockholm), `eu-north-1`.
**Can go wrong:** another Region: stop, make nothing in it, and say so. A button **Explore advanced features** or **Activate advanced features**: never press it. Activating [cannot be undone and removes every spend limit](https://docs.aws.amazon.com/accounts/latest/reference/activate-advanced-features.html).
**Check:** the check line of step 7 shows the same account number.

### 6. The monthly budget

AWS sends a mail when the bill grows. A budget only warns, it never stops anything. We expect about 35 a month, so 45 leaves a little room.

1. In the production project open **Billing and Cost Management**, **Budgets**, **Create budget**.
2. **Customize (advanced)**, **Cost budget**, **Next**.
3. Budget name `alr-production-monthly`, Period **Monthly**, **Recurring budget**, **Fixed**, amount `45`. **Next**.
4. **Add an alert threshold**, four times, each with the company mailbox: 50% Actual, 80% Actual, 100% Actual, 100% Forecasted. **Next**.
5. No actions. **Next**, then **Create budget**.
6. Open the mail from AWS and confirm the address, if one comes.

**Check:** `aws budgets describe-budgets --account-id $ALR_ACCOUNT_ID --query 'Budgets[].[BudgetName,BudgetLimit.Amount]'` (after step 7).

### 7. Sign in on the Mac, and the settings file

Every later command needs the same few values. Written once in a file, none can be forgotten. The file holds addresses and names only, never a password, and it stays on your Mac.

1. Open a **new** terminal window: the one used for Preview still holds Preview's values. Type `aws login --profile al-leith-racing-production`. If it asks for the AWS Region, type `eu-north-1` (it offers `us-east-1`). The browser opens: choose the project **Al Leith Racing Production**. If it asks to set up AWS skills for your AI agent, answer `n`.
2. Paste this whole block in the terminal, once. It makes the file. Pasted a second time, it empties the values you filled in:

```sh
cat > ~/.alr-production <<'END'
# Production of Al Leith Racing. Addresses and names only, never a password.
export ALR_ENV=production
export AWS_PROFILE=al-leith-racing-production
export AWS_REGION=eu-north-1
export ALR_ACCOUNT_ID=     # step 5, the 12 digits
CERT=                      # step 8, the certificate's address (ARN)
ALARM=                     # the mailbox that gets the alarms
PUSH=                      # step 16, the push application's address (ARN)

# Reads one address that a stack printed, for example: alr-out api RepositoryUri
alr-out() { aws cloudformation describe-stacks --stack-name "alr-production-$1" --query "Stacks[0].Outputs[?OutputKey=='$2'].OutputValue" --output text; }

# Prints the image the server runs now. Every later deploy of the api stack needs it.
alr-image() { aws ecs describe-task-definition --task-definition "$(aws ecs describe-services --cluster alr-production-api --services alr-production-api --query 'services[0].taskDefinition' --output text)" --query 'taskDefinition.containerDefinitions[0].image' --output text; }

# Runs one command of our server once on AWS, waits, and prints how it ended. 0 is good.
alr-once() {
  local net="awsvpcConfiguration={subnets=[$(alr-out api PublicSubnetIds)],securityGroups=[$(alr-out api ServerSecurityGroupId)],assignPublicIp=ENABLED}"
  local over=$(node -p 'JSON.stringify({containerOverrides:[{name:"migrate",command:["node",...process.argv.slice(1)]}]})' -- "$@")
  local task=$(aws ecs run-task --cluster alr-production-api --launch-type FARGATE --task-definition alr-production-migrate --network-configuration "$net" --overrides "$over" --query 'tasks[0].taskArn' --output text)
  [[ $task == arn:* ]] || { echo "The task did not start. Paste the lines above in the chat."; return 1; }
  aws ecs wait tasks-stopped --cluster alr-production-api --tasks "$task"
  aws ecs describe-tasks --cluster alr-production-api --tasks "$task" --query 'tasks[0].containers[0].[exitCode,reason]' --output text
}
END
chmod 600 ~/.alr-production
```

3. Type `open -e ~/.alr-production`. Fill in the account number and the mailbox, directly after the `=`, without a space. Save. `CERT` and `PUSH` stay empty for now.
4. Do the lines below once now: they are the check of this step.

**Every time you work on production,** open a new terminal in the `infra` folder of the project (the line you type on ends with `infra %`) and type:

```sh
git switch main && git pull && npm ci
source ~/.alr-production
aws login --profile $AWS_PROFILE
aws sts get-caller-identity --query Account --output text
```

**You see:** the last line prints the 12 digits of the production project.
**Can go wrong:**

- Another number means another project: stop.
- "Profile ... is already configured to use session ...": another project was chosen in the browser. Answer `n`, and sign in again with the right one.
- Later, "Your session has expired" or "no credentials have been configured": the sign-in has ended. Type `aws login --profile $AWS_PROFILE` and then your last command again.
- `git` refuses: stop and paste the lines. The next steps would build old code.

After you change the file, type `source ~/.alr-production` again. **Use this terminal for production only and close it afterwards.** A Preview command typed here would go to the production account.
**Check:** the last line above.

### 8. The certificate of our address

The app may only talk to an address that proves it is ours, `https://api.al-leithracing.com`. AWS gives the certificate for free and renews it by itself.

1. In the production project, Region Stockholm, open **Certificate Manager**, **Request a certificate**, public.
2. Domain name `api.al-leithracing.com`. Leave export off (an exportable certificate costs money). **DNS validation**. Key algorithm RSA 2048. **Request**.
3. Open the certificate. It shows a CNAME name and a CNAME value.
4. In cPanel (Namecheap hosting) open **Zone Editor**, `al-leithracing.com`, **Manage**, add a **CNAME** record. In the name field put only the part before `.al-leithracing.com`; in the record field the whole CNAME value.
5. Copy the certificate's ARN into the settings file, after `CERT=`. Save, and type `source ~/.alr-production`.

**You see:** "Pending validation", then **Issued**. For Preview this took about 20 minutes. You can go on with the next steps while you wait: it must be **Issued** before step 25.
**Can go wrong:** a certificate made in another Region or project cannot be used, and the tool refuses it in step 21: its ARN must hold `eu-north-1`. AWS stops trying after 72 hours; then ask again. Never delete the CNAME, AWS renews the certificate with it.
**Check:** `aws acm describe-certificate --certificate-arn $CERT --query Certificate.Status` says `ISSUED`.

### 9. Prove our domain to the email service

Invitations and reset codes will come from our own domain. AWS checks new senders by hand, so ask now. It is free until we send (0.10 per 1,000 mails). Nothing in Parts 2 to 5 waits for it, because the sign-in service's own sender (about 50 mails a day) is enough for the admin and the review accounts.

1. In the production project, Region Stockholm, open **Amazon SES**, **Identities**, **Create identity**.
2. **Domain**, `al-leithracing.com`, leave the rest as it is (Easy DKIM). **Create identity**.
3. SES shows three CNAME records. Add all three in cPanel, as in step 8. Change none of the records that are already there: they carry the company's email.
4. When the identity says **Verified**: **Account dashboard**, **View Get set up page**, **Request production access**. Mail type **Transactional**, the website's address, contact language English, tick the box, **Submit**.

**You see:** a case at AWS. The first answer comes [within 96 hours](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html).
**Can go wrong:** AWS asks how we use it. Answer: only invitations and password codes, only to members the stable invited. AWS [lists SES in the Free plan](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html), but we have not tried it; if AWS refuses, do this step after step 19.
**Check:** `aws sesv2 get-account --query ProductionAccessEnabled` says `false` until AWS has said yes, then `true`. Do not wait for it: go on with step 10.

### 10. The helper of the AWS tool

Our AWS setup is written as code, and the tool that builds it (CDK) needs a small store and a few roles of its own, once per project.

```sh
npx cdk bootstrap aws://$ALR_ACCOUNT_ID/eu-north-1
```

**You see:** `Environment aws://.../eu-north-1 bootstrapped`.
**Can go wrong:** "Choose where to build" or "The AWS account number is missing": the settings file is not loaded (step 7).
**Check:** `aws cloudformation describe-stacks --stack-name CDKToolkit --query 'Stacks[0].StackStatus'` says `CREATE_COMPLETE`.

### 11. `network`: the private network

It makes the closed room for the database and the doors between the parts.

First the plan. It changes nothing. Paste what it prints in the chat and wait for the go:

```sh
npx cdk diff alr-production-network
```

In a plan of something new every change starts with `[+]` (a plain `+` in the tables), and the last line says `Number of stacks with differences: 1`. A line about "feature flags" is harmless.

Then build it. It lists the new permissions and asks `Do you wish to deploy these changes? (y/n)`: type `y` and press Enter.

```sh
npx cdk deploy alr-production-network --no-rollback
```

Every stack goes this way: the plan, the go, then the build. Never paste two blocks at once: the build would start before anyone has read the plan.

- **The question** comes only when permissions or network doors are added, so in every first deploy here except `auth` (step 12). With `n` it says "Deployment cancelled" and nothing is built.
- **`--exclusively`** is in the commands of steps 20, 21 and 25, because `data` and `api` stand on other stacks. Without it the tool takes those along too. With it, the plan and the build are about the one stack you named. Never leave it out: in step 21 the tool would also change the finished `network`.

**You see:** a green line with `alr-production-network` (about 1 minute in Preview).
**Can go wrong:** every first deploy in production uses `--no-rollback`. The reason, and what to do when one stops: [below](#when-a-first-deploy-stops).
**Check:** `aws cloudformation describe-stacks --stack-name alr-production-network --query 'Stacks[0].StackStatus'` says `CREATE_COMPLETE`, and `aws ec2 describe-nat-gateways --query 'NatGateways[].State'` shows `[]`, so none (one would cost about 33 a month).

### 12. `auth`: sign-in

It makes the live list of accounts. Nobody can sign up; people are invited. Free up to 10,000 people a month.

The plan:

```sh
npx cdk diff alr-production-auth
```

After the go, build it. There is no question this time, it starts at once:

```sh
npx cdk deploy alr-production-auth --no-rollback
```

**You see:** `UserPoolId` and `UserPoolClientId` (about 12 seconds in Preview). Paste both in the chat; they are public values that go in the app. Make no user yet: a first password lasts 7 days, and the app that can use it comes in step 33.
**Check:** `aws cognito-idp describe-user-pool --user-pool-id $(alr-out auth UserPoolId) --query 'UserPool.[Name,DeletionProtection,AdminCreateUserConfig.AllowAdminCreateUserOnly]'` says `alr-production-members`, `ACTIVE`, `true`.

### 13. `media`: photos and videos

It makes the private store for files, and a second one that keeps the record of who asked for which file. About 0.02 for each GB a month.

The plan:

```sh
npx cdk diff alr-production-media
```

After the go, build it, and answer `y`:

```sh
npx cdk deploy alr-production-media --no-rollback
```

**You see:** `MediaBucketName` (about 40 seconds in Preview).
**Check:** `aws s3api get-public-access-block --bucket $(alr-out media MediaBucketName)` shows four times `true`.

### 14. Tell the app about the live sign-in (Claude)

A production build is refused until our code knows the real sign-in service ([environments.md](./environments.md)). Claude adds the two values of step 12 to `KNOWN` in `mobile/app.config.ts`, in a small pull request.

## Part 3. The two stores

Company accounts at Apple and Google are checked since 2026-12-11 ([releasing.md](./releasing.md#accounts)).

### 15. Apple: agreement, app ID, app record

The app needs its own name card at Apple before a build can be uploaded.

1. [developer.apple.com/account](https://developer.apple.com/account): accept the newest agreement, if one is shown.
2. **Certificates, Identifiers & Profiles**, **Identifiers**. Open or make the App ID `com.alleithracing.app`. Tick **Push Notifications** (if push is in the first release). Save.
3. [App Store Connect](https://appstoreconnect.apple.com/), **Apps**, **New App**: iOS, name **Al Leith Racing**, language English (U.K.), bundle ID `com.alleithracing.app`, SKU `al-leith-racing`, full access (the values of [store-listing.md](./store-listing.md)).
4. In the app: **App Information**, **Apple ID** (a number). Paste it in the chat.

The number is 6852245686 and is in `eas.json` as `ascAppId` since 2026-12-26 (in Preview the upload crashed without it).

**Can go wrong:** the bundle ID can never be changed later. Never revoke the certificate or the push key: Midline Hub uses them too.

### 16. Apple push, connected to AWS

AWS needs Apple's key to send a notification to an iPhone. Skip this step if push is not in the first release.

1. In the production project, Region Stockholm, open **Amazon SNS**, **Mobile**, **Push notifications**, **Create platform application**.
2. Name `alr-production-ios`. Platform **Apple iOS/VoIP/MacOS**, push service **iOS**. Leave the sandbox box **empty**.
3. Authentication **Token**: the key file "Midline Push", its key ID, the team ID, and the bundle ID `com.alleithracing.app`.
4. Copy the application's ARN into the settings file, after `PUSH=`. Save, and type `source ~/.alr-production`.

**You see:** **Apple iOS (production)**, status Enabled.
**Can go wrong:** Apple lets you download a key file only once. If it is lost, ask first; do not make a new one alone.
**Check:** `aws sns list-platform-applications --query 'PlatformApplications[].[PlatformApplicationArn,Attributes.Enabled]'`.

### 17. Google: the app and its package name

1. [Play Console](https://play.google.com/console), **Create app**: name **Al Leith Racing**, English, app, free.
2. Under Android developer verification, look for `com.alleithracing.app`. It must say registered ([releasing.md](./releasing.md#owner-steps-for-the-two-store-apps)).

**Can go wrong:** "free" cannot be changed to paid later. That is what we want.

### 18. Fill in both stores' forms

Everything to paste is in [store-listing.md](./store-listing.md): the texts, privacy, age rating, content rating and Data safety. Two more choices:

- **Trader status:** done at Apple. Declare it at Google too.
- **Countries:** as answered in step 1.

## Part 4. The paid part of production on AWS

### 19. Paid plan and the 100 dollar limit

The Free plan refuses the 14 days of backups that live data needs. Do this just before step 20, because it has no undo.

1. [settings.aws.com](https://settings.aws.com/), **Billing**, **Upgrade**, **Get started**. Add the payment card (and the tax details, if asked). **Upgrade account**.
2. **Billing**, **Cost by project**, the production project, **Spend limit**, **Set limit**, custom, `100`, **Set spend limit**.
3. Leave the three early cost controls **unticked** (stop new resources, pause idle resources, pause the biggest costs). Each could stop the live server or database before the limit.

**You see:** the Paid plan, and a limit of 100 at the production project. The credits stay.
**Can go wrong:** the plan covers every project of the company, Midline Hub too, and [cannot be undone](https://docs.aws.amazon.com/accounts/latest/reference/upgrade-account.html). The limit counts costs before tax and without the credits. When it is reached [AWS stops the live app](https://docs.aws.amazon.com/accounts/latest/reference/create-spend-limit.html). To start again you raise the limit, and some parts may need a restart by hand. If nobody acts for 90 days, AWS deletes the data. AWS mails at 50, 75 and 90%: act on the first one.

### 20. `data`: the database

One small PostgreSQL database with 14 days of backups, encrypted, reached only by our server. It is protected against deleting.

The plan:

```sh
npx cdk diff alr-production-data --exclusively
```

After the go, build it, and answer `y`:

```sh
npx cdk deploy alr-production-data --exclusively --no-rollback
```

**You see:** about 11 minutes of waiting, then a green line.
**Price:** database 11.70, disk 2.40, its key 1.00 (about 1 more after each of the first two years, because the key is renewed every year), its password's place 0.40.
**Can go wrong:** "backup retention period exceeds the maximum available to free tier customers": the Paid plan is not active yet. Finish step 19 and type the same line again.
**Check:** `aws rds describe-db-instances --db-instance-identifier alr-production-database --query 'DBInstances[0].[DBInstanceStatus,PubliclyAccessible,StorageEncrypted,BackupRetentionPeriod,DeletionProtection]'` says `available`, `false`, `true`, `14`, `true`.

### 21. `api` without a server, and the alarm mail

The server starts from an image, and the image needs a place first. So this deploy makes everything around the server: the image store, passwords, permissions and the first five alarms. The permissions you are asked to approve include the nightly clean-up's: deleting members' files and, with push, forgetting unused phones ([decision 0122](./decisions/0122-nightly-clean-up.md)). It first runs in the night after step 25. `withServer=false` belongs to this one deploy only.

```sh
npx cdk diff alr-production-api --exclusively \
  -c apiCertificateArn=${CERT:?} \
  -c alarmEmail=${ALARM:?} \
  -c pushApnsApplicationArn=${PUSH:?} \
  -c withServer=false
```

After the go, the same with `deploy` and `--no-rollback`. Answer `y`:

```sh
npx cdk deploy alr-production-api --exclusively \
  -c apiCertificateArn=${CERT:?} \
  -c alarmEmail=${ALARM:?} \
  -c pushApnsApplicationArn=${PUSH:?} \
  -c withServer=false --no-rollback
```

Without push in the first release, write `-c pushApnsApplicationArn=none`, here and in step 25. Leaving the line out stops the tool.

Then the alarm mail:

1. Open the mail from AWS in the alarm mailbox and press **Confirm subscription**.
2. Test it: `aws cloudwatch set-alarm-state --alarm-name alr-production-DatabaseBusy --state-value ALARM --state-reason "Test by hand"`. A mail arrives. The alarm goes back by itself, without a second mail.

**You see:** `RepositoryUri` and more addresses (about 90 seconds in Preview).
**Price:** four secrets 1.60, five alarms 0.50.
**Can go wrong:** `CERT: parameter not set` means the settings file is not loaded, or that line in it is empty. Nothing was sent to AWS.
**Check:** `aws ecs describe-task-definition --task-definition alr-production-migrate --query taskDefinition.status` says `ACTIVE`, and `aws sns list-subscriptions-by-topic --topic-arn $(alr-out api AlarmTopicArn) --query 'Subscriptions[].Protocol'` shows `email`.

### 22. The key for Arabic translation

Our server asks OpenAI for the Arabic of the public content ([decision 0111](./decisions/0111-openai-key-in-secrets-manager.md)). Give production its own key, so it can be changed without touching Preview.

1. At OpenAI make a new key for production, and set a monthly spending limit.
2. In the terminal, one line at a time. After the first line paste the key and press Enter; nothing is shown:

```sh
read -rs KEY
aws secretsmanager put-secret-value --secret-id alr/production/api/openai-key --secret-string "$KEY"
unset KEY
```

**You see:** a name and a version, never the key.
**Can go wrong:** without the key, saving a trainer or a win says "Could not translate. Try again."
**Check:** `aws secretsmanager describe-secret --secret-id alr/production/api/openai-key --query LastChangedDate` shows today. It does not show the key.

### 23. The first server image

The image is our server, packed. GitHub sends every later one; the first is sent by hand. Docker Desktop must be open.

```sh
REPO=$(alr-out api RepositoryUri)
aws ecr get-login-password | docker login --username AWS --password-stdin "${REPO%%/*}"
docker build --platform linux/amd64 --provenance=false --sbom=false -t "${REPO}:bootstrap" ../backend
docker image inspect "${REPO}:bootstrap" --format '{{.Architecture}} {{.Os}}'
```

**You see:** `Login Succeeded`, and `amd64 linux` as the last line. If one of them is missing, stop here and paste the lines. Only when both are there, send it:

```sh
docker push "${REPO}:bootstrap"
```

**You see:** the parts being sent.
**Can go wrong:** "Cannot connect to the Docker daemon": open Docker Desktop and start this step again. The name `bootstrap` can be used once only. After a wrong push, tell Claude.
**Check:** `aws ecr describe-images --repository-name alr-production-api --query 'imageDetails[].imageTags'` shows `bootstrap`.

### 24. Build the tables

This one-time task makes the tables and the two database users. The server cannot start before it.

```sh
alr-once dist/database/migrate.command.js
```

**You see:** after about a minute, `0` and `None`.
**Can go wrong:** any other number: read the log line below. It is safe to run again.
**Check:** `aws logs tail /alr/production/migrate --since 15m` ends with `The database is up to date.`

### 25. Start the server

The same command as in step 21, with `serverImage=bootstrap` in place of `withServer=false`: start from the image of step 23. It adds the server, the gateway in front of it, our address, the nightly clean-up and six more alarms. Here the clean-up really deletes from its first night ([decision 0122](./decisions/0122-nightly-clean-up.md)).

```sh
npx cdk diff alr-production-api --exclusively \
  -c apiCertificateArn=${CERT:?} \
  -c alarmEmail=${ALARM:?} \
  -c pushApnsApplicationArn=${PUSH:?} \
  -c serverImage=bootstrap
```

After the go, build it and answer `y`. There is no `--no-rollback` this time: the stack exists now, so AWS can go back by itself if something fails.

```sh
npx cdk deploy alr-production-api --exclusively \
  -c apiCertificateArn=${CERT:?} \
  -c alarmEmail=${ALARM:?} \
  -c pushApnsApplicationArn=${PUSH:?} \
  -c serverImage=bootstrap
```

**You see:** `ApiDomainTarget`, needed in step 26 (about 3 minutes in Preview).
**Price:** server 9.90, its internet address 3.65, its private name 0.50, six alarms 0.60.
**Can go wrong:** the deploy waits long and then fails: the server does not start. Read `aws logs tail /alr/production/api --since 30m`; most often step 24 was not done. AWS goes back by itself and removes what this deploy made, the gateway's empty log too, so repair the cause and type the `deploy` lines again. "No export named `alr-production-network:...`": `--exclusively` was left out in step 21; stop and paste the line. If it still says that `/alr/production/api-gateway` "already exists", stop and ask. One mail `alr-production-CleanUpMissed` before the first night is normal.
**Check:** `aws ecs describe-services --cluster alr-production-api --services alr-production-api --query 'services[0].[runningCount,desiredCount]'` says `1` and `1`.

**Check on the first mornings after:** `aws logs tail /alr/production/cleanup --since 24h`. The line starts with "Clean-up finished.", its "Deleted" number is 0 or small next to "Files of members", and the files "over the limit" and "with an unknown name" are 0. After step 33, also check that the photos in the app still show. If one of these is not so, disable the schedule `alr-production-cleanup` (EventBridge Scheduler) and ask.

**From now on, every deploy of this stack uses exactly these three values, and the image that runs then** ([how](#the-values-and-what-happens-when-one-is-forgotten)). Never `bootstrap` again.

### 26. Point our address at the server, and test it

1. Type `alr-out api ApiDomainTarget` and copy the answer.
2. In cPanel, **Zone Editor**, add a **CNAME**: name `api`, record the copied address.
3. Wait until `dig +short api.al-leithracing.com CNAME` prints that address. Do not open `api.al-leithracing.com` before: some routers remember "does not exist" for a while.
4. Test, one line for each address:

```sh
curl -s -o /dev/null -w '%{http_code}\n' https://api.al-leithracing.com/health
curl -s -o /dev/null -w '%{http_code}\n' https://api.al-leithracing.com/ready
curl -s -o /dev/null -w '%{http_code}\n' https://api.al-leithracing.com/docs
curl -s -o /dev/null -w '%{http_code}\n' https://api.al-leithracing.com/content
```

**You see:** `200` (the server runs), `200` (it reaches the database), `404` (our inside pages are closed), `503` (no content yet, step 27).

### 27. Load the public content

The trainers, horses and wins that visitors see. These are the real facts only, no sample data ([decision 0108](./decisions/0108-preview-has-no-sample-data.md)).

```sh
alr-once dist/database/content-seed/content-seed.command.js
```

**You see:** `0` and `None`. Running it again adds nothing.
**Check:** `aws logs tail /alr/production/migrate --since 15m` says how many trainers, horses and wins were added, and the `/content` line of step 26 now says `200`.

### 28. Lock production in GitHub

GitHub may put a new server on production only from `main`, and only after you press Approve.

With the name `production` (today's code). With another name, Claude first changes the code and this step:

1. Repository, **Settings**, **Environments**, open **Production**. GitHub does not see a difference between `Production` and `production`.
2. **Required reviewers:** tick it and add yourself. Leave "Prevent self-review" off while you are the only developer. Turn off "Allow administrators to bypass". **Save protection rules**.
3. **Deployment branches and tags:** **Selected branches and tags**, add the rule `main`.

These rules hold for our GitHub deploys only. Vercel publishes the website as before.

**Can go wrong:** GitHub offers these rules on the free plan only while the repository is public. If it is made private, the lock is gone: switch production deploys off first (step 29, number 4).
**Check:** `gh api repos/scottii333/al-leith-racing/environments/production --jq '.protection_rules[].type'` shows `required_reviewers` and `branch_policy`. More GitHub settings: [the owner checklist](./deploy-flow.md#github-settings-that-guard-the-deploy-owner-checklist).

### 29. `pipeline`: let GitHub deploy

It gives GitHub a pass of at most one hour for each deploy, so no AWS key is stored there. The role can only bring a new server, never change the AWS setup.

1. In the terminal:

```sh
npx cdk diff alr-production-pipeline
```

```sh
npx cdk deploy alr-production-pipeline --no-rollback
```

```sh
alr-out pipeline DeployRoleArn
```

2. GitHub, **Settings**, **Environments**, **Production**, **Add environment variable**, three times. Use variables, not secrets:

| Name | Value |
|---|---|
| `AWS_REGION` | `eu-north-1` |
| `AWS_DEPLOY_ROLE_ARN` | the answer of the last line above |
| `API_HEALTH_URL` | `https://api.al-leithracing.com/health` |

3. **Settings**, **Secrets and variables**, **Actions**, **Variables**, **New repository variable**: `PRODUCTION_DEPLOY_ENABLED` = `true`.
4. This last one is the switch: delete it, and production deploys stop.

**Can go wrong:** the name of the Environment in GitHub, in the workflow and in this stack must be the same. That is why the name is chosen in step 1.
**Check:** `gh variable list --env production` and `gh variable list`.

### 30. The first deploy by GitHub

It replaces the hand-made image by one that GitHub built and tested, and proves the way every later version goes.

1. **Actions**, **Deploy backend**, **Run workflow**: branch `main`, where **production**. In the commit field paste the full 40 characters of the commit Preview runs now (its last green run shows it).
2. The Backend check runs first. Then GitHub waits: **Review deployments**, tick the place, **Approve and deploy**.

**You see:** a green run. Its summary names a copy of the database, `alr-production-predeploy-...`.
**Can go wrong:** green, but nobody asked you to approve: the switch of step 29, number 3, is not on, and nothing was deployed. Preview needed three tries, and both mistakes are repaired in the code. The step that copies the database has never run anywhere, because Preview skips it. If it is red, the live server was not touched: paste the red lines in the chat.
**Check:** `aws ecs describe-services --cluster alr-production-api --services alr-production-api --query 'services[0].deployments[].[rolloutState,taskDefinition]'` shows one line with `COMPLETED`.

**Every later `cdk deploy` of `api`** is told which image runs now, so the server stays on it ([the values](#the-values-and-what-happens-when-one-is-forgotten)). Do it in a quiet hour, because the server restarts once.

## Part 5. The store app

### 31. The live settings in Expo

The build reads three public values from Expo. In the `mobile` folder, in the terminal of step 7:

```sh
npx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL --value https://api.al-leithracing.com --environment production --visibility plaintext
npx eas-cli@latest env:set --name EXPO_PUBLIC_COGNITO_USER_POOL_ID --value "$(alr-out auth UserPoolId)" --environment production --visibility plaintext
npx eas-cli@latest env:set --name EXPO_PUBLIC_COGNITO_CLIENT_ID --value "$(alr-out auth UserPoolClientId)" --environment production --visibility plaintext
npx eas-cli@latest channel:protect production
```

The last line protects the channel that reaches the store app: only an Owner, Admin or Release Manager in Expo can then send a quick fix to it ([Expo](https://docs.expo.dev/eas/protected-resources/)). If it says the channel does not exist, run it again after step 33.

**Check:** `npx eas-cli@latest env:list production` shows three names. No development or Preview address may be among the values.

### 32. Check a fresh build against the store rules (Claude)

Claude goes through [the build rules](./releasing.md#4-build-requirements), with Google's policy check and the list of Android permissions ([#133](https://github.com/scottii333/al-leith-racing/issues/133)).

### 33. iPhone build to TestFlight

The free Expo plan has 15 iPhone builds a month, shared with Midline Hub, so Claude asks for your yes first.

**First, a fresh copy.** A cloud build sends the whole project folder (not only `mobile`) to Expo as it is on your Mac, leaving out only what the `.gitignore` files list. `git status` also hides files that are listed elsewhere on your Mac, so "clean" does not prove that no private or half-done file goes along. So the store apps are built from a new copy, which holds only what is on `main`. In a terminal, type:

```sh
git clone https://github.com/scottii333/al-leith-racing.git ~/alr-release
cd ~/alr-release/mobile && npm ci
```

**You see:** `Cloning into ...`, then `added ... packages`. If it says that `alr-release` already exists, type `rm -rf ~/alr-release` and start again. Build both store apps (this step and step 34) in `~/alr-release/mobile`. When both are sent, delete the copy: `cd ~ && rm -rf ~/alr-release`.

1. Make a temporary Apple key, as in [aws-setup.md, step 21](./aws-setup.md#step-21-apple-access-and-the-first-preview-build-2026-12-21).
2. In `~/alr-release/mobile`, type these with your own values after each `=`, without a space. The first is where the key file is on your Mac:

```sh
export EXPO_ASC_API_KEY_PATH=
export EXPO_ASC_KEY_ID=
export EXPO_ASC_ISSUER_ID=
export EXPO_APPLE_TEAM_ID=
export EXPO_APPLE_TEAM_TYPE=COMPANY_OR_ORGANIZATION
npx eas-cli@latest env:exec production "APP_VARIANT=production npx eas-cli@latest build --profile production --platform ios"
```

3. When it is finished, send it to Apple. The build's ID is on its Expo page:

```sh
export ASC_API_KEY_PATH=$EXPO_ASC_API_KEY_PATH ASC_API_KEY_ID=$EXPO_ASC_KEY_ID ASC_API_KEY_ISSUER_ID=$EXPO_ASC_ISSUER_ID
npx eas-cli@latest env:exec production "APP_VARIANT=production npx eas-cli@latest submit --platform ios --profile production --id <build id>"
```

4. App Store Connect, the app, **TestFlight**: make an internal group with yourself in it, and install the app on your iPhone.
5. Revoke the temporary key in App Store Connect.

**You see:** the build took about 7 minutes in Preview, Apple's processing about 18.
**Can go wrong:** "The production build is stopped" and a list: that is our own guard. Most often step 14 or 31 is missing. If the tool offers to make a new push key or to replace the certificate, answer **no**.

### 34. Android build to Google's internal test

Google accepts the first file of a new app only by hand.

Build from the same [fresh copy](#33-iphone-build-to-testflight) as in step 33. If you have deleted it, make it again.

```sh
npx eas-cli@latest env:exec production "APP_VARIANT=production npx eas-cli@latest build --profile production --platform android"
```

1. The first time the tool offers to make an Android keystore: **yes**. Expo keeps it.
2. Download the `.aab` file from the build's Expo page.
3. Play Console, the app, **Testing**, **Internal testing**: add your own address as tester, **Create new release**, upload the file, and publish it to the internal test.
4. Install it on a real Android phone from the link on that page.

### 35. The first system admin

The admin invites everyone else. This waits for the app, because the first password lasts only 7 days and only the live app can use it.

1. In the production project open **Cognito**, **User pools**, `alr-production-members`, **Users**, **Create user**. Send an email invitation, tick that the email address is verified, let AWS make the password. **Create user**.
2. Open the user and copy its **User ID (Sub)**.
3. In the terminal of step 7, with your own values:

```sh
alr-once dist/profiles/first-admin.command.js --email "<the same mailbox>" --name "<full name>" --cognito-id "<the User ID>"
```

4. Open the live app, sign in with the password from the mail and choose your own.

**You see:** `0` and `None`, and in the app Account shows Admin.
**Can go wrong:** it works only once, because it refuses when an admin already exists. So compare the User ID with the screen before you press Enter: with a wrong one nobody can sign in as admin, and you cannot repair it by typing the line again. If that happens, stop and tell Claude.
**Check:** `aws logs tail /alr/production/migrate --since 15m` says `Created the system admin profile`.

### 36. The review accounts

The stores must be able to sign in. Three accounts, never an admin: an owner, a trainer, and a second owner that is only for trying Delete account. They need a few plain sample posts, a comment with a reply and one watched video: [store-review-access.md](./store-review-access.md#how-the-owner-makes-a-review-account-production). Turn on "Review account" in all three invites: only then does a reviewer never see a member's posts ([decision 0125](./decisions/0125-review-accounts-are-a-closed-group.md)).

### 37. Try everything with the store builds

Step 3 again, now with the live app on a real iPhone and a real Android phone. If push is in the first release, one notification must arrive on the locked iPhone.

### 38. Pictures

1. Claude takes the [pictures](./store-listing.md#pictures) and makes Google's feature graphic.
2. You approve them and upload them in both stores.

### 39. The last checklist (Claude)

[Before each store submission](./store-review-access.md#checklist-before-each-store-submission), line by line.

### 40. Send both apps to review

1. Apple: choose the build, then **Manually release this version**. Google: switch **Managed publishing** on. An approval then does not publish by itself.
2. Send both.
3. From now until both answer: the server and the website stay on, no password of a review account changes, nothing is deployed that can wait, and [no over-the-air update changes a feature](./releasing.md#rules-for-builds-submissions-and-quick-fixes) (rule 7).

**You see:** "Waiting for Review" at Apple, "In review" at Google. Apple: [90% in less than 48 hours](https://developer.apple.com/distribute/app-review/). Google: [up to seven days, longer in exceptional cases](https://support.google.com/googleplay/android-developer/answer/9859751).

**Both stores can now review the app.**

## Part 6. Review, release and after

### 41. While the stores review

If a store says no: Claude reads the rule it names, fixes it and writes the answer; you send it.

These are done before real members join:

| What | Who | Price a month |
|---|---|---|
| Practise bringing the database back from a backup, once, on Preview ([decision 0121](./decisions/0121-production-starts-small.md), [the steps](../../backend/docs/runbook.md#4-bring-the-database-back)) | Owner | Cents, for the hours the second database exists |
| Send Preview many calls at once, to see what one small server can take (decision 0121) | Claude | 0 |
| Choose the web firewall ([#559](https://github.com/scottii333/al-leith-racing/issues/559)), see below | Owner | 7 or 32 |
| Our own email sender, and a second step at sign-in for admins ([#560](https://github.com/scottii333/al-leith-racing/issues/560)). Needs step 9 | Claude | Cents |
| Empty the development data ([#377](https://github.com/scottii333/al-leith-racing/issues/377)) | Owner | 0 |

**The web firewall.** Its answer comes before real traffic. The gateway's limits and the server's own limit for each person work from step 25 on.

| Choice | Adds a month | Good | Cost |
|---|---|---|---|
| CloudFront with the firewall | About 7 | Cheapest | Needs "Activate advanced features": it cannot be undone and removes the spend limit |
| A load balancer with the firewall (advice) | About 32, so about 67 in all | The spend limit of 100 stays | More money each month, and less room under the limit |

Both are estimates from the price list. Neither is built yet.

**The nightly clean-up, deleting for real.** The privacy policy promises that a removed photo is gone within 30 days, so production must delete before real members join ([decision 0122](./decisions/0122-nightly-clean-up.md)). This is a change in the code, not a click: "Infra: production really deletes the photos and videos nobody needs", on the branch `feature/production-deletes-old-photos`. On 2026-12-26 it had no pull request yet and was not merged.

1. See whether it is merged. Open a production terminal ([step 7](#7-sign-in-on-the-mac-and-the-settings-file), "Every time you work on production") and type `grep -c "cleanUpDeletes: true" lib/config/environments.ts`. `1` means merged. `0` means not yet: ask Claude to open its pull request.
2. Merged **before** step 25: nothing else to do. Step 25 switches it on.
3. Merged **after** step 25: make [a later deploy of `api`](#the-values-and-what-happens-when-one-is-forgotten), with the image that runs now. The `diff` shows a new permission to delete members' files, and `CLEAN_UP_DELETES` going from `false` to `true`. Then `deploy`, and answer `y`.
4. The next morning: `aws logs tail /alr/production/cleanup --since 24h`. The line starts with `Clean-up finished.`, without "report only". The "Deleted" number is small next to "Files of members", the files "over the limit" and "with an unknown name" are 0, and the photos in the app still show. If not, disable the schedule `alr-production-cleanup` (EventBridge Scheduler) and ask.

### 42. Release in both stores

Press release in both on the same day. Apple needs [up to 24 hours](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/select-an-app-store-version-release-option) to show it.

### 43. After the release

1. Claude marks the release in git and watches crashes and alarms.
2. You invite the real members in the app: Account, Admin, Members, Invite.
3. Keep the review accounts working: the stores sign in again at every update.
4. Meet the [store dates of 2027](./releasing.md#dates-to-watch). The first is 12 January.
5. Cutting off an account, copying the database, changing a secret and bringing the database back: [the runbook](../../backend/docs/runbook.md).

## When something goes wrong

### When a first deploy stops

Production is protected against deleting from its first minute. So a failed first deploy cannot be cleaned up by the tool, as it was in Preview, and its half-made parts would block the next try ("already exists"). With `--no-rollback` AWS leaves everything as it is and goes on from there:

1. Read the red line, and paste it in the chat. Repair the cause.
2. Type the same `deploy` line again, with `--no-rollback`. This is also safe after a pause of a day.
3. If the tool asks whether to roll back, answer `n`, and paste the question in the chat.
4. Check: `aws cloudformation describe-stacks --stack-name <the stack> --query 'Stacks[0].StackStatus'`. After a second try the right answer is `UPDATE_COMPLETE` instead of `CREATE_COMPLETE`. If the tool said "no changes" but the answer still holds `FAILED`, open **CloudFormation** in the console, the stack, **Stack actions**, **Retry**.

This way is in [AWS's own guide](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/stack-failure-options.html) and in the tool's code; we have not tried it in an account. If `--no-rollback` was forgotten and the stack says `ROLLBACK_COMPLETE`, stop and ask: the leftovers are then removed by hand, one by one. Nothing is lost while production is still empty.

### The values, and what happens when one is forgotten

`env`, `account` and `region` come from the settings file. The rest is typed with `-c` for the `api` stack only.

| Value | Where it comes from | When it is forgotten |
|---|---|---|
| `ALR_ENV`, `ALR_ACCOUNT_ID` | Step 7 | The tool stops with a plain message. Nothing happens |
| `withServer=false` | Only in step 21 | Forgotten in step 21: the tool stops, because it then asks for `serverImage`. **Given again later: the server is removed and the app goes off.** Stop and ask: a log that stays behind blocks a simple second try |
| `serverImage` | `bootstrap` in step 25 only. Later: the image that runs now, see below | The tool stops with a plain message. Nothing happens. **With `bootstrap` given again later, the first, old server comes back, or none can start** |
| `apiCertificateArn` | Step 8 | The tool stops. With `none`, our address is removed and the app cannot reach the server. When it is back, `ApiDomainTarget` is new, so step 26 is done again |
| `alarmEmail` | Your mailbox | The tool stops. With `none`, no alarm mails. When it is back, the mail must be confirmed again |
| `pushApnsApplicationArn` | Step 16 | The tool stops. With `none`, the server can no longer send push |
| `originSecretRound` | Only when changing the origin secret ([infra/README.md](../../infra/README.md#the-origin-secret-who-can-read-it-and-how-to-change-it)) | Nothing |

**A later deploy of `api`,** while no **Deploy backend** run is busy on GitHub, and start none until it is done:

```sh
IMAGE=$(alr-image)
echo "$IMAGE"
```

It ends with `alr-production-api:` and the commit that runs. Then the plan, the go, and the same lines with `deploy`. When only the image changes there is no question, and it starts at once:

```sh
npx cdk diff alr-production-api --exclusively \
  -c apiCertificateArn=${CERT:?} \
  -c alarmEmail=${ALARM:?} \
  -c pushApnsApplicationArn=${PUSH:?} \
  -c serverImage=${IMAGE:?}
```

If such a deploy fails, AWS goes back to the image of its own last `cdk deploy`, which can be an older server. Then run step 30 again with the commit that ran before. If it says `UPDATE_ROLLBACK_FAILED`, stop and ask.

So always read the `diff` first. A `[-]` at the very left of a line removes a whole part: stop and ask. A `[-]` further to the right is the old value of a change, for example the old image.
