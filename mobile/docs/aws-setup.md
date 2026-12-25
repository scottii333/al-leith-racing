# AWS setup record (what was clicked, and why)

**In plain words:** this is the written record of every setting the owner made by hand in the AWS console for the development account. With it, the next person can check the setup or repeat it, and the preview and production setup (written as code with the AWS CDK later) copies these settings instead of guessing.

**State (2026-12-26):** preview's server side is deployed (all six stacks, since 2026-12-21), with its push application for iPhone and one for Android (2026-12-22); production has its private network and its sign-in pool (2026-12-26), and nothing else. The development account holds three hand-made parts: sign-in (Cognito, set up and checked 2026-12-14, with the system admin invited), our server's permission to manage member accounts (a policy and a role in IAM, 2026-12-15), and the private photo and video bucket (S3, 2026-12-19) with its policy, last changed 2026-12-20. Live updates (AppSync Events) and email through SES are not set up anywhere. The sections "as code" below describe the code; in production only the network and the sign-in pool are deployed so far. Who does what: the owner clicks each change, and Claude guides and checks read-only ([decision 0035](./decisions/0035-aws-only.md), "Who sets it up").

## The development account

| | |
|---|---|
| Project | "Al Leith Racing Development" |
| Region | Europe (Stockholm), `eu-north-1` ([decision 0054](./decisions/0054-aws-development-in-stockholm.md)) |
| Sign-in on this computer | `aws login --profile al-leith-racing-dev` (expires; run it again when a check says the session ended) |

## Cognito: the sign-in service (built 2026-12-14, issue #127)

**In plain words:** Cognito keeps the members' emails and passwords and hands the app a short-lived "pass" after a correct sign-in. Our own server checks that pass on every request. The app's own sign-in screen talks to Cognito directly; no AWS login page is used.

The pool and app client IDs below are public values (the app ships them as `EXPO_PUBLIC_` settings). They are not secrets.

### User pool

| Setting | Value | Why |
|---|---|---|
| Name | "User pool - yegdk3" | Chosen by the AWS wizard and cannot be renamed. Use a clear name in production. |
| ID | `eu-north-1_iZByxbCxz` | Goes in `mobile/.env.development.local` and `backend/.env` |
| Sign in with | Email only | Members know their email; no usernames or phone numbers to remember |
| Self sign-up | Off | Only the system admin invites accounts (root rules, Security) |
| Password | At least 12 characters, no forced symbols, capitals or numbers | Length makes a password hard to guess; forced symbols lead to weak ones like "Password1!" (NIST SP 800-63B) |
| Reuse of old passwords | Not blocked | Not required by NIST; forcing new ones leads to weaker passwords |
| Temporary password (invite) | Expires after 7 days | Long enough to accept an invite, short enough to limit risk. Invite someone only when they can sign in within those 7 days. |
| Deletion protection | Active | The pool cannot be deleted by a slip |
| Feature plan | Essentials | Free up to 10,000 active people a month |
| Multi-factor sign-in (MFA) | Off | Sign-in is email and password. Face ID or fingerprint can lock the app on the phone ([decision 0013](./decisions/0013-sign-in-and-biometrics.md)) |
| Account recovery | Verified email | "Forgot password" sends a code to the email |
| Email sender | Cognito's own (`no-reply@verificationemail.com`, about 50 emails a day) | Enough for development. Production sends from `no-reply@al-leithracing.com` through Amazon SES. |
| Domain (AWS login page) | None (deleted) | We use the app's own screen, so the AWS login page is one less door to guard |
| Issuer and key address | `https://cognito-idp.eu-north-1.amazonaws.com/eu-north-1_iZByxbCxz/.well-known/jwks.json` | Our server reads this to check each pass. Not affected by deleting the domain. |

### App client (the app's door into Cognito)

| Setting | Value | Why |
|---|---|---|
| Name | `al-leith-racing-mobile-dev` | |
| ID | `82grtij1d98if5jc703e5n9vj` | Goes in the same two `.env` files |
| Client secret | None | A phone app cannot keep a secret, so it must not have one |
| Sign-in methods | SRP only (`ALLOW_USER_SRP_AUTH`) | SRP never sends the password itself. Password-in-the-clear, choice-based and custom sign-in are off. The old way of renewing a pass (`ALLOW_REFRESH_TOKEN_AUTH`) is off too, because rotation (below) needs it off; renewing still works, through `GetTokensFromRefreshToken`, which is what our library uses. |
| Prevent user existence errors | On | A wrong email and a wrong password give the same message, so nobody can test which emails are members |
| Token revocation | On | Signing out with internet cancels the refresh token at once, so it cannot renew the pass. An access pass already given out keeps working until it runs out (15 minutes); a removed account is refused at once by our server's database check. |
| Pass (access and ID token) | 15 minutes (60 until 2026-12-15) | Short-lived, as OWASP advises: a stolen pass, or one kept after signing out, soon stops working. The app renews it by itself. |
| Stay signed in (refresh token) | 30 days (5 until 2026-12-15) | The common length for phone apps, and NIST SP 800-63B's limit for asking for the password again at this level. Face ID opens the app day to day; the password is needed at least every 30 days. Owner's choice, 2026-12-15: follow the app standard. |
| Refresh token rotation | On, 10 seconds' grace | Each renewal gives a new refresh token and the old one stops working, so a stolen copy is caught. The 10 seconds let two renewals at the same moment both work. Checked 2026-12-15: a real sign-in as appdev@ got a 15-minute pass and renewed it. |
| AWS login page settings | Callback `alleithracing://sign-in`, authorization code grant, scope OpenID only | The console will not save this section empty. These are the smallest values, and with no domain the AWS login page cannot open. |

### Emails Cognito sends

