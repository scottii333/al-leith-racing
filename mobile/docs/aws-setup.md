# AWS setup record (what was clicked, and why)

**In plain words:** this is the written record of every setting the owner made by hand in the AWS console for the development account. With it, the next person can check the setup or repeat it, and the preview and production setup (written as code with the AWS CDK later) copies these settings instead of guessing.

**State:** development sign-in (Cognito) is set up and checked, and the system admin account is invited, 2026-12-14. Nothing else exists in AWS yet. Who does what: the owner clicks each change, and Claude guides and checks read-only ([decision 0035](./decisions/0035-aws-only.md), "Who sets it up").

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
| Multi-factor sign-in (MFA) | Off | Face ID or fingerprint on the phone is the second step ([decision 0013](./decisions/0013-sign-in-and-biometrics.md)) |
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
| Token revocation | On | Signing out cancels the refresh token at once, so it cannot renew the pass. An access pass already given out keeps working until it runs out (15 minutes); a removed account is refused at once by our server's database check. |
| Pass (access and ID token) | 15 minutes (60 until 2026-12-15) | Short-lived, as OWASP advises: a stolen pass, or one kept after signing out, soon stops working. The app renews it by itself. |
| Stay signed in (refresh token) | 30 days (5 until 2026-12-15) | The common length for phone apps, and NIST SP 800-63B's limit for asking for the password again at this level. Face ID opens the app day to day; the password is needed at least every 30 days. Owner's choice, 2026-12-15: follow the app standard. |
| Refresh token rotation | On, 10 seconds' grace | Each renewal gives a new refresh token and the old one stops working, so a stolen copy is caught. The 10 seconds let two renewals at the same moment both work. Checked 2026-12-15: a real sign-in as appdev@ got a 15-minute pass and renewed it. |
| AWS login page settings | Callback `alleithracing://sign-in`, authorization code grant, scope OpenID only | The console will not save this section empty. These are the smallest values, and with no domain the AWS login page cannot open. |

### Invitation email

Subject: "Your invitation to Al Leith Racing". The message (HTML) says the person was invited to the Al Leith Racing app, gives `{username}` (their email) and `{####}` (the temporary password, filled in by Cognito), asks them to sign in and choose their own password of at least 12 characters, and says the temporary password expires in 7 days. English only for now; Arabic is added for production.

This one setting was changed by Claude with a command, at the owner's request, after checking that no other setting changed.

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

The mail server (cPanel) delivers `appdev+word@` to the appdev@ mailbox and puts it in a folder named after the word, creating the folder if it is missing. Checked 2026-12-15: a test email to `appdev+test@` arrived in a new folder **test**. These emails do not land in the Inbox, so open the folder after each invite. Invites come from `no-reply@verificationemail.com`; if one is missing, check Junk too. The accounts are not invited yet.

### Still to do

- A permission for our server to invite members, limited to this one pool and to the few actions the admin tools need. The owner creates it with issue #128.

## How to check it (read-only)

```
aws cognito-idp describe-user-pool --user-pool-id eu-north-1_iZByxbCxz --region eu-north-1 --profile al-leith-racing-dev
aws cognito-idp describe-user-pool-client --user-pool-id eu-north-1_iZByxbCxz --client-id 82grtij1d98if5jc703e5n9vj --region eu-north-1 --profile al-leith-racing-dev
aws cognito-idp list-users --user-pool-id eu-north-1_iZByxbCxz --region eu-north-1 --profile al-leith-racing-dev
```

Red "403 Forbidden" or "AccessDenied" notes about SNS or SMS on the Authentication methods page are expected: the development login has no SMS permission, and we do not use SMS.
