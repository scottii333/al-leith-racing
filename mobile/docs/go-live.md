# Go live: the road to the App Store and Google Play

**In plain words:** every step from today to the day anyone can download the app, in order, on one page. The details stay in the linked pages.

**State (2026-12-24):** Preview runs on AWS and its app is on the owner's iPhone. Production does not exist, and nothing has been sent to a store. Tick a step here on the day it is done.

**How to use it:** the owner makes every AWS, Apple and Google click; Claude prepares each one and checks it afterwards. Group C can start today, next to A and B. "Wait" is time that others need, written only where they state it.

## A. Before production

| # | What | Who | Wait | Done |
|---|---|---|---|---|
| A1 | Answer the open questions in [store-listing.md](./store-listing.md#what-still-waits-for-the-owner) | Owner | | No |
| A2 | Finish the server code only production needs: our own email sender ([#560](https://github.com/scottii333/al-leith-racing/issues/560)). Review accounts kept apart are built ([decision 0125](./decisions/0125-review-accounts-are-a-closed-group.md)) | Claude | | No |
| A3 | Correct four facts in the app ([#248](https://github.com/scottii333/al-leith-racing/issues/248)) and [what does not match yet](./store-listing.md#what-does-not-match-yet), the privacy policy too | Claude | | No |
| A4 | Privacy policy and Terms read by a lawyer, all Arabic by a native speaker ([#566](https://github.com/scottii333/al-leith-racing/issues/566)) | Owner | Not known | No |
| A5 | Say yes to the newest update of the Preview apps, then try everything on a real iPhone and a real Android phone: the game, Arabic, notifications, Delete account with a throw-away account ([testing.md](./testing.md)) | Owner | | No |

## B. Production on AWS

The clicks are the same as for Preview: [aws-setup.md](./aws-setup.md#the-preview-account-made-2026-12-20-decision-0104), steps 1 to 23. The reasons and the order: [deploy-flow.md](./deploy-flow.md#the-order-from-nothing-to-live).

| # | What | Who | Wait | Done |
|---|---|---|---|---|
| B1 | Choose the starting size ([#655](https://github.com/scottii333/al-leith-racing/pull/655)) and the web firewall ([#559](https://github.com/scottii333/al-leith-racing/issues/559)) | Owner | | No |
| B2 | Make the project "Al Leith Racing Production" in Stockholm, with its budget | Owner | | No |
| B3 | Ask for the certificate of `api.al-leithracing.com`; prove our domain to the email service (SES) and ask for production access | Owner | First answer [within 96 hours](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html) | No |
| B4 | Move to the Paid plan and set the 100 US dollar spend limit, just before the database | Owner | | No |
| B5 | Deploy the network, database, sign-in, files and server; confirm the alarm email | Owner | | No |
| B6 | Connect Apple's push key (if push is in the first release) and the OpenAI key, with a monthly limit | Owner | | No |
| B7 | Protect production in GitHub, then the first deploy with the owner's approval | Owner | | No |
| B8 | Make the first system admin and load the public content | Owner | | No |
| B9 | Put the live sign-in pool in the app's build guard | Claude | | No |
| B10 | Set the four live variables in Expo and protect the `production` channel ([#133](https://github.com/scottii333/al-leith-racing/issues/133)) | Owner | | No |
| B11 | Empty the development data ([#377](https://github.com/scottii333/al-leith-racing/issues/377)) | Owner | | No |

## C. Store forms

Everything to paste is in [store-listing.md](./store-listing.md).

| # | What | Who | Wait | Done |
|---|---|---|---|---|
| C1 | Company accounts at Apple and Google, checked ([releasing.md](./releasing.md#accounts)) | Owner | | Done 2026-12-11 |
| C2 | Accept Apple's newest developer agreement at [developer.apple.com/account](https://developer.apple.com/account) | Owner | | No |
| C3 | Apple: the app ID `com.alleithracing.app` with push on, and the app's record. Give Claude the record's number for `eas.json` | Owner | | No |
| C4 | Google: make the app "Al Leith Racing", then check that its package name shows as registered | Owner | | No |
| C5 | Paste the texts; answer privacy, age rating, content rating and Data safety | Owner | | No |
| C6 | Trader status: Apple is declared; declare it at Google too | Owner | | Partly |
| C7 | Choose the countries | Owner | | No |

## D. First store builds

| # | What | Who | Wait | Done |
|---|---|---|---|---|
| D1 | Check a fresh build against [the build rules](./releasing.md#4-build-requirements): Google's policy check, no developer menu ([#553](https://github.com/scottii333/al-leith-racing/issues/553)) | Claude | | No |
| D2 | Say yes to one iPhone and one Android build. They go to TestFlight and Google's internal test; the owner uploads the first Android file by hand | Owner | | No |
| D3 | Make the two review accounts and their sample posts ([store-review-access.md](./store-review-access.md#how-the-owner-makes-a-review-account-production)) | Owner | | No |
| D4 | Repeat A5 with the store builds | Owner | | No |
| D5 | Take the [pictures](./store-listing.md#pictures) and make Google's feature graphic | Claude | | No |
| D6 | Approve the pictures and upload them | Owner | | No |

## E. Review

| # | What | Who | Wait | Done |
|---|---|---|---|---|
| E1 | Go through the last [checklist](./store-review-access.md#checklist-before-each-store-submission) | Claude | | No |
| E2 | Choose "Manually release this version" at Apple and "Managed publishing" at Google, so approval does not publish by itself | Owner | | No |
| E3 | Send both. The server and website stay on, and no password changes | Owner | Apple: [90% in less than 48 hours](https://developer.apple.com/distribute/app-review/). Google: [up to seven days, longer in exceptional cases](https://support.google.com/googleplay/android-developer/answer/9859751) | No |
| E4 | If a store says no: Claude reads the rule it names, fixes it and writes the answer; the owner sends it | Both | | No |
| E5 | Release in both stores on the same day | Owner | Apple: [up to 24 hours](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/select-an-app-store-version-release-option) to appear | No |

## F. After release

| # | What | Who | Wait | Done |
|---|---|---|---|---|
| F1 | Mark the release in git; watch crashes and alarms | Claude | | No |
| F2 | Invite the real members | Owner | | No |
| F3 | Keep the review accounts working for every later update | Owner | | No |
| F4 | Meet the [store dates of 2027](./releasing.md#dates-to-watch): the first is 12 January | Both | | No |