Cognito sends two emails; our server sends none. Both use the same design (option A on the design canvas, page "Invite email (16 Dec)"), chosen by the owner on 2026-12-16 and pasted by the owner in the console (Message templates) the same day. The exact text lives in [`emails/`](https://github.com/scottii333/al-leith-racing/tree/main/mobile/docs/emails): when an email changes, change the file first, then paste it in the console, so the two always match.

| Email | When | Subject | File | Placeholders |
|---|---|---|---|---|
| Invitation message | The system admin invites someone | "Your invitation to Al Leith Racing" | [`emails/cognito-invite.html`](https://github.com/scottii333/al-leith-racing/blob/main/mobile/docs/emails/cognito-invite.html) | `{username}` (their email) and `{####}` (the temporary password, 7 days) |
| Verification message (Code) | Someone taps Forgot password | "Your Al Leith Racing code" | [`emails/cognito-code.html`](https://github.com/scottii333/al-leith-racing/blob/main/mobile/docs/emails/cognito-code.html) | `{####}` (the code, 1 hour) |

- **Works in every email app:** tables and inline styles, so Gmail, Outlook and Apple Mail show the same layout. Email apps in dark mode get dark colours. Titles use Georgia: email apps do not load our own fonts. Line spacing grows with the text, because some apps make the text larger (on 2026-12-16 the footer lines overlapped before this fix).
- **Logo** loads from `https://al-leithracing.com/images/email/al-leith-racing-logo-tile.png` (in `client/public/images/email/`): the crest on its cream tile in one picture, because some email apps darken a coloured box in their own dark mode but never a picture. Moving or renaming that file breaks the emails' logo. If pictures are blocked, the words and the password still read right.
- **No "Open app" button yet:** email apps remove links into an app. App Store and Google Play buttons are added when the app is live.
- **SMS messages** are left as Cognito's own: no account has a phone number and Cognito sends no texts.
- **Sender:** development uses Cognito's own (`no-reply@verificationemail.com`). Production sends from `no-reply@al-leithracing.com` through Amazon SES (issue #209).
- **Prettier** leaves `emails/` alone (`.prettierignore`), so the files stay exactly as pasted.
- **Checked 2026-12-16** with a read-only `DescribeUserPool`: both messages match the files, and no other setting changed. English only for now; Arabic is added for production.

### Users

The first account is created by hand once. Every later owner or trainer is invited from the app (Account, Admin, Members, Invite): our server asks Cognito to send the invite. The role (system admin, owner, trainer) lives in our database, not in Cognito.

| Account | Created | State | Why |
|---|---|---|---|
| `appdev@midline-investment.com` (system admin) | 2026-12-14, by the owner in the console: email invitation, email marked as verified, generated temporary password | Confirmed: the owner chose its own password during the sign-in proof on 2026-12-14 (and reset it once with Forgot password), [decision 0057](./decisions/0057-cognito-sign-in-library.md). | Used to prove the new sign-in on our phones (issue #128). |

Its Cognito ID ("sub") is `10bc199c-1071-7077-1503-27a21402ba6e`. Our database links this ID to the system admin profile (Angel Scott De Leon): in the practice database since 2026-12-15, with `npm run admin:first` in `backend/`. A real sign-in as this account then got its own profile from `GET /me`, and its ID pass was refused. It is an ID, not a secret. Development holds only this account and test accounts.

### Test account emails

The owner and trainer test accounts use "plus addresses" of the appdev@ mailbox, so no new mailbox or forwarder is needed:

| Test account | Email | Arrives in (appdev@ mailbox) |
|---|---|---|
| Owner | `appdev+owner@midline-investment.com` | folder **owner** |
| Trainer | `appdev+trainer@midline-investment.com` | folder **trainer** |

The mail server (cPanel) delivers `appdev+word@` to the appdev@ mailbox and puts it in a folder named after the word, creating the folder if it is missing. Checked 2026-12-15: a test email to `appdev+test@` arrived in a new folder **test**. These emails do not land in the Inbox, so open the folder after each invite. Invites come from `no-reply@verificationemail.com`; if one is missing, check Junk too. The owner and trainer accounts were invited on 2026-12-15 and have signed in.

## IAM: our server's permission to manage member accounts (built 2026-12-15, issue #128)

**In plain words:** when the system admin invites someone from the app, the app asks our server, and our server asks Cognito to create the account and email the invite. The app never holds an AWS key. Our server gets a permission that can do only five things, only in this one user pool. On this computer it borrows the permission for one hour at a time, through a "role", instead of keeping a stored key.

Why a role and not an access key: a stored key works until someone deletes it, so a leaked copy stays useful. A role hands out a pass that ends by itself after one hour. In AWS, the server will use the same kind of role, given to it by ECS, so the code does not change.

### Step 1: the policy (the list of allowed actions)

| Setting | Value | Why |
|---|---|---|
| Name | `alr-dev-api-cognito-members` | Says who uses it (the dev API) and for what (member accounts) |
| Type | Customer managed (our own) | AWS's ready-made Cognito policies allow far more than we need |
| Allowed actions | `AdminCreateUser` (invite), `AdminGetUser` (look up), `AdminDisableUser` (block), `AdminDeleteUser` (delete, also to undo a failed invite), `AdminUserGlobalSignOut` (sign out everywhere when someone is removed) | Only what the admin tools need (least privilege) |
| Where | Only the dev user pool: `arn:aws:cognito-idp:eu-north-1:<dev account number>:userpool/eu-north-1_iZByxbCxz` | It cannot touch any other pool or any other AWS service |

### Step 2: the role (who may borrow the policy)

| Setting | Value | Why |
|---|---|---|
| Name | `alr-dev-api-local` | The dev API, running on the developer computer |
| Trusted entity | This AWS account (`<dev account number>`, shown by AWS as `:root`, which means "this account", not the root user) | Only logins inside our own account that are allowed to use roles, such as the owner's `aws login`. Nobody outside. |
| Extra conditions | None (no external ID, no MFA) | Those guard against other companies' accounts; there are none here |
| Permissions | `alr-dev-api-cognito-members` only | Nothing else attached, and no hidden policy inside the role (checked) |
| Pass length | 1 hour (the default) | The server asks for a new one by itself |

### Step 3: the shortcut on the developer computer

Four lines at the end of `~/.aws/config` (a settings file on the computer, not in the repository, and with no secret in it):

```
[profile alr-dev-api]
role_arn = arn:aws:iam::<dev account number>:role/alr-dev-api-local
source_profile = al-leith-racing-dev
region = eu-north-1
```

`alr-dev-api` means: sign in with the owner's `aws login`, then borrow the role. The server uses it through `AWS_PROFILE=alr-dev-api` in `backend/.env` (decision 0060); checked 2026-12-15 that AWS's library for our server reads it too. Check: `aws sts get-caller-identity --profile alr-dev-api` shows `assumed-role/alr-dev-api-local/…`.

Checked 2026-12-15, read-only: the profile borrows the role (`assumed-role/alr-dev-api-local/…`), it may look up an account (`AdminGetUser` on appdev@ answered "CONFIRMED"), and it is refused anything outside its list: listing the pool's users and listing S3 storage both gave "AccessDenied".

## S3: the private bucket for update photos and videos (built 2026-12-19, decision 0085)

**In plain words:** a locked box in the development account where trainers' photos and videos go. Nobody can open it from the internet. Our server hands out short-lived links, one to upload and one to watch.

Made by the owner in the AWS console, one click at a time, and checked read-only by Claude.

### Step 1: the bucket
- **Name:** `alr-dev-media-<dev account number>` (the account number makes the name ours alone; bucket names are unique worldwide). Region Europe (Stockholm) `eu-north-1`, general purpose, global namespace.
- **Block all public access:** on, all four settings. **Objects owned by this account only** (ACLs off). **Versioning:** off. **Encryption:** SSE-S3 with Bucket Key. No tags. Cost: pennies per GB each month; nothing at the start.
- Checked 2026-12-19 (`get-bucket-location`, `get-public-access-block`, `get-bucket-encryption`, `get-bucket-ownership-controls`): all as above.

### Step 2: clean up unfinished uploads
- A lifecycle rule `abort-incomplete-uploads` for the whole bucket: half-sent uploads (lost signal, app closed) are deleted after 1 day, so no one pays for pieces nobody can see. Checked with `get-bucket-lifecycle-configuration`.

### Step 3: the server's permission for the bucket
- Policy `alr-dev-api-media` (version v2, 2026-12-19): two statements. `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` on `arn:aws:s3:::alr-dev-media-<dev account number>/updates/*` only, and `s3:ListBucket` on the bucket itself, only for the prefix `updates/*`. Attached to the role `alr-dev-api-local` next to `alr-dev-api-cognito-members`.
- Checked 2026-12-19: the role has both policies, and the policy text is exactly the above.
- **Why ListBucket:** without it S3 answers 403 (not 404) for a file that is not there, so our server could not tell "did not arrive" from "not allowed" and the app got a server error. With it, a missing file is a clean 404 and our server says "A file did not arrive. Try again.". Made by the owner in the console on 2026-12-19 (IAM, Policies, `alr-dev-api-media`, Edit, JSON).
- **Proven 2026-12-19:** a real upload from the simulator wrote 3 files (a video and 2 photos) under `updates/<trainer id>/`, and the organization's rules did not block it (the policy simulator had said they might). Checked read-only with the role `alr-dev-api`: `head-object` of a missing file gives 404, of a real file gives its type, and listing another prefix (`other/`) is refused.

## Allow the media policy to use horses/ and profiles/ (done 2026-12-19, decision 0089)

**In plain words:** the private media box (the S3 bucket `alr-dev-media-<dev account number>`, decision 0085) has one folder our server may use today: `updates/`. Horse photos and members' photos go in two new folders, `horses/` and `profiles/`. Until the owner adds them to the server's permission, the real upload of these photos is refused by AWS ("access denied"); the tests are not affected, because they use a pretend storage. **Claude does not do this step.** The owner clicks it in the console, and Claude only checks afterwards, read-only.

**Why:** our server's role (`alr-dev-api-local`) can only use what its policy `alr-dev-api-media` lists. It lists the folder `updates/` and nothing else, on purpose (least privilege). A folder not on the list is simply not reachable.

**What it costs:** nothing. A policy change is free, and the photos cost the same pennies per GB as any file in the bucket.

### Steps in the AWS console (the owner)

1. Sign in to the AWS console as before (the development account `<dev account number>`, the same login you used for the other steps). IAM is not tied to a region, so any region is fine.
2. In the search bar at the top type `IAM` and open it. In the left menu click **Policies**.
3. In the search box type `alr-dev-api-media`. Click the policy's name (not its checkbox).
4. Open the **Permissions** tab, then click **Edit** (top right of the policy text). A page called "Edit policy" opens with two buttons, **Visual** and **JSON**. Click **JSON**.
5. Select everything in the text box and replace it with the text below. It is the same policy as today with two folders added in two places: `horses/*` and `profiles/*` next to `updates/*`.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
      "Resource": [
        "arn:aws:s3:::alr-dev-media-<dev account number>/updates/*",
        "arn:aws:s3:::alr-dev-media-<dev account number>/horses/*",
        "arn:aws:s3:::alr-dev-media-<dev account number>/profiles/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::alr-dev-media-<dev account number>",
      "Condition": {
        "StringLike": {
          "s3:prefix": ["updates/*", "horses/*", "profiles/*"]
        }
      }
    }
  ]
}
```

What each part means:

- **`s3:PutObject`, `s3:GetObject`, `s3:DeleteObject`** on the three folders: the server may make a link to upload a photo, a link to view it, and delete one when an account is deleted (decision 0097). `/*` means "every file inside that folder".
- **`s3:ListBucket`** with the three folder names: without it, when our server asks "is this file there?" and it is not, S3 answers "forbidden" instead of "not found", and the app would show a server error instead of "The photo did not arrive. Try again." It is allowed only for these three folders, so the server still cannot look in any other part of the bucket.
- Nothing else changes: no other folder, no other action, no other bucket.
6. If the console shows a yellow or red box under the text box, read it. A red error means the text was not pasted whole (a missing bracket): paste again. Warnings about "unused" or "broad" are not expected here.
7. Click **Next**, and on the next page read "Policy version"/"Summary" then click **Save changes**. AWS keeps the old version, so it can be undone: **Policies**, the policy, **Policy versions**, choose the earlier one and **Set as default**.
8. Tell Claude "done".

### What Claude checks afterwards (read-only)

```
aws iam list-policies --scope Local --query "Policies[?PolicyName=='alr-dev-api-media'].[Arn,DefaultVersionId]" --profile al-leith-racing-dev
aws iam get-policy-version --policy-arn <the Arn above> --version-id <the DefaultVersionId above> --profile al-leith-racing-dev
aws iam list-attached-role-policies --role-name alr-dev-api-local --profile al-leith-racing-dev
aws s3api head-object --bucket alr-dev-media-<dev account number> --key horses/none/none.jpg --profile alr-dev-api
aws s3api head-object --bucket alr-dev-media-<dev account number> --key profiles/none/none.jpg --profile alr-dev-api
aws s3api head-object --bucket alr-dev-media-<dev account number> --key other/none.jpg --profile alr-dev-api
```

What should come back:

- The policy text equals the JSON above (three folders in the object statement, three prefixes in the list statement), and the role still has both `alr-dev-api-cognito-members` and `alr-dev-api-media`.
- The first two `head-object` calls answer **404 Not Found** (the file does not exist, but we were allowed to ask: this proves the new folders work).
- The last one (`other/`, a folder we never allowed) still answers **403 Forbidden**: this proves nothing wider than the three folders was opened.
- The permission simulator is not used: in this account it answers "denied by the organization" even for allowed actions (decision 0085), so only the real calls above count.

**Then:** the first real horse or member photo upload from the simulator proves the whole path, done with the owner's go when the app screens exist.

## The preview account (made 2026-12-20, decision 0104)

The preview place has its own AWS project, separate from development and from production, so test data and costs never mix. Steps 1 to 3 below were clicked by the owner and checked read-only by another Claude session; the facts here are as that session reported them.

| | |
|---|---|
| Project | "Al Leith Racing Preview" (created in the AWS project settings, 1 member) |
| Account number | 12 digits, kept only in the owner's AWS profile and the AWS console, never in the repository (infra/CLAUDE.md) |
| Region | Europe (Stockholm), `eu-north-1`, paid from the AWS credits ([decision 0104](./decisions/0104-preview-in-stockholm-on-the-credits.md)) |
| Sign-in on this computer | `aws login --profile al-leith-racing-preview` (role `AccountFullAccessRole`) |

### Step 1: the project

The owner created the project in the AWS settings page. Why a separate project: the preview app and its fake data must never share an account with production or development.

### Step 2: the monthly budget `alr-preview-monthly`

- A cost budget, monthly, recurring, fixed at **35 USD**, from December 2026, for all services. No actions are attached, so it only warns and never stops anything.
- Four email alerts to the project's email address: at **30%**, **60%** and **100%** of the real spend, and at **100%** of the forecast.
- Why not the zero-spend budget used in development: preview will hold a database and a server, so a zero-spend budget would complain from the first day. Why 35 USD: the estimate in decision 0104.
- The owner confirmed the alert email address.

### Step 3: the sign-in profile on this computer

The owner made the profile `al-leith-racing-preview` with `aws login`, region `eu-north-1`.

- **Before every command, run `aws sts get-caller-identity --profile al-leith-racing-preview` and check that the account number is the preview one (the owner knows it; Claude is told it in the chat).** The wrong account is the biggest risk when three accounts exist.
- Set `ALR_ACCOUNT_ID` to that number for the infra commands of this place.

### What was checked (read-only, 2026-12-20)

- `aws sts get-caller-identity` shows the preview account.
- `describe-budgets` and `describe-notifications` match the list in step 2.

### Step 4: `cdk bootstrap` (done by the owner, 2026-12-20)

- Run from `infra/` in the owner's terminal: `ALR_ENV=preview ALR_ACCOUNT_ID=<account number> npx cdk bootstrap aws://<account number>/eu-north-1 --profile al-leith-racing-preview`. The `ALR_ENV=preview` part is required, and every later `cdk` command for this place needs it too.
- The owner reported the stack `CDKToolkit` as `CREATE_COMPLETE`. Not yet checked read-only by Claude.

### Step 5: the certificate for `api-preview.al-leithracing.com` (issued 2026-12-21)

- The owner asked ACM, in `eu-north-1`, for a certificate for `api-preview.al-leithracing.com`. Its status was `PENDING_VALIDATION`; the certificate's ARN ends in `815de0e6-31b0-4135-a6bd-c84bac9149c5` and its validation record is shown by `aws acm describe-certificate`.
- **The owner's next click:** add that validation CNAME at the domain's DNS host (Namecheap: Advanced DNS, or the hosting's Zone Editor; not Vercel). In the Host field put only the part before `.al-leithracing.com`.
- **Done 2026-12-21:** the owner added the CNAME in cPanel's Zone Editor (the zone of `al-leithracing.com` there is the live one: its name servers are `dns1` and `dns2.namecheaphosting.com`). Namecheap took about 20 minutes to publish it. Claude checked read-only: the status is `ISSUED`, valid until 2027-07-07, not in use yet. **Keep the CNAME**: ACM renews the certificate by it.
- Also checked read-only on 2026-12-21: the Free plan is `ACTIVE`, about 120 USD of credits, ending 2027-05-09.

### Step 6: the `network` stack (deployed 2026-12-21)

- The owner ran `cdk diff alr-preview-network` and Claude read it: only additions, in the preview account and `eu-north-1`; a VPC with two public and two isolated database subnets, an internet gateway, the free S3 shortcut, flow logs, two security groups (the server may go out on 443 and to the database on 5432; the database accepts only the server) and no NAT Gateway. Before the deploy, a read-only check found only the default VPC and no NAT Gateway.
- **Deployed by the owner on 2026-12-21** (`cdk deploy alr-preview-network`, 65 seconds). Claude then checked read-only: stack `CREATE_COMPLETE`; VPC `10.20.0.0/16`; two public subnets and two database subnets in `eu-north-1a` and `eu-north-1b`, only the public ones hand out public addresses; no NAT Gateway and no Elastic IP; the S3 shortcut `available`; the default security group has no rules; the server group has no inbound rule and two outbound rules, the database group accepts only the server group on 5432; flow log `ACTIVE` (rejected traffic only).

### Step 7: the `data` stack, the database (deployed 2026-12-21)

- **First try failed, harmlessly:** the Free plan refused 7 days of backups ("The specified backup retention period exceeds the maximum available to free tier customers"). AWS rolled everything back and nothing stayed behind except the old encryption key, which is pending deletion. Preview now asks for 1 day ([#539](https://github.com/scottii333/al-leith-racing/pull/539), decision 0094).
- **Second try deployed by the owner** (stack `alr-preview-data`, about 11 minutes). Claude checked read-only: status `available`; PostgreSQL 18.3 on `db.t4g.micro`; 20 GB gp3 that can grow to 100 GB; encrypted with our own key (rotation on); not public; no second copy; 1 day of backups; deletion protection off (preview is rebuilt from code); logs `postgresql` and `upgrade` exported; `rds.force_ssl` is `1`; the only way in is the server's security group on port 5432. The password is in Secrets Manager (`alr/preview/database/master`, encrypted with that key); nobody read it.
- So the Free plan accepts RDS. Whether it accepts Fargate shows at the `api` deploy.

### Step 8: the `auth` stack, sign-in (deployed 2026-12-21)

- Deployed by the owner (12 seconds). Pool `eu-north-1_bQJeWzA9g`, app client `1aepfm7pe15jto5k326lmsiepi`. Both are public values: the app build needs them (`EXPO_PUBLIC_COGNITO_*`).
- Checked read-only: only the admin creates accounts; e-mail is the user name and is verified; at least 12 characters and no other password rule; temporary password valid 7 days; no second step (MFA off); the app client has no secret and allows only SRP sign-in; access and ID tokens 15 minutes, refresh token 30 days; "user not found" is hidden; mail still sent by Cognito's default sender until SES is set up. No user exists yet: the first admin comes later (deploy-flow step 5).

### Step 9: the `media` stack, photos and videos (deployed 2026-12-21)

- Deployed by the owner (38 seconds). Two buckets named `alr-preview-media-<account number>` and `alr-preview-media-logs-<account number>`.
- Checked read-only on both: every kind of public access blocked; encrypted (AES256); bucket owner enforced; no versioning in preview; unfinished uploads removed after 1 day; the log bucket keeps logs 90 days; the media bucket writes its access log to the log bucket under `media/`. The CDK helper bucket is the only other bucket.

### Where the outputs of the preview stacks are (so nobody has to scroll a terminal)

The values a deploy prints can be read again any time, read-only: `aws cloudformation describe-stacks --stack-name <stack> --region eu-north-1 --profile al-leith-racing-preview --query 'Stacks[0].Outputs'`. They are identifiers, not secrets, so the owner and Claude keep them in the chat and in private notes, not in the repository.

| Stack | Outputs (names) | Used for |
|---|---|---|
| `alr-preview-network` | VPC, two public subnets, two database subnets, server security group, database security group | The `api` stack's `PublicSubnetIds` and `ServerSecurityGroupId` outputs feed the migration task |
| `alr-preview-data` | database address and port, database name, encryption key, the master password's secret | The server and the migration task read them; the password is never printed |
| `alr-preview-auth` | `UserPoolId`, `UserPoolClientId`, `UserPoolArn` | The `EXPO_PUBLIC_COGNITO_*` settings of the preview app build (public values) |
| `alr-preview-media` | `MediaBucketName`, `MediaBucketArn` | The server's file permissions and the file links |
| `alr-preview-api` | `RepositoryUri`, `ClusterName`, `ServiceName`, `TaskDefinitionFamily`, `PublicSubnetIds`, `ServerSecurityGroupId`, `AlarmTopicArn`, `ApiUrl` (later `ApiDomainTarget`) | The first image, the migration task, the tests of the server and the DNS record |

**What went wrong on 2026-12-21 and how it was solved:** (1) the Free plan refused a 7-day database backup, so preview uses 1 day (#539); (2) a failed first deploy leaves the stack in `ROLLBACK_COMPLETE`, and the next `cdk deploy` removes it by itself (Preview only: production is protected against deleting, so its first deploys go another way, [go-live.md](./go-live.md#when-a-first-deploy-stops)); (3) the owner's terminal is already inside `infra/`, so a `cd infra` line only prints an error and is harmless; (4) the AWS profile name is `al-leith-racing-preview`.

**Read before the `api` deploy (2026-12-21):** the `api` diff is safe: it adds the image store, two log groups, three secrets (two database user passwords and the origin secret), the roles and the two task definitions, the cluster, the alarm topic with five alarms; no service and no gateway yet. It also removes one unused output of the `network` stack (no stack imports it). Alarm mail stays unsubscribed until `-c alarmEmail=` is given.

### Step 10: the `api` stack without a server (deployed 2026-12-21)

- Deployed by the owner with `-c withServer=false` (88 seconds). Checked read-only: the image store `alr-preview-api` (tags cannot be reused, scanned on every push), the cluster, the two task definitions `alr-preview-api` and `alr-preview-migrate` (x86, 256 CPU, 512 MB), the four roles (only ECS tasks may use them), the secrets (the three of this stack plus the database master one: names and descriptions only, never their values), two log groups (30 days) and five alarms (all OK).
- The alarm topic has no subscriber yet: nobody gets a mail until a deploy passes `-c alarmEmail=<mailbox>`.

### Step 11: the first image, by hand (2026-12-21)

- Built on the owner's Mac for x86 with `docker build --platform linux/amd64 --provenance=false --sbom=false -t <RepositoryUri>:bootstrap backend`, after `aws ecr get-login-password` gave Docker a login that lasts 12 hours (no Docker account is involved). `--provenance=false` keeps the image a single plain entry: Docker Desktop adds an extra "papers" entry by default, and since tags cannot be reused, `bootstrap` can never be replaced once pushed. Before the push `docker image inspect` showed `amd64 linux`.
- `bootstrap` is only the starting image. The **Deploy backend** workflow puts the real images, tagged with the commit, on top.
- Checked read-only: one image, tag `bootstrap`, about 105 MB packed.
- **Scan result:** 2 critical, 5 high, 6 medium. Every critical and high finding is in the base Debian packages `perl` and `util-linux`, none is in our code, and AWS lists no fixed version yet. The server uses neither package and runs as the `node` user. Dependabot proposes a newer base image every week ([maintenance.md](./maintenance.md)). Whether each finding can be abused in our setup was not analysed.

### Step 12: the migration, by hand (2026-12-21)

- The owner ran the task `alr-preview-migrate` once with `aws ecs run-task` (the subnets and the server's door from the stack outputs). It started, ran about 45 seconds and stopped with exit code 0. The log `/alr/preview/migrate` says `The database is up to date.` This also made the two database users.
- **The Free plan accepts Fargate.**

### Step 13: the server, without the switch (deployed 2026-12-21)

- Deployed by the owner (192 seconds): the service (1 copy), a private name for it, the gateway with a cap on each open address, the connection between them, five more alarms, and the address AWS made (output `ApiUrl`).
- Tested by Claude through that address: `/health` 200; `/ready` 200 with the database up (so the server reaches the database as its own user, over TLS); an address that needs a sign-in, called without one, 401; `/docs` 404; `/content` 503 `content_not_ready`, which is expected because the public content is not loaded yet (`content-seed`, no sample data, [decision 0108](./decisions/0108-preview-has-no-sample-data.md)). The service shows 1 of 1 running, the task is healthy, and the server's door has one rule in: port 3000 from the connection's door.
- **Rule for Claude:** the origin secret is written into the gateway's settings, where anyone with `apigateway:GET` can read it. So Claude runs no `aws apigatewayv2` or `apigateway` command with the owner's login. The gateway is tested with `curl`; everything else is read through ECS, EC2, CloudFormation and the logs. A read-only login for Claude that lacks that action is still to be made.
- Cost from now on: about 17 USD a month in preview (the estimate in the decision, not yet seen on the bill).

**Then:** steps 14 onwards below.

### Step 14: the own address and the alarm email (deployed 2026-12-21)

- A second `api` deploy by the owner added the custom domain `api-preview.al-leithracing.com` and the alarm subscription: `-c apiCertificateArn=<the certificate address> -c alarmEmail=appdev@midline-investment.com`. **Every later `api` deploy must repeat both flags** (and, from step 23, `-c pushApnsApplicationArn=<its address>`), or the address, the subscription and the server's push permission are removed. (Since 2026-12-25 the tool stops when one is missing; only the word `none` removes a part.) The address AWS made (`ApiUrl`) now answers 404 on purpose.
- In the cPanel Zone Editor of `al-leithracing.com` the owner added a CNAME, `api-preview` pointing to the gateway's own address (output of the stack). The certificate's validation record must stay.
- `https://api-preview.al-leithracing.com/health` and `/ready` answer 200 with a valid certificate (until 2027-07-07). Some resolvers (1.1.1.1, the office router) kept a "does not exist" answer in memory for a while; it clears by itself.
- The alarm mail goes to a SNS subscription that the owner confirmed from the mailbox. It was tested by setting `alr-preview-GatewaySlow` to ALARM by hand: the mail arrived. **The alarms only send a mail when they go to ALARM**, never when they recover, so no "OK" mail follows.

### Step 15: the `pipeline` stack (deployed 2026-12-21)

- Deployed by the owner (27 seconds): the GitHub sign-in provider `token.actions.githubusercontent.com` and the role `alr-preview-github-deploy`. Output `DeployRoleArn` (a public address) is copied into GitHub.

### Step 16: the GitHub settings (done by the owner, 2026-12-21)

- GitHub treats Environment names **without regard to letter case**. The Environment `Preview` that Vercel made already existed, so a lowercase `preview` cannot be made next to it; the workflow's `environment: preview` uses the existing one. It has no reviewer and no branch limit, on purpose, so Vercel's own use is not affected.
- Three **variables** in that Environment: `AWS_REGION` (`eu-north-1`), `AWS_DEPLOY_ROLE_ARN` (the `DeployRoleArn` output) and `API_HEALTH_URL` (`https://api-preview.al-leithracing.com/health`).
- The repository variable `PREVIEW_DEPLOY_ENABLED` = `true`. Since then every push to `main` that changes `backend/` deploys to preview.
- **For production** the code uses the name `production` today, which is also Vercel's Environment, without rules. The owner chooses between that name and one of our own ([go-live.md](./go-live.md), step 1). Either way the owner is the required reviewer.

### Step 17: the first deploy by GitHub (worked on the third try, 2026-12-21)

- **Try 1 failed at sign-in** (AWS: "Not authorized to perform sts:AssumeRoleWithWebIdentity"). This repository has GitHub's *immutable subject* turned on, so the token's `sub` carries the owner and repository ids: `repo:scottii333@145848529/al-leith-racing@1402966785:environment:preview`, not `repo:scottii333/al-leith-racing:environment:preview`. Found with `gh api repos/scottii333/al-leith-racing/actions/oidc/customization/sub`. Fixed in pull request #544 and a `pipeline` deploy by the owner. The other three trust conditions are unchanged.
- **Try 2 failed after the layers were sent**: `403 Forbidden` on the manifest check at the end of `docker push`. The role lacked `ecr:BatchGetImage`. Added in pull request #545 (own repository only) and a second `pipeline` deploy by the owner.
- **Try 3 succeeded.** Read-only afterwards: the image tagged with the commit's full id is in the repository (next to `bootstrap`); the workflow's own migrate task (`alr-preview-migrate:2`) ended with exit code 0; the service runs task definition `alr-preview-api:2` with that image, rollout `COMPLETED`, 1 of 1 running; `/health` and `/ready` answer 200 with the database up.
- Lesson: when AWS refuses a deploy role, read the token's real `sub` first (GitHub settings above), then CloudTrail only shows `AccessDenied`, never the reason.

### Step 18: the first system admin of preview (2026-12-21)

- The owner made the user in the console (pool `alr-preview-members`, Users, Create user): email invitation, email marked as verified, generated temporary password. It is the same mailbox as development, `appdev@midline-investment.com`, but another pool, so another account with its own password. Its state is `FORCE_CHANGE_PASSWORD`: the temporary password is used once, in the preview app, to choose its own.
- The owner then ran the `first-admin` task by hand: `aws ecs run-task` on the task definition `alr-preview-migrate`, with the command `node dist/profiles/first-admin.command.js --email ... --name "Angel Scott De Leon" --cognito-id <the user's sub>`. Exit code 0; the log says `Created the system admin profile ...`. The profile and the Cognito user are now linked.
- Nobody has signed in to preview yet. The first preview build exists since step 21 and goes to TestFlight next (step 22).

### Step 19: the public content (2026-12-21)

- The owner ran the task `content-seed` the same way (`node dist/database/content-seed/content-seed.command.js`). Exit code 0; log: `Added 14 trainers, 55 horses, 22 wins and the stable numbers.` No sample data ([decision 0108](./decisions/0108-preview-has-no-sample-data.md)).
- Claude checked: `https://api-preview.al-leithracing.com/content` now answers 200 with the trainers (before: 503 `content_not_ready`). Running it again adds nothing.

### Step 20: the Expo variables of preview (2026-12-21)

- The owner ran `npx eas-cli@latest env:set` three times for the environment `preview` (visibility plain text, because all three are public values): `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_COGNITO_USER_POOL_ID` and `EXPO_PUBLIC_COGNITO_CLIENT_ID`. `APP_VARIANT` is not stored there: the build profile in `eas.json` sets it. The command `eas env:create` is deprecated.
- Claude checked with `eas env:list preview`: the three names and values are there, and the build guard accepts them (it refuses a wrong pool or address, [environments.md](./environments.md)).

### Step 21: Apple access and the first preview build (2026-12-21)

- **Apple sign-in through the EAS tool failed twice** (a "wrong username and password" answer, then a Node error right after sign-in). So the owner made a **Team API key** in App Store Connect (Users and Access, Integrations, Team Keys), with the role Admin, because creating the certificate and the app ID needs it. The file is kept on the owner's Mac in a private folder outside the repository (readable by the owner only). Claude never opened it. It is a **temporary key**: it is revoked right after the first upload to TestFlight (step 22).
- **The build command** (from `mobile/`, with the five Apple variables set in front: `EXPO_ASC_API_KEY_PATH`, `EXPO_ASC_KEY_ID`, `EXPO_ASC_ISSUER_ID`, `EXPO_APPLE_TEAM_ID`, `EXPO_APPLE_TEAM_TYPE`):
  `npx eas-cli@latest env:exec preview "APP_VARIANT=preview npx eas-cli@latest build --profile preview --platform ios"`
  The wrapper is needed because the build guard in `app.config.ts` also runs on the owner's computer before the cloud build. Without it the computer has neither the Expo variables nor the profile's `APP_VARIANT`, and the guard stops the build ("expo config exited with an error", then "a development build must not use the preview server"). That is the guard working, not a bug.
- **What EAS made on the Apple side:** the app ID `com.alleithracing.app.preview`, a new Apple Distribution certificate (valid to 2027-12-21; EAS found none it could use, and nothing was revoked, so the shared certificate rule in [releasing.md](./releasing.md) still holds) and a provisioning profile. Push notifications were declined at that build (push was added later, step 23).
- **Result:** the iOS preview build finished the same day in about 7 minutes (version 1.0.0, build number 4). The first sign-in test on a phone comes after TestFlight.

### Step 22: the App Store Connect record and TestFlight (2026-12-21)

- The owner made the app record in App Store Connect (Apps, New App): iOS only, name **Al Leith Preview**, language English (U.S.), the bundle ID `com.alleithracing.app.preview`, SKU `alleithracing-preview`, full access. Company name: MIDLINE INVESTMENT L.L.C. The name only shows to TestFlight testers. The bundle ID cannot be changed later.
- The record's page "iOS App Version 1.0, Prepare for Submission" and the China mainland notices are for the public App Store. They are not needed for TestFlight and are left alone.
- **Lesson (first try, 2026-12-21):** `eas submit` ignored the `EXPO_ASC_*` variables used by the build and asked for the Apple ID password, which failed in this tool (same error as in step 21). Nothing was sent. For submit the key must be named in `eas.json` (variables `ASC_API_KEY_PATH`, `ASC_API_KEY_ID`, `ASC_API_KEY_ISSUER_ID`), added in pull request #569.
- **Second try worked (2026-12-21).** The command (from `mobile/`): the three `ASC_API_KEY_*` variables in front of `npx eas-cli@latest env:exec preview "APP_VARIANT=preview npx eas-cli@latest submit --platform ios --profile preview --id <build id>"`. The tool still signed in to Apple once (password from the Mac's Keychain and a 2-step code typed by the owner) to check that the app record exists, then uploaded with the key. Expo's submission finished in 14 seconds ("Your binary has been successfully uploaded to App Store Connect"). Expo also made the TestFlight group **Team (Expo)** and added the company mailbox as its internal tester.
- **Update 2026-12-22 (build 5):** the Apple ID login of `eas submit` crashed twice (same Node error as in step 21; not the key, not the build), also after clearing the saved session. So `eas.json` now gives `ascAppId` as the number of the Preview app (6850095554; the tool refused a `$VARIABLE` in this field), which lets the tool skip that login and use only the key (decision in [releasing.md](./releasing.md)).
- **The temporary Admin key was revoked the same day** (App Store Connect, Users and Access, Integrations, Team Keys: Active 0, Revoked 1). The next submit or build needs a new key: make an **App Manager** key for submit, and revoke it afterwards.
- **Who may install from TestFlight.** An internal tester must be a user of the Apple team. The owner's iPhone uses a personal Apple ID, so the owner invited it in Users and Access, People, with the role **Developer** and access to the Preview app only, accepted the invitation **on the iPhone** and then added that user to the group Team (Expo). Why on the iPhone: a TestFlight invitation sticks to the first Apple ID that accepts it, and the Mac's browser was signed in as the company account.
- **Apple's processing** took about 18 minutes (upload at 11:41, the TestFlight invitation email at 11:59). The build then showed in the group's page on the iPhone as version 1.0.0, build 4, 61.3 MB, valid for 90 days.
- **First phone test (2026-12-21, owner's iPhone, through TestFlight): works.** Opening the app, the first sign-in as the system admin with the emailed temporary password, the "choose your password" screen, the community rules, and the Face ID question all appeared in that order. Face ID unlock works when the app is closed and opened again while still signed in.
- **Face ID and sign out (by design, [decision 0084](./decisions/0084-face-id-question-after-sign-in.md)):** signing out removes the Face ID switch and the saved pass on that phone, and the "Use Face ID next time?" question is asked only once per person on a phone, so after a sign out the switch is off and the owner turns it on again in Account. The owner chose to leave it as it is (2026-12-21). Passwords are never pasted into the chat.

### Step 23: the push application for iPhone (2026-12-22, decision 0110)

- **What it is:** an SNS "platform application" is AWS's link to Apple's push service. It holds Apple's key, and SNS keeps that key inside itself, where nobody can read it back.
- **Apple side (owner, 2026-12-21):** the key "Midline Push" (type APNs, both Sandbox and Production) was made at developer.apple.com, Keys, and Push Notifications was turned on in the Apple record of the Preview app (`com.alleithracing.app.preview`). The key file is downloaded once only; it is kept outside the repository, and the owner decides where.
- **AWS side (owner, 2026-12-22, console, Stockholm, preview account):** SNS, Mobile, Push notifications, Create platform application: name `alr-preview-ios`, platform Apple iOS/VoIP/MacOS, push service iOS, sandbox box **not** ticked (a TestFlight build uses Apple's production server; proven on the owner's iPhone on 2026-12-25), authentication **Token**, the key file, its key ID, the team ID and the bundle ID. The platform shows **Apple iOS (production)**, status Enabled.
- **Checked read-only (Claude, 2026-12-22):** `aws sns list-platform-applications` and `get-platform-application-attributes` show it enabled with the right team and bundle ID. The address of the application holds the account number, so it is kept out of the repository and passed to the deploy.
- **Deploy (done by 2026-12-22: the server's task has `PUSH_APNS_APPLICATION_ARN`; the command, to repeat on later deploys):** `npx cdk deploy -c env=preview alr-preview-api -c apiCertificateArn=<certificate> -c alarmEmail=<mailbox> -c pushApnsApplicationArn=<the application's address>`. Read `cdk diff` first: the only changes must be the server's role (its SNS actions: five at first, three since step 25) and the new setting `PUSH_APNS_APPLICATION_ARN` in the task definition (so a new revision). On 2026-12-22 the **Deploy backend** workflow had to run once after it, because a stack deploy put the first image back. Since 2026-12-25 a deploy also needs `-c serverImage=<the image that runs now>` and keeps that image; the whole command is under "Turning the nightly clean-up on" below.
- **If the phone later gets "access denied" from SNS:** the AWS page of allowed actions lists no resource type for the endpoint actions, so the narrow addresses may be refused. Then the server's logs say so, and the owner is asked before the permission is widened. This happened on 2026-12-25: see step 25.

- **Proven (2026-12-25):** after step 25, pushes from our server reached the owner's iPhone, signed out and signed in as the system admin, an owner and a trainer. Only new-win and new-horse pushes were tried. Not tried yet: a like or comment, a new update, a new race, or a tap opening its page. SNS shows no phone addresses until the first push, which is normal.
- **Build 5 (2026-12-22):** it crashed about 30 seconds after opening once push was allowed (a loop asking for the push address). Fixed by an over-the-air update ([#615](https://github.com/scottii333/al-leith-racing/pull/615)), confirmed on the owner's iPhone the same day.

### Step 24: preparing Android push (2026-12-22, owner)

- Firebase project `al-leith-racing-preview` (free Spark plan; Google Analytics is on for the project, but the app has no Analytics library) with the Android app `com.alleithracing.app.preview`.
- SNS platform application `alr-preview-android` (Google FCM, token sign-in) in Stockholm, checked read-only: enabled. The Google service account key went into SNS only, and is never in the repository.
- EAS file variable `GOOGLE_SERVICES_JSON` (environment `preview`, visibility secret) holds `google-services.json`.
- **Still to do:** the app code, the server's sending, the permission in `infra/`, and the first Android build.

### Step 25: the push permission fix (2026-12-25, owner)

Why: no push arrived, and the server's log said SNS refused to publish on the application's address. The code now names that address too (decision 0110, update 2026-12-25). Only Preview changes; production gets the right permission from the same code at its first deploy.

On the owner's computer, in the repository's `infra` folder. Start only while no **Deploy backend** run is busy on GitHub, and merge no server change until step 5 is done.

1. Get the code:

   ```sh
   git switch main && git pull && npm ci
   ```

2. Sign in to the preview account. The last line prints its 12 digits.

   ```sh
   export ALR_ENV=preview AWS_PROFILE=al-leith-racing-preview AWS_REGION=eu-north-1
   aws login --profile $AWS_PROFILE
   export ALR_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
   echo "$ALR_ACCOUNT_ID"
   ```

3. Read the four values; this changes nothing:

   ```sh
   ALARM=appdev@midline-investment.com
   CERT=$(aws acm list-certificates --query "CertificateSummaryList[?DomainName=='api-preview.al-leithracing.com'].CertificateArn" --output text)
   PUSH=$(aws sns list-platform-applications --query "PlatformApplications[?ends_with(PlatformApplicationArn, '/alr-preview-ios')].PlatformApplicationArn" --output text)
   IMAGE=$(aws ecs describe-task-definition --query 'taskDefinition.containerDefinitions[0].image' --output text --task-definition "$(aws ecs describe-services --cluster alr-preview-api --services alr-preview-api --query 'services[0].taskDefinition' --output text)")
   printf '%s\n' "$CERT" "$PUSH" "$IMAGE"
   ```

   You see three addresses, one on each line. If one is empty, says `None` or shows two, stop and ask.

4. The plan. It changes nothing:

   ```sh
   npx cdk diff alr-preview-api --exclusively -c serverImage=${IMAGE:?} -c apiCertificateArn=${CERT:?} -c alarmEmail=${ALARM:?} -c pushApnsApplicationArn=${PUSH:?}
   ```

   Expected: the SNS permissions of the server's role. The server, migration and clean-up definitions may also change their image line, and only that (GitHub deployed since the last `cdk deploy`). Anything else: stop and ask.

5. Build it, and type `y`:

   ```sh
   npx cdk deploy alr-preview-api --exclusively -c serverImage=${IMAGE:?} -c apiCertificateArn=${CERT:?} -c alarmEmail=${ALARM:?} -c pushApnsApplicationArn=${PUSH:?}
   ```

   If it fails, AWS goes back to the image of the last `cdk deploy`, which is older than the server that ran: run **Deploy backend** once for preview by hand. If it says `UPDATE_ROLLBACK_FAILED`, stop and ask.

6. See that it works. Make one new notification for the phone (a signed-out phone gets a new win whose race was run in the last 14 days; an owner or the system admin also gets a trainer's new update), because news older than 10 minutes is never pushed. It shows on the lock screen, and the `Push round:` line in the log says `1 sent` or more. Then, as a member, sign out on the phone: no `SNS did not delete the endpoint` line may appear.

**Done 2026-12-25:** all four `Push round:` lines said `1 sent` and `0 failed`, and no `SNS did not delete the endpoint` line appeared after the sign-outs.

## The network as code (written 2026-12-20, decision 0094; preview deployed 2026-12-21, production 2026-12-26)

Preview was deployed in step 6. Production's was deployed by the owner on 2026-12-26 ([go-live.md](./go-live.md), step 11): no NAT Gateway, termination protection on. The code in `infra/lib/stacks/network-stack.ts` describes the network the database and the server will use: two zones, an isolated room for the database, no NAT Gateway, a free S3 shortcut, and two doors (server and database).

**For production, follow [go-live.md](./go-live.md), Parts 2 and 4:** one ordered list with every command, price and check. The lists "What the owner will do later" from here to the end of this page were written for Preview. They stay as the record of what each part is.

Cost: about 0 (the refused-traffic log is under 1 US dollar a month).
## Preview and production: the sign-in pool as code (written 2026-12-20, decision 0095; preview deployed 2026-12-21, production 2026-12-26)

**In plain words:** the Cognito pool the owner made by hand is now also written in `infra/` (the `auth` stack), with the same settings. The private S3 bucket follows in its own pull request. It is checked by tests and by AWS's security rules on every build. Preview has it (step 8). Production has it in its own project since 2026-12-26 ([go-live.md](./go-live.md), step 12, [decision 0115](./decisions/0115-production-in-stockholm.md)): pool `eu-north-1_WKUsrXtmj`, app client `2k1li5lsmvffd4ot5jti6tvggh` (public values, they ship in the app), deletion protection on, no accounts yet.

What it will make, per place (`preview`, `production`; `development` stays hand-made):

| Part | Name | Notes |
|---|---|---|
| Sign-in pool | `alr-<place>-members` | Same settings as the table "User pool" above. Production: deletion protection on and the pool is kept if the stack is deleted. |
| App client | `al-leith-racing-mobile-<place>` | SRP only, no secret, 15-minute pass, 30-day rotating refresh pass. The app may read the email and write only `locale` (a language field nothing uses): an email is set by the invite and never changed from a phone. Changing these lists keeps the same client ID. |

**What the owner will do later (each one small step, Claude guides and checks read-only):**

1. In the new account, run `npx cdk bootstrap` once (it creates the tool's own helper bucket and roles), then `npx cdk diff alr-<place>-auth` and `npx cdk deploy alr-<place>-auth` from `infra/` with `ALR_ACCOUNT_ID` set. Claude never runs these.
2. Read the stack outputs (`UserPoolId`, `UserPoolClientId`). They are public values, not secrets: they go into the EAS settings of that place (`EXPO_PUBLIC_COGNITO_USER_POOL_ID`, `EXPO_PUBLIC_COGNITO_CLIENT_ID`) and the server's settings (`COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID`).
3. Invite the first system admin in the console (Cognito, Users, Create user, email invitation, mark the email verified), as on 2026-12-14. Every later member is invited from the app.
4. Production email sender: Cognito's own sender allows about 50 emails a day. Production is in Stockholm ([decision 0115](./decisions/0115-production-in-stockholm.md)), and AWS lets a Stockholm pool send through SES in Stockholm. So in the production project the owner verifies `al-leithracing.com` (DKIM) and asks for production access in SES **Stockholm** (`eu-north-1`). Then a small setting that points the pool at that address is added in its own pull request.
5. The server's permission for the pool (the same shape as `alr-dev-api-cognito-members`) belongs to the later `api` stack, not to this one.

**Since 2026-12-24 the app client lists its fields:** the owner deploys `alr-preview-auth` once more (`cdk diff`, then `cdk deploy`), then tries sign-in, the first sign-in with a temporary password, Forgot password and Change password.

**Checked without AWS:** `npm run check` and `ALR_ACCOUNT_ID=123456789012 npm run synth:all` in `infra/` (the tests and the AWS Solutions rules pass in all three places). A read-only `describe-user-pool` and `describe-user-pool-client` of the development pool on 2026-12-20 were compared with the code, field by field; the only differences were the five listed in decision 0095 then (the app client's field lists came later).

## Preview and production: the media bucket as code (written 2026-12-20, decision 0096; preview deployed 2026-12-21, production not yet)

**In plain words:** the private photo and video bucket the owner made by hand is now also written in `infra/` (the `media` stack), with the same locks, plus old-copy keeping in production and access logs. Our server keeps handing the phone short-lived S3 links, so no CloudFront is made.

| Part | Name | Notes |
|---|---|---|
| Media bucket | `alr-<place>-media-<account number>` | Same as the hand-made one: all public access blocked, encrypted by S3, files owned by the account only, half-sent uploads removed after 1 day. New: plain HTTP and TLS older than 1.2 refused. Production also keeps old versions 14 days and keeps the bucket if the stack is deleted. |
| Log bucket | `alr-<place>-media-logs-<account number>` | Who asked for which file; private, deleted after 90 days. |

**What the owner will do later** (after the account exists and `cdk bootstrap` was run, each step small; Claude guides and checks read-only):

1. `npx cdk diff alr-<place>-media` then `npx cdk deploy alr-<place>-media` from `infra/` with `ALR_ACCOUNT_ID` set. Claude never runs these.
2. Read the output `MediaBucketName`: it goes into the server's `MEDIA_BUCKET` setting for that place (a public value, not a secret).
3. The server's permission for the bucket (the same two statements as the hand-made policy `alr-dev-api-media`: `updates/*`, `horses/*`, `profiles/*`, and since 2026-12-20 three `content/` folders without delete) is given by the `api` stack.
4. Emptying a preview bucket before deleting its stack is the owner's step too: a bucket with files is never deleted by accident.

**Checked without AWS:** `npm run check` and `ALR_ACCOUNT_ID=123456789012 npm run synth:all` in `infra/`, which includes tests of every lock in all three places.

### The database as code (written 2026-12-20, decision 0094; preview deployed 2026-12-21, production not yet)

The code in `infra/lib/stacks/data-stack.ts` describes one PostgreSQL 18 database per place: private, encrypted with our own key, TLS only, backups (development 1 day, preview 1, production 14), and for production deletion protection and kept on delete. No place pays for a second copy yet ([decision 0121](./decisions/0121-production-starts-small.md)). AWS makes the master password into Secrets Manager (`alr/<place>/database/master`); nobody reads or prints it.

**What the owner does later**, after the network is deployed:

1. Read the plan: `npx cdk diff -c env=preview alr-preview-data`.
2. Deploy: `npx cdk deploy -c env=preview alr-preview-data` (the database takes about 10 minutes to start).
3. Tell Claude "done". Claude checks read-only: `aws rds describe-db-instances` (version 18, not public, encrypted, backup days, Multi-AZ), `aws secretsmanager describe-secret` (only the description, never the value) and `aws ec2 describe-security-groups` (one rule in, port 5432, from the server's door).
4. Apply the migrations from the server's migration step (step 12), never by hand.

Cost per month in Stockholm: about 14 in preview and in production, which starts with the same size (decision 0121). The size is one word in `lib/config/environments.ts`.

## Preview and production: how GitHub deploys the server (written 2026-12-20, decision 0099, preview deployed 2026-12-21)

**In plain words:** the `pipeline` stack makes, in each account, the GitHub sign-in provider and one role, `alr-<place>-github-deploy`. GitHub Actions uses it to push the server image, run the database migration and move the server to the new image. It cannot change anything else in AWS. No AWS key is stored in GitHub. The full order of the deploy is in [deploy-flow.md](./deploy-flow.md).

**What the owner will do later** (each step small; Claude guides and checks read-only):

1. After the `network`, `data`, `auth`, `media` and `api` stacks of a place are deployed, run `npx cdk diff alr-<place>-pipeline` and `npx cdk deploy alr-<place>-pipeline` from `infra/` with `ALR_ACCOUNT_ID` set. Claude never runs these.
2. Copy the output `DeployRoleArn` (a public address, not a secret).
3. In GitHub, repository Settings, Environments: create `preview` (and later `production`). In each: deployment branches = `main` only; variables `AWS_REGION`, `AWS_DEPLOY_ROLE_ARN` and optionally `API_HEALTH_URL`. For `production` also "Required reviewers" = the owner.
4. In Settings, Secrets and variables, Actions, Variables: `PREVIEW_DEPLOY_ENABLED` = `true` to switch preview deploys on, and later `PRODUCTION_DEPLOY_ENABLED` = `true`.
5. Tell Claude "done". Claude checks read-only: `aws iam get-role --role-name alr-<place>-github-deploy` (the trust has exactly the four conditions, one hour), `aws iam list-role-policies` and `get-role-policy` (only the listed actions), `aws iam list-open-id-connect-providers`.

Cost: 0. Each account has its own role and each Environment its own variables, so nothing crosses from preview to production.

## Preview and production: the server as code (written 2026-12-20, decision 0098; preview deployed 2026-12-21, production not yet)

**In plain words:** the server (our NestJS API) is written in `infra/` (the `api` stack): an image store, a small always-on container on Fargate, its logs, its secrets and the exact permissions it needs, a separate one-off task for database changes (decision 0101) and a small nightly clean-up (decision 0122, in Preview since 2026-12-25; it only reports). API Gateway in front of it and the alarms are in the same stack.

| Part | Name | Notes |
|---|---|---|
| Image store | `alr-<place>-api` | Tags cannot be reused, scanned on every push, last 30 kept |
| Cluster and service | `alr-<place>-api` | 0.25 core, 512 MB, x86; 1 to 2 copies; a bad version rolls back by itself |
| Migration task | `alr-<place>-migrate`, container `migrate` | A separate definition for database changes: it alone has the owner's and the master's database passwords. The running server never does (decision 0101) |
| Roles | `alr-<place>-api-task`, `alr-<place>-api-execution`; `alr-<place>-api-migrate-task`, `alr-<place>-api-migrate-execution` | The server's task role: six media folders (delete only in three) and four Cognito steps. Its execution role: pull the image, write logs, read its three secrets (origin, OpenAI key, database password) and open the database key for the last. The migration's task role has no permission; its execution role reads the three database passwords and opens the key for them |
| Secrets | `alr/<place>/api/origin-secret`, `alr/<place>/api/openai-key`, `alr/<place>/database/server`, `alr/<place>/database/owner` | All made by Secrets Manager. The two database ones are encrypted with the database's own key. Nobody types or reads them (the master one, `alr/<place>/database/master`, is made by RDS in the data stack) |
| Nightly clean-up (Preview since 2026-12-25, only reports) | `alr-<place>-cleanup`, container `cleanup` | Started by a schedule at 23:40 UTC. Three own roles; it may delete only where `cleanUpDeletes` is switched on, which is production (decision 0122) |
| Logs | `/alr/<place>/api`, `/alr/<place>/migrate`, `/alr/<place>/cleanup`, `/alr/<place>/api-gateway` | Kept 14, 30 or 90 days |
| Alarms | Topic `alr-<place>-alarms`, eleven alarms named `alr-<place>-...` | Mail goes to the address given at deploy time; about 1 a month |
| Front door | HTTP API `alr-<place>-api` with a private connection (VPC link) | Created with the service (step 5 below). Adds the origin secret header; cap 20 calls a second in preview, 50 in production, and a smaller cap on each of the five open addresses (`/health`, `/ready`, `/content`, `POST /devices`, `POST /devices/unregister`) |

**What the owner will do later** (after `network`, `data`, `auth` and `media` are deployed; Claude guides each step and checks read-only; Claude never runs these):

1. `npx cdk diff -c env=preview alr-preview-api`, read it, then `npx cdk deploy -c env=preview alr-preview-api -c withServer=false -c alarmEmail=none -c pushApnsApplicationArn=none` (the plan with the same values; `none` means: this part comes later). The `-c withServer=false` makes the image store, roles, secrets and the task definition, but no service yet, because no image exists to start from. Cost until the server runs: about 1.60 a month (four secrets here, 0.40 each).
2. Tell Claude "done". Claude checks read-only: `aws ecr describe-repositories`, `aws iam get-role` for the roles in the table, `aws ecs describe-task-definition` for `alr-preview-api` and `alr-preview-migrate` (x86, 256 CPU, 512 MB; the second names the owner and master secrets, the first only the server's), `aws secretsmanager describe-secret` (the description only, never the value).
3. **First image, by hand, once.** From the repository folder, with your own AWS login: log in to the image store (`aws ecr get-login-password --region <region> | docker login --username AWS --password-stdin <account>.dkr.ecr.<region>.amazonaws.com`, with `<region>` `eu-north-1` for both places), then `docker build --platform linux/amd64 -t <RepositoryUri output>:bootstrap backend` and `docker push` the same name. The tag `bootstrap` is the one the task definition names.
4. **Migrate once, by hand (this also makes the two database users; the server cannot start before it):** `aws ecs run-task --cluster alr-preview-api --launch-type FARGATE --task-definition alr-preview-migrate --network-configuration "awsvpcConfiguration={subnets=[<PublicSubnetIds output>],securityGroups=[<ServerSecurityGroupId output>],assignPublicIp=ENABLED}"`, then read the task's log in CloudWatch (`/alr/preview/migrate`, stream `migrate/...`): `The database is up to date.` means done. The task's own command is the migration, so no override is needed. Claude then checks read-only that nothing failed (`aws ecs describe-tasks`, exit code 0).
5. `npx cdk deploy -c env=preview alr-preview-api -c serverImage=bootstrap -c apiCertificateArn=none -c alarmEmail=none -c pushApnsApplicationArn=none` (without the switch): the service and its copies start (cost about 17 a month in preview). Claude checks `aws ecs describe-services` read-only: running 1, steady.
6. Set the GitHub settings of `mobile/docs/deploy-flow.md` and run the **Deploy backend** workflow by hand. From then on it puts each new image on, runs the migration first, and every later `cdk deploy` of this stack gets the image that runs now with `-c serverImage=...` ([infra/README.md](../../infra/README.md#the-values-of-the-api-stack)).
   After step 5 the output `ApiUrl` is the AWS-made address; test it with `curl <ApiUrl output>health` (the gateway adds the secret, so it answers 200). Claude checks read-only with `curl` and `aws ec2 describe-security-groups` (the server's door has one rule in, from the connection's door), never with `aws apigatewayv2` or any other call that needs `apigateway:GET` (see the rule in step 13 of the preview account).
7. **Our own address (when the domain is ready, deploy plan A5; the domain's DNS records are at Namecheap, seen from public DNS on 2026-12-20: its name servers are `dns1` and `dns2.namecheaphosting.com`, the website points to Vercel and the email to Namecheap's email hosting, so a new `api-preview` record does not touch them):** in ACM (same region) request a certificate for `api-preview.al-leithracing.com` (production: `api.al-leithracing.com`), validate it with the DNS record ACM shows, then `npx cdk deploy -c env=preview alr-preview-api -c serverImage=<the image that runs now> -c apiCertificateArn=<the certificate's ARN> -c alarmEmail=none -c pushApnsApplicationArn=none` (with the real value for a part that is already there). Add a DNS record for the name pointing at the output `ApiDomainTarget`. From then on the AWS-made address answers nothing, and the app's `EXPO_PUBLIC_API_URL` and the GitHub variable `API_HEALTH_URL` use our own address. Always pass the same `apiCertificateArn` in later deploys of this stack.
8. **Alarm mail:** the same deploy with `-c alarmEmail=<the mailbox>` in place of `none` (always pass it again in later deploys of this stack). AWS sends a mail to confirm the subscription: open it and press the link. Test once: in CloudWatch, Alarms, pick `alr-preview-NoServerRunning` or set an alarm to the state ALARM by hand and see the mail arrive (deploy plan A13). The budget alarm of this account (plan A4) is made in the console before anything else; it is not in the code.
9. First system admin: create the person in the Cognito pool, then run `alr-preview-migrate` once with the container override `{"containerOverrides":[{"name":"migrate","command":["node","dist/profiles/first-admin.command.js","--email","...","--name","...","--cognito-id","..."]}]}` (same `run-task` as step 4, details in `backend/docs/deploy.md`). The seed commands are run the same way.
10. **Changing a database password (owner step, any time):** for the two new users, put the new value in `alr/<place>/database/server` (or `.../owner`) in Secrets Manager (`aws secretsmanager put-secret-value`, with a value you generate, never printed), then run the **Deploy backend** workflow once (or step 4 and a service restart): the migration sets it on the database user and the restarted server reads it. For the master user, change it in RDS and in `alr/<place>/database/master` together; nothing else holds a copy.
11. **The OpenAI key (owner step, decision 0111):** the `api` stack makes the secret `alr/<place>/api/openai-key` with a throwaway value. After the deploy, in your own terminal (nothing is shown or kept in history): `read -rs KEY` and paste the key, then `aws secretsmanager put-secret-value --secret-id alr/<place>/api/openai-key --secret-string "$KEY" --region eu-north-1 --profile al-leith-racing-<place>`, then `unset KEY`. Restart the server so it reads the new value: `aws ecs update-service --cluster alr-<place>-api --service alr-<place>-api --force-new-deployment`. In OpenAI's settings, set a monthly spending limit for this key. Claude checks read-only: `aws secretsmanager describe-secret` (name, description and "has a value" only, never the value). Until it is done, saving a trainer or win says "Could not translate. Try again." and saves nothing.

**Turning the nightly clean-up on (owner steps, decision 0122).** Preview: steps 1 to 4 done by the owner on 2026-12-25. The plan showed what step 3 expects and nothing else, the server came back on the same image, and its health addresses answered. Steps 5 to 8 are still to do. Production: not deployed yet. Deleting is already switched on there in the code (owner, 2026-12-26), so it starts with [go-live.md](./go-live.md) step 25, with no steps of its own here.

1. On GitHub, Actions: the newest **Deploy backend** run for preview is green and no run is busy. Merge no server change until step 4 is done.
2. In a new terminal, in the `infra` folder. First sign in, with the 12 digits of the preview project in the third line:

   ```sh
   git switch main && git pull && npm ci
   export ALR_ENV=preview AWS_PROFILE=al-leith-racing-preview AWS_REGION=eu-north-1
   export ALR_ACCOUNT_ID=<12 digits>
   aws login --profile $AWS_PROFILE
   aws sts get-caller-identity --query Account --output text
   ```

   The last line prints the same 12 digits. Then read the four values; this changes nothing:

   ```sh
   ALARM=appdev@midline-investment.com
   CERT=$(aws acm list-certificates --query "CertificateSummaryList[?DomainName=='api-preview.al-leithracing.com'].CertificateArn" --output text)
   PUSH=$(aws sns list-platform-applications --query "PlatformApplications[?ends_with(PlatformApplicationArn, '/alr-preview-ios')].PlatformApplicationArn" --output text)
   IMAGE=$(aws ecs describe-task-definition --query 'taskDefinition.containerDefinitions[0].image' --output text --task-definition "$(aws ecs describe-services --cluster alr-preview-api --services alr-preview-api --query 'services[0].taskDefinition' --output text)")
   printf '%s\n' "$CERT" "$PUSH" "$IMAGE"
   ```

   You see three addresses, one on each line. The last one ends with `alr-preview-api:` and the commit of the run in step 1. If one is empty, says `None` or shows two addresses, stop and ask.
3. The plan. It changes nothing:

   ```sh
   npx cdk diff alr-preview-media alr-preview-api \
     -c serverImage=${IMAGE:?} \
     -c apiCertificateArn=${CERT:?} \
     -c alarmEmail=${ALARM:?} \
     -c pushApnsApplicationArn=${PUSH:?}
   ```

   Expected: new things named `cleanup`, one new alarm, the media bucket's old copies going from 30 to 14 days with one more rule (`expire-empty-names`), and at the gateway one new route, `POST /devices/unregister`, with its own cap. The definitions of the server and the migration (`ServerTask` and `MigrateTask`, both with the word `replace`) change in one thing, the image: under each you see `[-] ":bootstrap"` and `[+]` with the commit that runs. The database and the deploy role do not change. A `[-]` at the very left of a line removes a whole part: stop and ask. A `[-]` further to the right is the old value of a change, and there are three: the two images and the 30 days.
4. Build it, with the same lines. `--exclusively` leaves every other stack alone. It shows the new permissions and asks `(y/n)`: type `y`.

   ```sh
   npx cdk deploy alr-preview-media alr-preview-api --exclusively \
     -c serverImage=${IMAGE:?} \
     -c apiCertificateArn=${CERT:?} \
     -c alarmEmail=${ALARM:?} \
     -c pushApnsApplicationArn=${PUSH:?}
   ```

   The server restarts once on the same image; the new copy starts before the old one stops. Then type the `IMAGE=` line and `echo "$IMAGE"` again: the address must be the same as before. If the deploy fails, AWS goes back to the image of its own last deploy (`bootstrap` this first time): run **Deploy backend** once for preview, by hand. If it says `UPDATE_ROLLBACK_FAILED`, it could not go back either, for example because that old image is no longer kept: stop and ask, and deploy nothing more until it is solved. Before the first night one mail `alr-preview-CleanUpMissed` arrives; that is expected.
5. The next morning: CloudWatch, Log groups, `/alr/preview/cleanup`. There must be one new line that starts with "Clean-up finished (report only, nothing was deleted)".
6. Read it for a few nights: "Would be deleted" must be small and make sense next to "Files of members", "unknown name" and "over the limit" must be 0. Remove a test update and see that its files are counted only after 14 days.
7. Before deleting is switched on in Preview, versioning is turned on for its photo bucket, in its own pull request (`infra/lib/stacks/media-stack.ts`; today only production has it) and with steps 1 to 4 again. Without it storage keeps no hidden copy, so a file deleted by mistake there is gone for good.
8. Only then deleting is switched on, in its own pull request: `cleanUpDeletes: true` for that place (production already has it), then steps 1 to 4 again. The next morning the line says "Deleted", and the photos in the app still show.

**The origin secret can be read with `apigateway:GET`.** CloudFormation writes the secret's value into the gateway's connection settings, so any login or tool allowed `apigateway:GET` (also inside `ReadOnlyAccess`, `ViewOnlyAccess` or an admin policy) can read it without `secretsmanager:GetSecretValue`. Keep that action away from the read-only logins you give to tools, Claude and helpers: give them a custom read-only policy without it, or deny it. The owner's own login may have it. How to change the secret (owner steps) is in `infra/README.md`, section "The origin secret".

**Cost per month (UAE prices, 2026-12-20):** this stack about 17 in preview and about 33 in production (the two database passwords and the migration's log group add about 1); with the database about 35 and about 103. In Stockholm, where both run, preview is about 34 and production starts at about 35 ([decision 0121](./decisions/0121-production-starts-small.md)). The choice to run in the public rooms (80 a month cheaper than private rooms with endpoints) is in decision 0098.

**Checked without AWS:** `npm run check` and `ALR_ACCOUNT_ID=123456789012 npm run synth:all` in `infra/`: tests for names, secrets, permissions, the door and scaling in all three places.

## How to check it (read-only)

```
aws cognito-idp describe-user-pool --user-pool-id eu-north-1_iZByxbCxz --region eu-north-1 --profile al-leith-racing-dev
aws cognito-idp describe-user-pool-client --user-pool-id eu-north-1_iZByxbCxz --client-id 82grtij1d98if5jc703e5n9vj --region eu-north-1 --profile al-leith-racing-dev
aws cognito-idp list-users --user-pool-id eu-north-1_iZByxbCxz --region eu-north-1 --profile al-leith-racing-dev
aws iam get-role --role-name alr-dev-api-local --profile al-leith-racing-dev
aws iam list-attached-role-policies --role-name alr-dev-api-local --profile al-leith-racing-dev
aws sts get-caller-identity --profile alr-dev-api
```

Red "403 Forbidden" or "AccessDenied" notes about SNS or SMS on the Authentication methods page are expected: the development login has no SMS permission, and we do not use SMS.

**Done and checked 2026-12-19 (read-only):** the policy `alr-dev-api-media` is now version v3 with the three folders in both places, the role `alr-dev-api-local` still has both policies, and `head-object` answered 404 for `horses/` and `profiles/` and 403 for `other/`.

**Update 2026-12-20 (owner step, only if you want public photos in development):** the deployed set (preview, production) now also lets the server read and write, but not delete, `content/trainers/*`, `content/wins/*` and `content/wins-news/*`. The hand-made development policy `alr-dev-api-media` still has the first three folders only, so a photo the admin adds for the public team or wins fails in development. When you want it, add one statement with `s3:GetObject` and `s3:PutObject` on those three folders and the three matching prefixes in the `s3:ListBucket` statement, then tell Claude "done" for a read-only check (`head-object` on `content/trainers/none/none.jpg` should answer 404, and on `other/none.jpg` 403).
