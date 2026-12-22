# Privacy facts: what the app collects

**In plain words:** this page lists, in one place, what the app and our server keep about people, why, where, and for how long. It is the source for three things that must say the same: the public Privacy page (issue [#133](https://github.com/scottii333/al-leith-racing/issues/133)), Apple's App Privacy answers and Google's Data safety form ([releasing.md](./releasing.md), "Privacy answers"). It is facts only: where a fact is not decided or not built yet, the line says so. It is not legal advice; a lawyer reads the final policy.

**State (2026-12-20):** first list, written from the code and the docs. The website's Privacy Policy and Terms cover the website and the app since 2026-12-20 ([#519](https://github.com/scottii333/al-leith-racing/pull/519), [#521](https://github.com/scottii333/al-leith-racing/pull/521)); they are written from this page, so change them together. The owner's answers of 2026-12-20: the privacy contact is info@al-leithracing.com, the policy states no age limit, and "seen by" is to be removed from the app ([#520](https://github.com/scottii333/al-leith-racing/issues/520)); the policy does not mention it.

## People

| Who | What we keep | Why | Source |
|---|---|---|---|
| A visitor (no account) | Nothing on our server. The app reads public pages only | Public content (team, horses, wins, race days) | [decision 0063](./decisions/0063-public-content-and-app-accounts-apart.md) |
| A member (owner, trainer, system admin) | Email, full name, role, an optional profile photo, the time they agreed to the community rules, and the time they last looked at updates | An account is by invitation only; the system admin invites everyone | `backend/src/database/schema/people.ts`, [admin.md](./admin.md) |
| A member's sign-in | Password and sign-in codes are held by Amazon Cognito, never by our server or the app | Sign-in | [sign-in.md](./sign-in.md), [security.md](./security.md) |

## What members make

| What | Detail | Who sees it |
|---|---|---|
| Updates (a trainer's video or photo, with a description and a feeling) | The file in our storage, a poster picture, the length, the time, edits | Trainers and owners as the rules say ([spec.md](./spec.md)) |
| Comments, replies and likes | The words, the time, "edited" | Same |
| Who has seen an update | The person and the last time seen | **To be removed** ([#520](https://github.com/scottii333/al-leith-racing/issues/520)); until then the trainer sees the owners' names ([decision 0034](./decisions/0034-seen-by.md)). The policy does not mention it, so remove it before release |
| Horses and race entries | A trainer's own horses and races | Members, and public when marked public |
| Reports | The reason, who reported, the state, the action taken | The system admin only |
| Notifications | A line for each event, and whether it was read | The person it is for |

## The phone

| What | Why | Note |
|---|---|---|
| Push address (the phone's notification code, the platform and the language) | To send a notification when the person turned them on | Saved only after the person says yes. Removed on sign-out and with the account. Built in the code on 2026-12-22 and on in the next Preview build only ([decision 0110](./decisions/0110-real-push-in-preview-iphone-first.md)); not in any store build yet. A phone with no account is saved too, with no person attached, to get new wins only |
| Face ID or fingerprint | Opens the app without the password | Stays on the phone. We never receive it. Permission text: "Used only to open the app without your password." |
| Photos | Only when the person picks a profile photo or a video to post | Permission text in `app.json`. No camera, no location, no microphone, no contacts |
| Random install ID, crash and speed numbers (`expo-updates`, `expo-observe`) | Quick fixes and finding crashes | Not linked to the person, not used for tracking ([releasing.md](./releasing.md), "Privacy answers") |

We use no advertising, no tracking across other apps and no analytics tool that names a person.

## Where it is kept and for how long

| Thing | Where | How long |
|---|---|---|
| Account details, posts, comments, likes | Our database (Amazon RDS) on AWS, production in the UAE region | Until the person deletes the account ([decision 0066](./decisions/0066-account-deletion.md), [0097](./decisions/0097-how-an-account-is-deleted.md)) |
| Photos and videos | Our storage (Amazon S3) behind CloudFront | Until deleted. A removed or replaced file's old copy is dropped after **30 days** ([decision 0096](./decisions/0096-media-bucket-as-code.md)) |
| Database backups | AWS automatic backups | **14 days** in production (`infra/lib/config/environments.ts`). Never restored for one person |
| Server logs | CloudWatch | **90 days** in production (same file) |
| Admin record | Our database | Kept. It holds no name or email, only which account ([decision 0066](./decisions/0066-account-deletion.md)) |

## Deleting an account

- In the app: Settings, "Delete account", with the password. Done at once. Built 2026-12-20 on the server and in the app, not tried on a phone yet.
- Without the app: a request page on the website. **Not built yet** ([#205](https://github.com/scottii333/al-leith-racing/issues/205)); Google asks for this web link.
- What is deleted and what stays: the two tables in decision 0066.

## Who else handles the data

| Company | For what |
|---|---|
| Amazon Web Services | Sign-in (Cognito), database, storage, servers, logs, push (SNS, planned), email |
| Expo | App updates and speed numbers (random install ID only) |
| Apple and Google | Delivering notifications to their phones; store accounts |

**Still to confirm before the policy is final:** the AWS region of each part in production (email cannot be sent from the UAE region, see [aws-setup.md](./aws-setup.md)); whether real push is in the first release ([releasing.md](./releasing.md) says it is not; the policy's "only if you say yes" line is removed if so); a lawyer's reading of the Privacy Policy and the Terms, and a native Arabic speaker's reading of the Arabic.

## How to change it

Edit this page in the same pull request that changes what the app collects. Then update the Privacy page, Apple's App Privacy answers and Google's Data safety form so all four say the same.
