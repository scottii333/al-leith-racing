# Store listing: what to paste in the App Store and Google Play

**In plain words:** this page holds every text and every form answer the two stores ask for before the first review, in English and Arabic, ready to copy. The grey boxes are the texts to paste. Next to each one is its real length and the store's limit. The texts state only facts found in the app's code or on our own pages, and each form answer says where it comes from or why.

**State (2026-12-24):** first draft for issue [#208](https://github.com/scottii333/al-leith-racing/issues/208). Nothing has been typed into a store yet. The limits, sizes and questions were read on Apple's and Google's own pages on 2026-12-24 ([Sources](#sources)); read them again before the first submission. Neither store shows its forms publicly in full, so a question in the form may be worded a little differently from this page.

## What still waits for the owner

| # | To decide or do | Why it matters |
|---|---|---|
| 1 | **Is push part of the first release?** The code asks on every iPhone build and sends the phone's notification address after a yes, but nothing sends push in production yet | It changes one Apple privacy answer (Device ID) and the privacy policy |
| 2 | **Correct the privacy policy** and [privacy-facts.md](./privacy-facts.md) (list in [What does not match yet](#what-does-not-match-yet)), then the lawyer's reading | The policy and both stores' privacy answers must say the same |
| 3 | **The web page to ask for account deletion** ([#205](https://github.com/scottii333/al-leith-racing/issues/205)): put it live. `https://al-leithracing.com/en/delete-account` answered "not found" on 2026-12-24 | Google's Data safety form asks for the link |
| 4 | **Rights to every photo and video** in the app and in the screenshots. Known open question: Spareo's photo carries the photographer's signature (`client/docs/achievements-data.md`) | Apple 2.3.9 and the Content Rights question |
| 5 | **The two review accounts** in the production system, and a name, phone and email for the reviewers ([store-review-access.md](./store-review-access.md)) | Without a working sign-in the app is rejected. Production does not exist yet |
| 6 | **Copyright line:** `2026 Al Leith Racing` (proposed) or the seller's name, MIDLINE INVESTMENT L.L.C ([#566](https://github.com/scottii333/al-leith-racing/issues/566)) | Shown on the App Store page |
| 7 | **Google's target age group:** 18 and over is proposed | See [Target audience](#target-audience-and-content) |
| 8 | **Countries** where the app is offered | No decision on it was found in our documents |
| 9 | **A native Arabic speaker** reads the Arabic texts on this page | They were not checked by one |
| 10 | **An Arabic spelling of the name as a hidden search word** (`الليث`), yes or no. It is left out because the brand name is never translated | People who type the name in Arabic letters may not find the app |
| 11 | **Screenshots and Google's feature graphic:** make them, then approve them | See [Pictures](#pictures) |

## Apple: App Store Connect

### Texts

#### Name

English (15 of 30 characters):

```text
Al Leith Racing
```

Arabic (15 of 30 characters):

```text
Al Leith Racing
```

#### Subtitle

English (30 of 30 characters):

```text
Horse racing wins and trainers
```

Arabic (28 of 30 characters):

```text
سباق الخيل: انتصارات ومدربون
```

#### Promotional text

English (164 of 170 characters):

```text
The wins of Al Leith Racing with the facts of each race, the trainers by country and the stable in numbers. Members sign in for photos and videos from the trainers.
```

Arabic (135 of 170 characters):

```text
انتصارات Al Leith Racing مع حقائق كل سباق، والمدربون حسب البلد، والإسطبل بالأرقام. يسجّل الأعضاء الدخول لمشاهدة صور وفيديوهات المدربين.
```

This text can be changed at any time without a new version.

#### Description

English (1673 of 4000 characters):

```text
Al Leith Racing is a Libyan-owned racing stable. Its horses race as Al Leith Racing in the United Arab Emirates and as Al Leith Racing Club in Europe. This app shows the stable's wins, its trainers and its numbers, in English and Arabic.

For everyone, with no account
- Home: the latest result, the latest wins, the stable in numbers, the team and the stable's story.
- Wins: the stable's wins by season, with filters for group races and for each country.
- Race reports: the racecourse, date and trainer, and the jockey, distance, time, margin, surface and prize when they are on record.
- Team: the trainers by country, and the horses each one trains.
- Search: find a win or a trainer by the name of a horse, a trainer or a place.
- Notifications: a list of the stable's latest wins.

For members
The members' area is private. There is no sign-up: the stable invites each member.
- Updates: trainers post photos and videos, and can add a description, a horse and a feeling. Owners see every trainer's updates. Members like, comment and reply.
- Races: the upcoming races the trainers have added, with the horse, racecourse and date.
- Horses: a page for each horse, with its details and its record of wins.
- Community rules: each member agrees to them before entering the members' area.
- Report: members can report content and accounts to the system administrator.

Your account
- Sign in with your email and password. You can then choose to open the app with Face ID or Touch ID.
- Change your profile photo or your password, or delete your account, in the app.

The app is in English and Arabic, with a light and a dark appearance.

Contact: info@al-leithracing.com
```

Arabic (1442 of 4000 characters):

```text
Al Leith Racing إسطبل سباق خيل مملوك لليبيين. تتسابق خيوله باسم Al Leith Racing في الإمارات العربية المتحدة وباسم Al Leith Racing Club في أوروبا. يعرض هذا التطبيق انتصارات الإسطبل ومدربيه وأرقامه، بالعربية والإنجليزية.

للجميع، دون حساب
- الرئيسية: آخر نتيجة، وأحدث الانتصارات، والإسطبل بالأرقام، والفريق، وقصة الإسطبل.
- الانتصارات: انتصارات الإسطبل حسب الموسم، مع تصفية لسباقات المجموعات ولكل بلد.
- تقارير السباقات: مضمار السباق والتاريخ والمدرب، والفارس والمسافة والزمن والفارق والأرضية والجائزة عندما تكون مسجلة.
- الفريق: المدربون حسب البلد، والخيول التي يدربها كل منهم.
- البحث: ابحث عن فوز أو مدرب باسم حصان أو مدرب أو مكان.
- الإشعارات: قائمة بأحدث انتصارات الإسطبل.

للأعضاء
منطقة الأعضاء خاصة. لا يمكن إنشاء حساب من التطبيق: يدعو الإسطبل كل عضو.
- التحديثات: ينشر المدربون صورًا وفيديوهات، ويمكنهم إضافة وصف وحصان وشعور. يرى الملاك تحديثات كل المدربين. يمكن للأعضاء الإعجاب والتعليق والرد.
- السباقات: السباقات القادمة التي أضافها المدربون، مع الحصان ومضمار السباق والتاريخ.
- الخيول: صفحة لكل حصان، فيها تفاصيله وسجل انتصاراته.
- قواعد المجتمع: يوافق عليها كل عضو قبل دخول منطقة الأعضاء.
- الإبلاغ: يمكن للأعضاء الإبلاغ عن المحتوى والحسابات لمدير النظام.

حسابك
- سجّل الدخول ببريدك الإلكتروني وكلمة المرور. يمكنك بعد ذلك اختيار فتح التطبيق باستخدام Face ID أو Touch ID.
- غيّر صورة ملفك الشخصي أو كلمة المرور، أو احذف حسابك، من داخل التطبيق.

التطبيق بالعربية والإنجليزية، بمظهر فاتح ومظهر داكن.

للتواصل: info@al-leithracing.com
```

#### Keywords

English (93 of 100 bytes):

```text
thoroughbred,arabian,stable,jockey,turf,results,race report,racecourse,UAE,Dubai,Libya,France
```

Arabic (89 of 100 bytes):

```text
حصان,إسطبل,فارس,مضمار,نتائج,ليبيا,الإمارات,فرنسا
```

An Arabic letter counts as 2 bytes, so the Arabic list is shorter. Words are separated by a comma with no space. Apple asks not to repeat words from the name, the subtitle or the category, and not to use brand names or names of famous people, so no trainer, horse or race name is in the list.

**What's New** is not asked for the first version.

### Other fields

| Field | Answer | Where it comes from |
|---|---|---|
| Primary language | English (U.K.), with Arabic added | The app is in both; its English uses British spelling (`mobile/src/messages/en.json`) |
| Primary category | Sports | Apple's definition names professional teams, athletes and sports news |
| Secondary category | Leave empty | It is optional |
| Price | Free, nothing to buy inside | [releasing.md](./releasing.md), "Accounts" |
| Copyright | `2026 Al Leith Racing` (Apple adds the © sign) | Owner item 6. The website's Terms say the texts, photos and name belong to Al Leith Racing |
| Support address | English: `https://al-leithracing.com/en/contact` · Arabic: `https://al-leithracing.com/ar/contact` | Both opened on 2026-12-24. The page shows an email and a WhatsApp number, and no postal address |
| Marketing address | Leave empty | It is optional. The website's app page calls this "the private app", which does not fit a public listing |
| Privacy policy address | English: `https://al-leithracing.com/en/privacy` · Arabic: `https://al-leithracing.com/ar/privacy` | Both opened on 2026-12-24; the same addresses as in the app (`mobile/src/lib/data/contact.ts`) |
| Content rights | The app shows photos and race facts. Answer after owner item 4 | `mobile/src/lib/content/seed-photos.ts` lists the photos |
| Devices | iPhone only | `supportsTablet: false` in `mobile/app.json` |

### Age rating

Apple works out the rating from the answers. With these answers it is **13+**, because of Social Media.

| Question | Answer | Why |
|---|---|---|
| Parental controls · Age assurance | No · No | The app has neither |
| Unrestricted web access | No | The app opens only our own Privacy and Terms pages, and has no place to type a web address (`mobile/src/features/settings/settings-screen.tsx`) |
| User-generated content | Yes | Members post photos, videos, comments and replies ([spec.md](./spec.md), R4, R6, R27) |
| Social media | Yes | Members like and comment on updates in a feed. This gives 13+ |
| Social media turned off for people under 13 | No | The app does not ask for an age |
| Messaging and chat | No | There are no private messages, only comments and replies under an update. A Yes would not change the rating |
| Shared location · Advertising | No · No | [privacy-facts.md](./privacy-facts.md), "The phone" |
| Profanity, horror, alcohol, tobacco or drugs, dating | None | Not in the public content or the app's words. The community rules refuse abusive content (`communityRules` in `mobile/src/messages/en.json`) |
| Medical information, health or wellness | None | Not in the app |
| Sexual content or nudity | None | Refused by the community rules |
| Violence, weapons | None | Refused by the community rules |
| Gambling · Simulated gambling · Loot boxes | No · None · No | Nothing can be staked or won. Some race reports show the starting price as a race fact (`mobile/src/features/wins/report-facts.ts`) |
| Contests | None | The app shows the results of real races; its users do not compete |

### App Privacy

**Do you collect data from this app?** Yes. **Is any of it used for tracking?** No: there is no advertising and no tracking library (`mobile/package.json`, [privacy-facts.md](./privacy-facts.md)).

"Linked" means we can tell whose it is. Apple takes one answer for each kind of data, so a kind that is linked in one place is answered as linked.

| Apple's name | What it is here | Used for | Linked | Where it comes from |
|---|---|---|---|---|
| Name | A member's full name | App functionality | Yes | `backend/src/database/schema/people.ts` |
| Email address | A member's email | App functionality | Yes | Same file |
| User ID | The account's number | App functionality | Yes | Same file |
| Photos or videos | Profile photo, horse photos, the photos and videos of an update | App functionality | Yes | `people.ts`, `stable.ts` and `updates.ts` in `backend/src/database/schema/` |
| Other user content | Descriptions, feelings, comments, replies, reports, and a trainer's horses, races and wins | App functionality | Yes | `updates.ts`, `messages.ts`, `stable.ts` |
| Product interaction | Likes, who has watched an update, when a member last opened Updates; and the names of the screens opened, sent to Expo with no name | App functionality, analytics | Yes | `updates.ts`, `people.ts`; `mobile/src/lib/observe.ts` |
| Device ID | The iPhone's notification address, kept with the account; and Expo's random install number | App functionality, analytics | Yes. **No** if push is left out of the first release | `messages.ts` (`devices`), `mobile/src/lib/notifications/push.ts` |
| Coarse location | The country, which Expo works out from the internet address. The app never asks for the phone's location | Analytics | No | [Expo's page for Observe](https://docs.expo.dev/eas/observe/reference/store-privacy-declarations/) |
| Crash data | Errors and crashes, sent to Expo | App functionality | No | Same page; [decision 0055](./decisions/0055-eas-observe.md) |
| Performance data | Opening times, sent to Expo | App functionality | No | Same |
| Other diagnostic data | Phone model and system version, sent to Expo; and the internet address in our own server's log, kept 90 days in production | App functionality | No | Same; `infra/lib/stacks/api-gateway.ts`, `infra/lib/config/environments.ts` |

**Not collected:** exact location, contacts, phone number, payment details, purchases, health, web history. What people type in Search stays on the phone (`mobile/src/features/search/search-results.ts`). Face ID stays on the phone. Passwords go only to Amazon Cognito, our sign-in service ([sign-in.md](./sign-in.md)).

### Review notes

2385 of 4000 bytes. English only. Fill in the three places in square brackets **in App Store Connect, never in this file**. How to make the two accounts: [store-review-access.md](./store-review-access.md).

- **Sign-in required:** on.
- **User name:** `[REVIEW OWNER EMAIL - OWNER TO FILL IN]`
- **Password:** typed only in App Store Connect, from the company's password manager.

```text
Al Leith Racing is the app of a horse racing stable. It has a public part and a private members' area.

PUBLIC PART, NO ACCOUNT
On the first screen, slide the button to enter. The bottom menu has four icons: Home, Team, Wins and Sign in. Search and the notifications list are at the top of Home. All public pages work without an account.

MEMBERS' AREA, BY INVITATION ONLY
There is no sign-up in the app. The stable's system administrator invites each person and gives the account its role.
1. Tap the last icon of the bottom menu (Sign in).
2. Enter the email and password from the sign-in fields of this page. This account has the role Owner.
3. If the Community rules show, scroll down and tap "I agree".
4. If the app asks about Face ID or notifications, tap "Not now". Both are optional.
The members' area opens on Updates. The icons of the bottom menu are: Updates, Races, Trainers, Horses, Account.

SECOND ACCOUNT, ROLE TRAINER
Email: [REVIEW TRAINER EMAIL - OWNER TO FILL IN]
Password: [FROM THE COMPANY PASSWORD MANAGER - TYPE IT ONLY IN APP STORE CONNECT]
A trainer sees only their own updates, races and horses. The + in the bottom menu posts an update with photos or videos.

No one-time code is asked for. The server stays on during the whole review.

THE THIRD ROLE
The system administrator invites and removes members, edits the public pages and acts on reports. We do not give this account because it changes live data.

CONTENT MADE BY MEMBERS
- Each member agrees to the community rules before entering the members' area.
- An owner reports an update with the "..." on it. Owners and trainers report another member's comment with the "..." on it, and an account from its profile.
- The system administrator reads each report and can remove the content or the member's access.
- Contact details: Account, Contact us (owner), or Account, Settings, Contact us (trainer).

DELETE ACCOUNT
Owner: Account, Delete account. Trainer: Account, Settings, Delete account. It asks for the password and deletes the account at once. If you try it, please tell us in the review messages and we will invite the account again.

The app has no purchases and no advertising. Some race reports show the starting price: it is a fact from the race record, and nothing in the app can be played or paid for.

Contact for this review: [NAME, PHONE WITH COUNTRY CODE, EMAIL - OWNER TO FILL IN]
```

## Google: Play Console

### Texts

#### App name

English (15 of 30 characters):

```text
Al Leith Racing
```

Arabic (15 of 30 characters):

```text
Al Leith Racing
```

#### Short description

English (76 of 80 characters):

```text
Race wins, race reports and trainers of Al Leith Racing. English and Arabic.
```

Arabic (74 of 80 characters):

```text
انتصارات Al Leith Racing وتقارير السباقات والمدربون، بالعربية والإنجليزية.
```

#### Full description

English (1678 of 4000 characters):

```text
Al Leith Racing is a Libyan-owned racing stable. Its horses race as Al Leith Racing in the United Arab Emirates and as Al Leith Racing Club in Europe. This app shows the stable's wins, its trainers and its numbers, in English and Arabic.

For everyone, with no account
- Home: the latest result, the latest wins, the stable in numbers, the team and the stable's story.
- Wins: the stable's wins by season, with filters for group races and for each country.
- Race reports: the racecourse, date and trainer, and the jockey, distance, time, margin, surface and prize when they are on record.
- Team: the trainers by country, and the horses each one trains.
- Search: find a win or a trainer by the name of a horse, a trainer or a place.
- Notifications: a list of the stable's latest wins.

For members
The members' area is private. There is no sign-up: the stable invites each member.
- Updates: trainers post photos and videos, and can add a description, a horse and a feeling. Owners see every trainer's updates. Members like, comment and reply.
- Races: the upcoming races the trainers have added, with the horse, racecourse and date.
- Horses: a page for each horse, with its details and its record of wins.
- Community rules: each member agrees to them before entering the members' area.
- Report: members can report content and accounts to the system administrator.

Your account
- Sign in with your email and password. You can then choose to open the app with your fingerprint or face.
- Change your profile photo or your password, or delete your account, in the app.

The app is in English and Arabic, with a light and a dark appearance.

Contact: info@al-leithracing.com
```

Arabic (1443 of 4000 characters):

```text
Al Leith Racing إسطبل سباق خيل مملوك لليبيين. تتسابق خيوله باسم Al Leith Racing في الإمارات العربية المتحدة وباسم Al Leith Racing Club في أوروبا. يعرض هذا التطبيق انتصارات الإسطبل ومدربيه وأرقامه، بالعربية والإنجليزية.

للجميع، دون حساب
- الرئيسية: آخر نتيجة، وأحدث الانتصارات، والإسطبل بالأرقام، والفريق، وقصة الإسطبل.
- الانتصارات: انتصارات الإسطبل حسب الموسم، مع تصفية لسباقات المجموعات ولكل بلد.
- تقارير السباقات: مضمار السباق والتاريخ والمدرب، والفارس والمسافة والزمن والفارق والأرضية والجائزة عندما تكون مسجلة.
- الفريق: المدربون حسب البلد، والخيول التي يدربها كل منهم.
- البحث: ابحث عن فوز أو مدرب باسم حصان أو مدرب أو مكان.
- الإشعارات: قائمة بأحدث انتصارات الإسطبل.

للأعضاء
منطقة الأعضاء خاصة. لا يمكن إنشاء حساب من التطبيق: يدعو الإسطبل كل عضو.
- التحديثات: ينشر المدربون صورًا وفيديوهات، ويمكنهم إضافة وصف وحصان وشعور. يرى الملاك تحديثات كل المدربين. يمكن للأعضاء الإعجاب والتعليق والرد.
- السباقات: السباقات القادمة التي أضافها المدربون، مع الحصان ومضمار السباق والتاريخ.
- الخيول: صفحة لكل حصان، فيها تفاصيله وسجل انتصاراته.
- قواعد المجتمع: يوافق عليها كل عضو قبل دخول منطقة الأعضاء.
- الإبلاغ: يمكن للأعضاء الإبلاغ عن المحتوى والحسابات لمدير النظام.

حسابك
- سجّل الدخول ببريدك الإلكتروني وكلمة المرور. يمكنك بعد ذلك اختيار فتح التطبيق باستخدام بصمة الإصبع أو الوجه.
- غيّر صورة ملفك الشخصي أو كلمة المرور، أو احذف حسابك، من داخل التطبيق.

التطبيق بالعربية والإنجليزية، بمظهر فاتح ومظهر داكن.

للتواصل: info@al-leithracing.com
```

The only difference from Apple's description is the unlock line: Android uses the phone's fingerprint or face. Notifications are described only as the list inside the app, because messages to a locked Android phone are not built.

### Other fields

| Field | Answer | Where it comes from |
|---|---|---|
| App or game · Price | App · Free | [releasing.md](./releasing.md) |
| Category | Sports | Google's examples: sports news and commentary, score tracking, game coverage |
| Tags | Up to 5, chosen from Google's own list in the console | The list shows only there |
| Contact email (required, public) | `info@al-leithracing.com` | `mobile/src/lib/data/contact.ts` |
| Website | `https://al-leithracing.com` | Same |
| Phone (optional, public) | Leave empty, or `+971 55 734 7459` | The WhatsApp number the app and website show |
| Privacy policy | `https://al-leithracing.com/en/privacy` | Same address as in the app |
| Devices | Phones only: leave tablets out in the device catalog | [decision 0082](./decisions/0082-phones-only.md) |

### App content: the short answers

| Declaration | Answer | Why |
|---|---|---|
| Ads | **No**, the app has no ads | No advertising library in `mobile/package.json` |
| Advertising ID, if asked | No | Same; the development build does not ask for that permission. Check the release build |
| News app | No | The category is Sports |
| Financial features | "My app doesn't provide any financial features" | Nothing to pay, buy or invest in |
| Health | "My app doesn't provide any health features" | Not in the app |
| AI-made pictures (asked for each store picture) | No, if the pictures are real screenshots and photos | Answer again for each picture |

### Content rating

Give `info@al-leithracing.com` or a company email. Google's public pages do not show the full list of questions, so answer from these facts:

| Subject | Answer | Why |
|---|---|---|
| Kind of app | Not a game. Not the social networking kind | Google keeps that kind for apps with little content beyond what users provide. Our public pages are our own content |
| Can users interact or exchange content? | **Yes** | Members post, comment, reply and share photos |
| Is the user's exact location shown to others? | No | The app never reads it |
| Digital purchases | No | Nothing to buy |
| Casinos, gambling halls or racetracks | No | Google means apps that imitate betting or teach how to play the odds. Ours shows race results |
| Violence, sex, drugs, alcohol, bad language | No | Not in the content; refused by the community rules |

### Target audience and content

- **Proposed: "Ages 18 and over" only.** The members are the stable's owners and trainers, and our privacy policy says the app is not aimed at children. Google says ages 13 to 15 may count as children in some countries, which brings extra rules.
- Leave **Restrict Minor Access** off, unless the owner wants to stop people under 18 from downloading the app.
- **Does the store page appeal to children?** No. Use no cartoon pictures.

### Data safety

This form is about the Android app only. The Android app sends no notification address, so none is listed (`mobile/src/lib/notifications/push.ts`).

| Question | Answer | Why |
|---|---|---|
| Does the app collect or share the listed kinds of data? | Yes | The table below |
| Is all of it encrypted on the way? | Yes | A store build stops if our server's address is not https (`mobile/app.config.ts`); files, sign-in and Expo use https too |
| Can people create an account in the app? | No. The stable's system administrator invites each person | [spec.md](./spec.md), R14 |
| Can people ask for their data to be deleted? | Yes | In the app: Settings, Delete account ([spec.md](./spec.md), R21) |
| Link to ask for account deletion | `https://al-leithracing.com/en/delete-account` **once it is live**. Until then: `https://al-leithracing.com/en/privacy#app-delete`, which gives an email to write to | Owner item 3 |
| What stays after a deletion (Google wants people told) | A note that an account was deleted, with no name or email; reports the member sent; backups for 14 days; server logs for 90 days | [decision 0097](./decisions/0097-how-an-account-is-deleted.md), `infra/lib/config/environments.ts` |

**Shared with other companies: No for every line.** Amazon Web Services and Expo handle the data for us, which Google counts as collecting, not sharing.

| Google's name | What it is here | Required or optional | Used for |
|---|---|---|---|
| Name · Email address | A member's details, typed by the system administrator | Required | App functionality, account management |
| User IDs | The account's number | Required | App functionality, account management |
| Photos · Videos | What a member picks: profile photo, horse photo, update | Optional | App functionality |
| Other user-generated content | Descriptions, comments, replies, reports, horses, races, wins | Optional | App functionality |
| Other actions | Likes | Optional | App functionality |
| App interactions | Who has watched an update, when a member last opened Updates, names of the screens opened (Expo) | Required | App functionality, analytics |
| Approximate location | The country, which Expo works out from the internet address | Required | Analytics |
| Crash logs · Diagnostics | Errors, crashes and opening times (Expo) | Required | App functionality, analytics |
| Device or other IDs | Expo's random install number; the internet address in our server's log | Required | App functionality, analytics, security |

None of it is handled only for a moment ("ephemerally"): all of it is stored. The files behind each line are the ones in the Apple table above.

### Sign-in details

Choose that part of the app is restricted, then add the instructions in English. Up to five sets are allowed. Type the emails and passwords **only in Play Console**.

Set 1, `Review Owner`, "Any other instructions":

```text
Tap the last icon of the bottom menu (Sign in) and enter the email and password. Role: Owner. It sees the updates, races and horses of all trainers. If the Community rules show, scroll down and tap "I agree". If the app asks about fingerprint or face unlock, tap "Not now". No one-time code is asked for. There is no sign-up: the stable invites each member. Home, Team, Wins and Search are public and need no account.
```

Set 2, `Review Trainer`:

```text
Sign in the same way. Role: Trainer. It sees only its own updates, races and horses. The + in the bottom menu posts an update with photos or videos. No one-time code is asked for.
```

Set 3 is optional: a separate account for Google's automatic test before launch ([store-review-access.md](./store-review-access.md)).

## Pictures

### Which screens

The same eight, in this order, in English and again in Arabic. At least one in dark mode.

| # | Screen | Note |
|---|---|---|
| 1 | Home: the latest result | Public |
| 2 | Wins: results at a glance and the season list | Public |
| 3 | A race report: UAE Breeders' Cup for Arabian Purebreds, 12 December 2026 | Public. Pick a win **without** a starting price, so no picture shows one |
| 4 | Team: the trainers by country | Public |
| 5 | A trainer's sheet with the horses | Public |
| 6 | Updates | Members' area |
| 7 | A race on its own page | Members' area |
| 8 | A horse's page | Members' area |

- Pictures 6 to 8 use the review accounts with made-up names: Apple asks for "fictional account information instead of data from a real person" (2.3.9).
- Never the first screen, the sign-in screen or the launch picture (Apple 2.3.3). No Android phone in Apple's pictures (2.3.10).
- No words such as "best" or "number one", and no phone frame around Google's pictures.
- Take them after the "Seen by" line is removed ([#520](https://github.com/scottii333/al-leith-racing/issues/520)), or it shows in picture 6.

### Sizes

| Store | Picture | Size in pixels | How many |
|---|---|---|---|
| Apple | iPhone with Dynamic Island, medium (iPhone 18 Pro, 17 Pro, 17) | 1206 × 2622 or 1179 × 2556 | At least 1, up to 10 for each language. **Required** |
| Apple | iPhone with Dynamic Island, large (iPhone 18 Pro Max, 17 Pro Max) | 1320 × 2868, 1290 × 2796 or 1260 × 2736 | Make them too: Apple's table asks for this size or the older 1284 × 2778 |
| Apple | iPhone Duo | Outer 1398 × 2034, inner 2007 × 2853 | Not needed now. Required from April 2027 for apps built with the iOS 27.1 tools or later |
| Google | Phone screenshots | Each side 320 to 3840, the long side at most 2.3 times the short one. Use at least 1080 wide, for example 1080 × 2400 | 2 to 8. Four or more to be eligible for Google's recommendations |
| Google | App icon | 512 × 512, PNG, up to 1 MB | 1, made from `mobile/assets/images/icon.png` |
| Google | Feature graphic | 1024 × 500, JPEG or PNG without transparency | 1. **Not made yet** |

Apple takes JPEG or PNG without transparency. Google takes JPEG or 24-bit PNG without transparency, up to 8 MB each. No iPad or tablet pictures ([decision 0082](./decisions/0082-phones-only.md)).

## What does not match yet

Found on 2026-12-24 while writing this page. The answers above follow **the code**. Each line needs a correction in the place named, before the first submission.

| What | Says one thing | The code says another |
|---|---|---|
| Location | The privacy policy says the app does not use location; [releasing.md](./releasing.md), "Privacy answers", does not list it | The app never asks the phone, but Expo works out the country from the internet address and tells apps to declare it |
| Screens opened | [releasing.md](./releasing.md) and [privacy-facts.md](./privacy-facts.md) do not list it | `mobile/src/lib/observe.ts` sends the names of the screens to Expo |
| Internet addresses | [privacy-facts.md](./privacy-facts.md) and the policy say we keep nothing about visitors | Our server's log keeps the address of every call, 90 days in production (`infra/lib/stacks/api-gateway.ts`) |
| Push | [privacy-facts.md](./privacy-facts.md) says "in the Preview app only" | `mobile/src/lib/notifications/push.ts` runs in every iPhone build, production too |
| Push on Android | The policy says Apple and Google deliver notifications | Android push is not built |
| Reports a member sent | The policy's "What stays" does not name them | They stay after the account is deleted ([decision 0097](./decisions/0097-how-an-account-is-deleted.md)) |
| OpenAI | The policy does not name it | The server sends it the English of public content, with people's names, to write the Arabic ([privacy-facts.md](./privacy-facts.md)) |
| Race days | The policy and the Terms say race days are on the app's public pages | The app has no public race days page: races are in the members' area |
| Photo permission message | "Used only when you pick a profile photo or a video to post." (`mobile/app.json`) | Horse photos, photos in updates and the administrator's content photos use it too |
| Privacy policy link in the app | [releasing.md](./releasing.md) says Settings has it | Settings is only for signed-in members, so a visitor has no link to the policy or to Contact us |
| "The private app" | The website's app page (`membersApp` in `client/messages/en.json`) | [releasing.md](./releasing.md) says the app is a public listing, not a private business app |
| Filter for bad words | Apple 1.2 asks for a way to filter content before it is posted | Not on `main` on 2026-12-24 |
| Wins since July 2025 | The website counts 30 (6 in the UK) | The app's saved copy says 29 (5 in the UK), so no total is written on this page |

## Where the facts come from

| Sentence in the texts | Source |
|---|---|
| Libyan-owned; the two racing names | `client/messages/en.json`, `aboutPage` and `legalDocs.terms` |
| Home, Wins, Team, Search and their contents | `mobile/src/features/home/home-feed.tsx`, `wins/`, `team/`, `search/`; [spec.md](./spec.md), section 3 |
| What a race report shows | `mobile/src/features/wins/report-facts.ts` |
| A visitor's notifications list the latest wins | `mobile/src/features/notifications/notifications-screen.tsx` |
| Updates, likes, comments, replies | [spec.md](./spec.md), R3, R4, R6, R27 |
| Races and horses | [spec.md](./spec.md), R7, R8, R9, R28 |
| Community rules and reports | [spec.md](./spec.md), R22, R23 |
| Invited accounts only | [spec.md](./spec.md), R14 |
| Unlock, password, photo, delete account | [spec.md](./spec.md), R11, R21, R29, R31 |

## Sources

All read on 2026-12-24.

- **Apple:** [app information](https://developer.apple.com/help/app-store-connect/reference/app-information) (name, subtitle) · [version information](https://developer.apple.com/help/app-store-connect/reference/platform-version-information) (promotional text, description, keywords, support address, copyright, review notes) · [search](https://developer.apple.com/app-store/search/) (keywords) · [categories](https://developer.apple.com/app-store/categories/) · [languages](https://developer.apple.com/help/app-store-connect/reference/app-store-localizations) · [screenshots](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications) · [age ratings](https://developer.apple.com/help/app-store-connect/reference/age-ratings-values-and-definitions) · [App Privacy](https://developer.apple.com/app-store/app-privacy-details/) · [review guidelines](https://developer.apple.com/app-store/review/guidelines/) (last updated by Apple on 2026-10-16)
- **Google:** [store texts](https://support.google.com/googleplay/android-developer/answer/9859152) · [pictures](https://support.google.com/googleplay/android-developer/answer/9866151) · [rules for texts](https://support.google.com/googleplay/android-developer/answer/9898842) · [categories and tags](https://support.google.com/googleplay/android-developer/answer/9859673) · [App content](https://support.google.com/googleplay/android-developer/answer/9859455) · [sign-in details](https://support.google.com/googleplay/android-developer/answer/15748846) · [content rating](https://support.google.com/googleplay/android-developer/answer/9859655) and its [help topics](https://support.google.com/googleplay/android-developer/topic/6181287) · [target audience](https://support.google.com/googleplay/android-developer/answer/9867159) · [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469) · [account deletion](https://support.google.com/googleplay/android-developer/answer/13327111) · [financial features](https://support.google.com/googleplay/android-developer/answer/13849271) · [health](https://support.google.com/googleplay/android-developer/answer/14738291) · [AI-made pictures](https://support.google.com/googleplay/android-developer/answer/17262077) · [gambling](https://support.google.com/googleplay/android-developer/answer/9877032)
- **Expo:** [what Observe sends](https://docs.expo.dev/eas/observe/reference/store-privacy-declarations/) · [what updates send](https://docs.expo.dev/eas-update/store-privacy-declarations/)

## How to change it

Change this page in the same pull request that changes what the app does or collects, and count the limited fields again. Then change the same words in both stores, the website's privacy policy and [privacy-facts.md](./privacy-facts.md), so all of them say the same.
