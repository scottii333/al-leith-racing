# Privacy facts: what the app collects

**In plain words:** this page lists, in one place, what the app and our server keep about people, why, where, and for how long. It is the source for three things that must say the same: the public Privacy page (issue [#133](https://github.com/scottii333/al-leith-racing/issues/133)), Apple's App Privacy answers and Google's Data safety form ([releasing.md](./releasing.md), "Privacy answers"). It is facts only: where a fact is not decided or not built yet, the line says so. It is not legal advice: Claude checks the final policy, and no lawyer is asked (owner, 2026-12-26).

**State (2026-12-25):** checked again against the code; the first list is from 2026-12-20. Since 2026-12-26 it also covers the website's Contact page, which the app now opens. The website's Privacy Policy and Terms cover the website and the app since 2026-12-20 ([#519](https://github.com/scottii333/al-leith-racing/pull/519), [#521](https://github.com/scottii333/al-leith-racing/pull/521)); they are written from this page, so change them together. The owner's answers of 2026-12-20: the privacy contact is info@al-leithracing.com, the policy states no age limit, and "seen by" was to be removed. On 2026-12-24 the owner chose to keep "seen by", and the policy now says who sees it ([#520](https://github.com/scottii333/al-leith-racing/issues/520)). On 2026-12-26 Expo's speed and crash numbers were switched off ([decision 0055](./decisions/0055-eas-observe.md)), so the two lines about Expo below changed; the website's policy says the same since 2026-12-26.

## People

| Who | What we keep | Why | Source |
|---|---|---|---|
| A visitor (no account) | No account, and no name or email is needed. The app reads public pages, and the server's log keeps the internet address of each call (see "Server logs"); if the visitor turns notifications on, the server keeps the phone's push address (see "The phone"). Only a visitor who sends the form of the website's Contact page gives a name, email and mobile number (see "The Contact page") | Public content (team, horses, wins); answering an enquiry | [decision 0063](./decisions/0063-public-content-and-app-accounts-apart.md), `client/src/lib/contact-schema.ts` |
| A member (owner, trainer, system admin) | Email, full name, role, an optional profile photo, the time they agreed to the community rules and which version, the time they last looked at updates, and whether it is an account for the stores' reviewers | An account is by invitation only; the system admin invites everyone | `backend/src/database/schema/people.ts`, [admin.md](./admin.md) |
| A member's sign-in | Password and sign-in codes are held by Amazon Cognito, never by our server or the app | Sign-in | [sign-in.md](./sign-in.md), [security.md](./security.md) |

## What members make

| What | Detail | Who sees it |
|---|---|---|
| Updates (a trainer's video or photo, with a description and a feeling) | The file in our storage, a poster picture, the length, the time, edits | Trainers and owners as the rules say ([spec.md](./spec.md)) |
| Comments, replies and likes | The words, the time, "edited" | Same |
| Who has watched an update ("Seen by") | The person (an owner or a system admin who pressed Play, or had the photo on screen for one second) and the last time | Only the trainer who posted the update sees the name and time; the person's own "Unseen" filter uses it too ([decision 0034](./decisions/0034-seen-by.md)). The policy says so since 2026-12-24, photos included since 2026-12-26 |
| Horses, race entries and wins | A trainer's own horses, their races, and the wins the trainer adds to a horse's record | That trainer, the owners and the system admin. The horses and wins on the public pages are a separate list, which the system admin fills ([decision 0063](./decisions/0063-public-content-and-app-accounts-apart.md)) |
| Reports | The reason, the explanation the member writes (up to 500 letters), who reported, the state, the action taken | The system admin only |
| Notifications | A line for each event, and whether it was read | The person it is for |
| Files sent today | How many files a member asked to send that day and their size, so nobody can fill the storage. One line for each member, started again each day ([decision 0051](./decisions/0051-api-protection.md)) | Nobody; only our server uses it |

## The phone

| What | Why | Note |
|---|---|---|
| Push address (the phone's notification code, the platform, the language and a random key made by this install) | To send a notification when the person turned them on | Saved only after the person says yes. On sign-out the link to the person is removed. If notifications are still on, the phone is then kept as a visitor's phone, with no person attached, for new wins only. Deleting the account removes the address kept with it. Built in the code on 2026-12-22 for every iPhone build; new-win and new-horse pushes reached a real iPhone on 2026-12-25 ([decision 0110](./decisions/0110-real-push-in-preview-iphone-first.md)); not in any store build yet. A phone with no account is saved too, with no person attached, to get new wins only |
| Face ID or fingerprint | Opens the app without the password | Stays on the phone. We never receive it. Permission text: "Used only to open the app without your password." |
| Photos and videos | Only what the person picks: a profile photo, a horse's photo, or photos and videos for an update (the admin also picks public content photos) | Permission text in `app.json`. No camera, no microphone, no contacts, and the app never asks where the phone is. A photo or video can hold the place where it was taken in its own notes: since 2026-12-24 the app takes that place out of its copy on the phone, before it is sent ([decision 0123](./decisions/0123-photos-leave-without-their-place.md)). The original in the phone's library stays as it is. Copies the app kept of members' photos, and files picked for an update, are deleted from the phone at sign-out (`mobile/src/lib/forget-member.ts`) |
| The horse game's best time, number of races and sound settings | So the game remembers them | Stays on the phone. We never receive it, and the game cannot reach the internet ([decision 0118](./decisions/0118-horse-game-in-the-app.md)) |
| With each check for a quick fix (`expo-updates`): a random install ID, iPhone or Android, the versions of the app and its quick fixes, which quick fixes failed to start and, after a failed start, that error's text (up to 1,024 letters). Expo also sees the internet address | Quick fixes, and stepping back from one that does not start | Sent when the app opens. Not linked to the person, not used for tracking ([releasing.md](./releasing.md#privacy-answers)). Expo works out no location from it, deletes the error text after three days and states no time limit for the rest ([Expo's page](https://docs.expo.dev/eas-update/store-privacy-declarations/), read 2026-12-26) |
| Speed and crash numbers, screen names and the country (`expo-observe`) | Finding crashes and slow screens | **Not collected:** switched off until a person says yes, and nothing asks yet ([decision 0055](./decisions/0055-eas-observe.md)). Test builds made before the switch-off still send them |

We use no advertising, no tracking across other apps and no analytics tool that names a person.

## The Contact page

Since 2026-12-26 the end of the public Home has **Contact us**, which opens the website's Contact page inside the app, for anyone. Members have the app's own Contact us screen in Settings, which only opens WhatsApp, the email app or Instagram.

| What | Detail | Source |
|---|---|---|
| The form | Full name, email address, mobile number (with its country, and whether it is on WhatsApp), the subject chosen and a message. All are needed to send it | `client/src/lib/contact-schema.ts` |
| Where it goes | The website's server emails it to the stable through Resend. It is not saved in our database | `client/src/app/api/contact/route.ts` |
| The robot check | Google reCAPTCHA ("I'm not a robot"): Google receives the internet address, technical details of the browser and how the box is used, and may set cookies | The website's Privacy Policy and Cookies Policy |

## Where it is kept and for how long

| Thing | Where | How long |
|---|---|---|
| Account details, posts, comments, likes | Our database (Amazon RDS) on AWS. Today: Preview in Stockholm; production (not set up yet) will be in Stockholm, Sweden, too ([decision 0115](./decisions/0115-production-in-stockholm.md)) | Until the person deletes the account ([decision 0066](./decisions/0066-account-deletion.md), [0097](./decisions/0097-how-an-account-is-deleted.md)) |
| Photos and videos | Our private storage (Amazon S3), reached by short-lived links (no CloudFront) | Until deleted. A **member's** file that is removed or replaced is gone within **30 days**. The files of a removed update or horse: 14 days in which it can be brought back, then the nightly clean-up. A photo or video that is replaced or taken out: the next nightly clean-up, once the file is two days old. In production a hidden copy stays at most 14 days after that ([decision 0122](./decisions/0122-nightly-clean-up.md); **runs in Preview since 2026-12-25, where it only reports; for production, deleting is switched on in the code (owner, 2026-12-26) and starts when the server there is deployed**). While a member's report about an update is open, the clean-up deletes none of the photos and videos of that trainer's updates; they go on the normal days once the report is closed. Photos of the public pages (team and wins) that we replace are not deleted by the clean-up and stay in storage (`backend/src/cleanup/cleanup.rules.ts`) |
| Words of removed updates, comments, horses, races and wins | Our database | Hidden from members, and kept until the account of the person who made them is deleted (a comment also goes with the account of the trainer whose update it was under). So something removed by mistake can be brought back, and the system admin can still see what a report is about |
| Database backups | AWS automatic backups, and a copy before each production database change | **14 days** in production (`infra/lib/config/environments.ts`). A production deploy deletes its own copies older than that (`.github/workflows/deploy-backend.yml`), and a weekly check by hand deletes every copy of 7 days or more, so that none gets that old ([runbook](../../backend/docs/runbook.md#2-copy-the-database-before-a-risky-change)). Never restored for one person |
| Server logs: the internet address, time, kind of page asked for and result of each call, with no name or email. A rare error line can hold an account's number | CloudWatch | **90 days** in production (same file) |
| Storage logs: who asked for which photo or video, as the internet address, the time and the file's name. The name holds the number of the account, horse, trainer or win it belongs to, never a name or an email | A second private bucket (Amazon S3) | **90 days** (`infra/lib/stacks/media-stack.ts`) |
| Notifications that were read, and the push address of a phone with no account | Our database, and SNS for the push address | Removed by the nightly clean-up once it deletes: read notifications after 90 days, the push address when that phone did not open the app for 90 days ([decision 0122](./decisions/0122-nightly-clean-up.md)) |
| Reports | Our database | A report about an update or comment is deleted when that update or comment is deleted together with an account; other reports, with their words, have no end date |
| Admin record | Our database | Kept. It holds no name or email, only which account ([decision 0066](./decisions/0066-account-deletion.md)) |
| Messages from the Contact page | The stable's email mailbox, sent through Resend | As long as needed to deal with them and a reasonable time afterwards, then deleted (the website's Privacy Policy) |

## Deleting an account

- In the app: Settings, "Delete account", with the password. Done at once. Built 2026-12-20 on the server and in the app, not tried on a phone yet.
- Without the app: a request page on the website, `/en/delete-account` (built 2026-12-24, [#205](https://github.com/scottii333/al-leith-racing/issues/205)); Google asks for this web link. It only emails the stable: full name, the account's email and an optional note, through Resend, with Google reCAPTCHA against robots. The stable checks that it is really the person, and the system admin then deletes the account in the app ([decision 0117](./decisions/0117-the-admin-deletes-an-account.md)).
- What is deleted and what stays: the two tables in decision 0066.

## Who else handles the data

| Company | For what |
|---|---|
| Amazon Web Services | Sign-in (Cognito), database, storage, servers, logs, push to iPhones (SNS), email |
| Expo | App updates only: the check for a quick fix and its download, as listed under "The phone" (random install ID, never a name) |
| OpenAI | Writing the Arabic of public content: when the admin saves a trainer or a win, the server sends OpenAI the new or changed English words: a trainer's name, biography and photo description, or a win's race words, names, report and photo descriptions. Nothing read from an account is sent; a public trainer can also be a member, but the public list is separate. Used only when the server has an OpenAI key |
| Our website's hosting company (Vercel) | The Privacy Policy, Terms and Contact pages, which the app opens from our website. Its log keeps the internet address, the kind of browser, the page and the time |
| Resend | Emails to the stable what a visitor sends from the website's Contact page, and from its account deletion page |
| Google (reCAPTCHA) | The robot check on those two website pages |
| Namecheap | Hosts the stable's email: what the website's forms send, and whatever is emailed to us, stays in the mailbox there |
| Apple and Google | Apple delivers notifications to iPhones (Android push is not built); store accounts |

**Checked on 2026-12-26:** the policy says members' data is kept in Stockholm, Sweden ([decision 0115](./decisions/0115-production-in-stockholm.md)), and matches the code. Claude checked the Privacy Policy, the Terms and the Arabic; the owner decided that no lawyer and no hired reader is needed ([go-live.md](./go-live.md), step 2). If real push is not in the first release, its "only if you say yes" line is removed.

## How to change it

Edit this page in the same pull request that changes what the app collects. Then update the Privacy page and the two tables in [store-listing.md](./store-listing.md) (Apple's App Privacy, Google's Data safety), and the forms in both stores, so all say the same.
