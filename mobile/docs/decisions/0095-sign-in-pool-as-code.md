# 0095 — The sign-in pool is written as code

**State:** Accepted (lead's choice, 2026-12-20; the owner reads the code in the pull request and presses every deploy button)   **Date:** 2026-12-20

**Update 2026-12-23, region:** production now runs in Stockholm, not in the UAE ([0115](./0115-production-in-stockholm.md)). Where this page says the UAE for production, 0115 wins. Its email can be sent from Stockholm too.

**In plain words:** the Cognito sign-in pool, which the owner made by hand in the development account, is now also written as code in `infra/` (the `auth` stack). Preview and production get the same settings, so nobody has to remember them. Nothing is deployed by this decision: the owner runs the first deploy later, per place.

## What we decided

- **Sign-in pool (`auth` stack).** A copy of the hand-made development pool, setting for setting ([aws-setup.md](../aws-setup.md), "Cognito"): sign in with email only, nobody can sign up (the system admin invites), password of at least 12 characters with no forced symbols, a temporary password lasting 7 days, no multi-factor step (Face ID is the second step, [0013](./0013-sign-in-and-biometrics.md)), recovery by email, the Essentials plan, no hosted login page. The two emails are the files in `mobile/docs/emails/`, read by the code, so the design and the pool cannot drift apart. Deletion protection and "keep on delete" are on in production only.
- **App client.** SRP sign-in only, no secret, a 15-minute pass, a 30-day refresh pass that changes at every renewal (10 seconds' grace), sign-out cancels the refresh pass, and a wrong email and a wrong password give the same message. Since 2026-12-24 the app may read only the email and write only `locale`, a language field nothing uses: the smallest list Cognito's guide advises. The list is not left empty, because AWS does not say what an empty list means. It is changed in place, so the client ID stays the same.
- **No groups.** Roles (system admin, owner, trainer) live in our database, not in Cognito, so the pool has no groups, no custom attributes and no sign-in hooks.
- **Emails from our own address (plan only).** Cognito's own sender allows about 50 emails a day. The live pool will send from `no-reply@al-leithracing.com` through Amazon SES, but SES does not exist in the UAE region: AWS lets a UAE pool use SES only in Frankfurt (`eu-central-1`) or London. So the SES address will be made by the owner in Frankfurt, and a small setting for it is added to the `auth` stack in its own pull request, when that address exists. This pull request creates no SES address.

## Differences from the hand-made development pool (all on purpose)

| Hand-made | Code | Why |
|---|---|---|
| Name "User pool - yegdk3" | `alr-<place>-members` | The wizard's name cannot be changed; ours says what it is. |
| Login-page callback `alleithracing://sign-in`, code grant, scope openid | Not set | The console would not save the section empty. Without a domain the page cannot open, so leaving it out is stricter. |
| Recovery by email, then phone | Email only | No account has a phone number and we send no texts. |
| The app client may read and write every field (Cognito's default) | Reads only the email, writes only the language field `locale` | The app never needs more. The development client keeps the default until it is changed in the console. |
| Deletion protection on in development | On in production only | A preview or practice pool must be removable; the code decides by place. |
| Emails pasted by hand in the console | Read from `mobile/docs/emails/` | One source. The development console copy is a little older than the files (the logo tile is a single picture in the files, and the line spacing is relative); the next paste from the files makes them equal. |

## Security rules that needed a written reason (cdk-nag)

Three exceptions, all on the user pool, each with its reason in the code: no forced password symbols (COG1: length first, NIST SP 800-63B), no multi-factor code (COG2: Face ID on the phone), and not on the paid Plus plan (COG8: sign-in is limited to invited accounts).

## Cost, in plain words

- **Pool:** free up to 10,000 active people a month; we have tens. Emails through SES later cost cents.

## Pros

- The same settings in every place, written once; a reviewer can read them in one file.
- Tests fail if a lock is loosened (for example a client secret or a password sign-in flow), before anything reaches AWS.
- Production cannot lose its pool by a slip: deletion protection and a retained resource.

## Cons and risks

- The pool's email addresses and passwords cannot be copied between accounts: preview and production start with no members and the system admin invites everyone.
- A user pool setting that changes sign-in (the "username is email" choice) cannot be edited later; changing it means a new pool. We copy it exactly, so this is a known limit, not a surprise.
- Until the SES address exists, production would send through Cognito's limit of about 50 emails a day; the first deploy of production waits for it.

## Other options we turned down, and why

- **Lambda hooks that put the role in the pass:** our server already reads the role from the database, and every hook is code to run and guard.
- **Cognito groups for the roles:** two places would hold the role, and they could disagree.

## Reconsider when

- Sign-in needs a second step (a role with more power): then turn on the multi-factor code and drop exception COG2.
