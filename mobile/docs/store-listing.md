# Store listing: what to paste in the App Store and Google Play

**In plain words:** this page holds every text and every form answer the two stores ask for before the first review, in English and Arabic, ready to copy. The grey boxes are the texts to paste. Next to each one is its real length and the store's limit. The texts state only facts found in the app's code or on our own pages, and each form answer says where it comes from or why.

**State (2026-12-24):** first draft for issue [#208](https://github.com/scottii333/al-leith-racing/issues/208). Nothing has been typed into a store yet. The limits, sizes and questions were read on Apple's and Google's own pages on 2026-12-24 ([Sources](#sources)); read them again before the first submission. Neither store shows its forms publicly in full, so a question in the form may be worded a little differently from this page. When each step is done: [go-live.md](./go-live.md).

## What still waits for the owner

| # | To decide or do | Advice, and why it matters |
|---|---|---|
| 1 | **Are notifications to a locked phone (push) part of the first release?** | Yes on iPhone, once one has arrived on a real phone in Preview. Android later: it is not built. It changes one Apple privacy answer (Device ID) and the privacy policy |
| 2 | **The privacy policy:** name the company MIDLINE INVESTMENT L.L.C in it or not ([#566](https://github.com/scottii333/al-leith-racing/issues/566)), then a lawyer's reading | Yes, name it: Apple shows that company as the seller. The policy and both stores' answers must say the same |
| 3 | **Rights to every photo and video** in the app and in the pictures. Known open question: Spareo's photo carries the photographer's signature (`client/docs/achievements-data.md`) | Ask in writing, or replace the photo. Apple 2.3.9 and the Content Rights question |
| 4 | **A name, phone number and email** for the reviewers, and the two review accounts ([store-review-access.md](./store-review-access.md)) | A person who answers the same day. Without a working sign-in the app is refused |
| 5 | **Copyright line:** `2026 Al Leith Racing` or `2026 MIDLINE INVESTMENT L.L.C` | Whoever owns the rights: ask the lawyer in item 2. Shown on the App Store page |
| 6 | **Google's target age group** | 18 and over. See [Target audience](#target-audience-and-content) |
| 7 | **Countries** where the app is offered | Leave out mainland China, where some apps need [a government number (ICP)](https://developer.apple.com/help/app-store-connect/reference/app-information). Ask the lawyer about Brazil and the United States first: Brazil, Texas and, from 1 January 2027, California have [laws on checking a user's age](https://developer.apple.com/support/age-assurance/), and our app asks for no age |
| 8 | **A native Arabic speaker** reads the Arabic texts on this page and the two iPhone questions in `mobile/app.json`. Face ID: "يُستخدم فقط لفتح التطبيق من دون كلمة المرور." Photos: "يُستخدم فقط عند اختيار صور أو مقاطع فيديو لملفك الشخصي أو لحصان أو لتحديث أو لانتصار أو لمدرّب." | They were not checked by one |
| 9 | **An Arabic spelling of the name as a hidden search word** (`الليث`), yes or no | Left out, because the brand name is never translated. People who type the name in Arabic letters may not find the app |
| 10 | **Pictures and Google's feature graphic:** approve them, and choose if Google's page may show the game | Leave the game out of Google's pictures. See [Pictures](#pictures) |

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
The wins of Al Leith Racing with the facts of each race, the trainers by country and a short 3D horse game. Members sign in for photos and videos from the trainers.
```

Arabic (148 of 170 characters):

```text
انتصارات Al Leith Racing مع حقائق كل سباق، والمدربون حسب البلد، ولعبة خيل قصيرة ثلاثية الأبعاد. يسجّل الأعضاء الدخول لمشاهدة صور وفيديوهات المدربين.
```

This text can be changed at any time without a new version.

#### Description

English (1896 of 4000 characters):

```text
Al Leith Racing is a Libyan-owned racing stable. Its horses race as Al Leith Racing in the United Arab Emirates and as Al Leith Racing Club in Europe. This app shows the stable's wins, its trainers and its numbers, and has a short horse game, in English and Arabic.

For everyone, with no account
- Home: the latest result, the latest wins, the stable in numbers, the team and the stable's story.
- Horse game: ride Miss Yechance in a short 3D race against four rivals. Change lane, jump, and collect horseshoes for a boost. It works without internet. There is no betting and nothing to buy.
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

Arabic (1639 of 4000 characters):

```text
Al Leith Racing إسطبل سباق خيل مملوك لليبيين. تتسابق خيوله باسم Al Leith Racing في الإمارات العربية المتحدة وباسم Al Leith Racing Club في أوروبا. يعرض هذا التطبيق انتصارات الإسطبل ومدربيه وأرقامه، وفيه لعبة خيل قصيرة، بالعربية والإنجليزية.

للجميع، دون حساب
- الرئيسية: آخر نتيجة، وأحدث الانتصارات، والإسطبل بالأرقام، والفريق، وقصة الإسطبل.
- لعبة الخيل: اركب Miss Yechance في سباق قصير ثلاثي الأبعاد ضد أربعة منافسين. غيّر المسار واقفز واجمع الحدوات لزيادة السرعة. تعمل دون إنترنت، وليس فيها مراهنات ولا شيء للشراء.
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

English (98 of 100 bytes):

```text
thoroughbred,arabian,stable,jockey,turf,results,race report,racecourse,UAE,Dubai,Libya,France,game
```

Arabic (98 of 100 bytes):

```text
حصان,إسطبل,فارس,مضمار,نتائج,ليبيا,الإمارات,فرنسا,لعبة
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
| Copyright | `2026 Al Leith Racing` (Apple adds the © sign) | Owner item 5. The website's Terms say the texts, photos and name belong to Al Leith Racing |
| Support address | English: `https://al-leithracing.com/en/contact` · Arabic: `https://al-leithracing.com/ar/contact` | Both opened on 2026-12-24. The page shows an email and a WhatsApp number, and no postal address |
| Marketing address | Leave empty | It is optional. The website's app page calls this "the private app", which does not fit a public listing |
| Privacy policy address | English: `https://al-leithracing.com/en/privacy` · Arabic: `https://al-leithracing.com/ar/privacy` | Both opened on 2026-12-24; the same addresses as in the app (`mobile/src/lib/data/contact.ts`) |
| Content rights | The app shows photos and race facts. Answer after owner item 3 | `mobile/src/lib/content/seed-photos.ts` lists the photos |
| Devices | iPhone only | `supportsTablet: false` in `mobile/app.json` |

### Age rating

Apple works out the rating from the answers. With these answers it is **13+**, because of Social Media. In Brazil the same answer gives A16.

| Question | Answer | Why |
|---|---|---|
| Parental controls · Age assurance | No · No | The app has neither |
| Unrestricted web access | No | The app opens only our own Privacy and Terms pages, and has no place to type a web address (`mobile/src/hooks/use-website-page.ts`) |
| User-generated content | Yes | Members post photos, videos, comments and replies ([spec.md](./spec.md), R4, R6, R27) |
| Social media | Yes | Members like and comment on updates in a feed. This gives 13+ |
| Social media turned off for people under 13 | No | The app does not ask for an age |
| Messaging and chat | No | There are no private messages, only comments and replies under an update. A Yes would not change the rating |
| Shared location (new question) | No | The app never shows where a person is |
| Dating and relationships (new question) | None | Not in the app |
| Advertising | No | [privacy-facts.md](./privacy-facts.md), "The phone" |
| Profanity, horror, alcohol, tobacco or drugs | None | Not in the public content or the app's words. The community rules refuse abusive content (`communityRules` in `mobile/src/messages/en.json`) |
| Medical information, health or wellness | None | Not in the app |
| Sexual content or nudity | None | Refused by the community rules |
| Violence, weapons | None | Refused by the community rules. The horse game has none: a horse that touches a fence only slows down |
| Gambling · Simulated gambling · Loot boxes | No · None · No | Nothing can be staked or won, in the horse game either: no betting, odds or coins ([spec.md](./spec.md), R36). Some race reports show the starting price as a race fact (`mobile/src/features/wins/report-facts.ts`) |
| Contests | None | The app shows the results of real races. In the horse game a person races against the phone, never against other people |

Apple added the two new questions on 16 November 2026 and wants them answered for every app by [12 January 2027](https://developer.apple.com/news/?id=yxkh08us).

### App Privacy

**Do you collect data from this app?** Yes. **Is any of it used for tracking?** No: there is no advertising and no tracking library (`mobile/package.json`, [privacy-facts.md](./privacy-facts.md)).

"Linked" means we can tell whose it is. Apple takes one answer for each kind of data, so a kind that is linked in one place is answered as linked.

| Apple's name | What it is here | Used for | Linked | Sure? | Where it comes from |
|---|---|---|---|---|---|
| Name | A member's full name | App functionality | Yes | Yes | `backend/src/database/schema/people.ts` |
| Email address | A member's email | App functionality | Yes | Yes | Same file |
| User ID | The account's number | App functionality | Yes | Yes | Same file |
| Photos or videos | Profile photo, horse photos, the photos and videos of an update, the system administrator's pictures of wins and trainers | App functionality | Yes | Yes | `people.ts`, `stable.ts`, `updates.ts` and `content.ts` in `backend/src/database/schema/` |
| Other user content | Descriptions, feelings, comments, replies, reports, and a trainer's horses, races and wins | App functionality | Yes | Yes | `updates.ts`, `messages.ts`, `stable.ts` |
| Product interaction | Likes, who has watched an update, when a member last opened Updates; and the names of the screens opened, sent to Expo with no name | App functionality, analytics | Yes | Yes | `updates.ts`, `people.ts`; `mobile/src/lib/observe.ts` |
| Device ID | The iPhone's notification address, kept with a member's account or alone for a visitor; and Expo's random install number | App functionality, analytics | Yes | **Waits for owner item 1.** Without push the answer to "linked" is No | `messages.ts` (`devices`), `mobile/src/lib/notifications/push.ts` |
| Coarse location | The country, which Expo works out from the internet address. The app never asks for the phone's location | Analytics | No | Yes | [Expo's page for Observe](https://docs.expo.dev/eas/observe/reference/store-privacy-declarations/). Expo's own privacy file in the app does not list it, so tick it by hand |
| Crash data | Errors and crashes, sent to Expo | App functionality | No | Yes | Same page; [decision 0055](./decisions/0055-eas-observe.md) |
| Performance data | Opening times, sent to Expo | App functionality | No | Yes | Same |
| Other diagnostic data | Phone model and system version, sent to Expo; and the internet address in our own server's log, kept 90 days in production | App functionality | No | Yes. Apple says to declare an internet address by its use and names diagnostics as one choice | Same; `infra/lib/stacks/api-gateway.ts`, `infra/lib/config/environments.ts` |

**Not collected:** exact location, contacts, phone number, payment details, purchases, health, web history. What people type in Search stays on the phone (`mobile/src/features/search/search-results.ts`), and so do the horse game's best time, number of races and sound settings, so Apple's "Gameplay content" is not collected ([decision 0118](./decisions/0118-horse-game-in-the-app.md)). Check this line again on the code of the release build. Face ID stays on the phone. Passwords go only to Amazon Cognito, our sign-in service ([sign-in.md](./sign-in.md)).

### Review notes

2940 of 4000 bytes. English only. Fill in the three places in square brackets **in App Store Connect, never in this file**. How to make the two accounts: [store-review-access.md](./store-review-access.md).

- **Sign-in required:** on.
- **User name:** `[REVIEW OWNER EMAIL - OWNER TO FILL IN]`
- **Password:** typed only in App Store Connect, from the company's password manager.

```text
Al Leith Racing is the app of a horse racing stable. It has a public part and a private members' area.

PUBLIC PART, NO ACCOUNT
On the first screen, slide the button to enter. The bottom menu has five icons: Home, Team, Game, Wins and Sign in. Search and the notifications list are at the top of Home. All public pages work without an account.

HORSE GAME, NO ACCOUNT
Tap the middle icon of the bottom menu (Game), then Play. It opens a short 3D horse race against four rivals controlled by the phone. It turns the phone's picture sideways. The game is inside the app and works without internet. It has no betting, no odds, no coins and nothing to buy. The best time stays on the phone.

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

These two accounts see each other's posts and are kept apart from the members' private posts. Every feature works the same.

No one-time code is asked for. The server stays on during the whole review.

THE THIRD ROLE
The system administrator invites and removes members, edits the public pages and acts on reports. We do not give this account because it changes live data.

CONTENT MADE BY MEMBERS
- Each member agrees to the community rules before entering the members' area.
- Our server refuses comments, updates, horses, races and wins that hold rude words.
- An owner reports an update with the "..." on it. Owners and trainers report another member's comment with the "..." on it, and an account from its profile.
- The system administrator reads each report and can remove the content or the member's access.
- Contact details: Account, Contact us (owner), or Account, Settings, Contact us (trainer).

DELETE ACCOUNT
Owner: Account, Delete account. Trainer: Account, Settings, Delete account. It asks for the password and deletes the account at once. If you try it, please tell us in the review messages and we will invite the account again.

The app has no purchases and no advertising. Some race reports show the starting price: it is a fact from the race record. Nothing in the app can be bet on or paid for.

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

English (74 of 80 characters):

```text
Race wins, race reports and trainers of Al Leith Racing, and a horse game.
```

Arabic (69 of 80 characters):

```text
انتصارات Al Leith Racing وتقارير السباقات والمدربون، ولعبة خيل قصيرة.
```

#### Full description

English (1901 of 4000 characters):

```text
Al Leith Racing is a Libyan-owned racing stable. Its horses race as Al Leith Racing in the United Arab Emirates and as Al Leith Racing Club in Europe. This app shows the stable's wins, its trainers and its numbers, and has a short horse game, in English and Arabic.

For everyone, with no account
- Home: the latest result, the latest wins, the stable in numbers, the team and the stable's story.
- Horse game: ride Miss Yechance in a short 3D race against four rivals. Change lane, jump, and collect horseshoes for a boost. It works without internet. There is no betting and nothing to buy.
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

Arabic (1640 of 4000 characters):

```text
Al Leith Racing إسطبل سباق خيل مملوك لليبيين. تتسابق خيوله باسم Al Leith Racing في الإمارات العربية المتحدة وباسم Al Leith Racing Club في أوروبا. يعرض هذا التطبيق انتصارات الإسطبل ومدربيه وأرقامه، وفيه لعبة خيل قصيرة، بالعربية والإنجليزية.

للجميع، دون حساب
- الرئيسية: آخر نتيجة، وأحدث الانتصارات، والإسطبل بالأرقام، والفريق، وقصة الإسطبل.
- لعبة الخيل: اركب Miss Yechance في سباق قصير ثلاثي الأبعاد ضد أربعة منافسين. غيّر المسار واقفز واجمع الحدوات لزيادة السرعة. تعمل دون إنترنت، وليس فيها مراهنات ولا شيء للشراء.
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
| Advertising ID, if asked | No | Same; the finished release settings do not ask for that permission (checked 2026-12-24) |
| Photo and video permissions | Nothing to declare | The app opens the phone's own picker and asks for no photo permission ([releasing.md](./releasing.md#store-answers-already-in-appjson)) |
| Other permission forms (exact alarms, full-screen notifications, all files, list of installed apps, kinds of foreground service) | Nothing to declare | The release settings ask for none of them (checked 2026-12-24) |
| News app | No | The category is Sports |
| Financial features | "My app doesn't provide any financial features" | Nothing to pay, buy or invest in |
| Health | "My app doesn't provide any health features" | Not in the app |
| AI-made pictures (asked for each store picture) | No, if the pictures are real screenshots and photos | Answer again for each picture |

### Content rating

Give `info@al-leithracing.com` or a company email. Google's public pages do not show the full list of questions, so answer from these facts:

| Subject | Answer | Why |
|---|---|---|
| Kind of app | Not a game: the short horse game is one of the five tabs in an app about a stable. Not the social networking kind | Google keeps that kind for apps with little content beyond what users provide. Our public pages are our own content |
| Can users interact or exchange content? | **Yes** | Members post, comment, reply and share photos |
| Is the user's exact location shown to others? | No | The app never reads it |
| Digital purchases | No | Nothing to buy |
| Casinos, gambling halls or racetracks | No | Google means apps that imitate betting or teach how to play the odds. Ours shows real race results and a short race with fences to jump, with no betting, odds or coins |
| Violence, sex, drugs, alcohol, bad language | No | Not in the content; refused by the community rules |

### Target audience and content

- **Proposed: "Ages 18 and over" only.** The members are the stable's owners and trainers, and our privacy policy says the app is not aimed at children. Google says ages 13 to 15 may count as children in some countries, which brings extra rules.
- Leave **Restrict Minor Access** off, unless the owner wants to stop people under 18 from downloading the app.
- **Does the store page appeal to children?** No. Google "may reject" an app for adults whose store page has "youthful animation", so the horse game, drawn like a cartoon film, stays out of Google's pictures (owner item 10).

### Data safety

This form is about the Android app only. The Android app sends no notification address, so none is listed (`mobile/src/lib/notifications/push.ts`). Add it to "Device or other IDs" when Android push is built.

| Question | Answer | Why |
|---|---|---|
| Does the app collect or share the listed kinds of data? | Yes | The table below |
| Is all of it encrypted on the way? | Yes | A store build stops if our server's address is not https (`mobile/app.config.ts`); files, sign-in and Expo use https too |
| Can people create an account in the app? | No. The stable's system administrator invites each person | [spec.md](./spec.md), R14. **Not sure** how the form words an account made outside the app: read its choices |
| Can people ask for their data to be deleted? | Yes | In the app: Settings, Delete account ([spec.md](./spec.md), R21) |
| Link to ask for account deletion | `https://al-leithracing.com/en/delete-account` (Arabic: `/ar/delete-account`) | Both opened on 2026-12-24 |
| What stays after a deletion (Google wants people told) | A note that an account was deleted, with no name or email; reports the member sent; backups for 14 days; server logs for 90 days | [decision 0097](./decisions/0097-how-an-account-is-deleted.md), `infra/lib/config/environments.ts` |

**Shared with other companies: No for every line.** Amazon Web Services and Expo handle the data for us, which Google counts as collecting, not sharing.

| Google's name | What it is here | Required or optional | Used for | Sure? |
|---|---|---|---|---|
| Name · Email address | A member's details, typed by the system administrator | Required | App functionality, account management | Yes |
| User IDs | The account's number | Required | App functionality, account management | Yes |
| Photos · Videos | What a member picks: profile photo, horse photo, update; the system administrator's pictures of wins and trainers | Optional | App functionality | Yes |
| Other user-generated content | Descriptions, comments, replies, reports, horses, races, wins | Optional | App functionality | Yes |
| Other actions | Likes | Optional | App functionality | Yes |
| App interactions | Who has watched an update, when a member last opened Updates, names of the screens opened (Expo) | Required | App functionality, analytics | Yes |
| Approximate location | The country, which Expo works out from the internet address | Required | Analytics | Yes, Google asks for exactly this case |
| Crash logs · Diagnostics | Errors, crashes and opening times (Expo) | Required | App functionality, analytics | Yes |
| Device or other IDs | Expo's random install number; the internet address in our server's log | Required | App functionality, analytics, security | **Not sure** for the internet address: Google says to declare it by its use, and names no kind for a security log |

None of it is handled only for a moment ("ephemerally"): all of it is stored. The files behind each line are the ones in the Apple table above.

### Sign-in details

Choose that part of the app is restricted, then add the instructions in English. Up to five sets are allowed. Type the emails and passwords **only in Play Console**.

Set 1, `Review Owner`, "Any other instructions":

```text
Tap the last icon of the bottom menu (Sign in) and enter the email and password. Role: Owner. It sees the updates, races and horses of the Review Trainer account; the members' private posts are kept apart. If the Community rules show, scroll down and tap "I agree". If the app asks about fingerprint or face unlock, tap "Not now". No one-time code is asked for. There is no sign-up: the stable invites each member. Home, Team, Game, Wins and Search are public and need no account.
```

Set 2, `Review Trainer`:

```text
Sign in the same way. Role: Trainer. It sees only its own updates, races and horses. The + in the bottom menu posts an update with photos or videos. No one-time code is asked for.
```

Set 3 is optional: a separate account for Google's automatic test before launch ([store-review-access.md](./store-review-access.md)).

## Pictures

### Which screens

In this order, in English and again in Arabic. At least one in dark mode.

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
| 9 | The horse game during a race | Public. **Apple only.** The picture is sideways, so width and height change places |

- Pictures 6 to 8 use the review accounts with made-up names: Apple asks for "fictional account information instead of data from a real person" (2.3.9).
- Never the first screen, the sign-in screen or the launch picture (Apple 2.3.3). No Android phone in Apple's pictures (2.3.10).
- No words such as "best" or "number one", and no phone frame around Google's pictures.
- Take picture 6 signed in as the review owner. "Seen by" shows only to the trainer who posted.

### How many

| Store | The least the store accepts today | Our plan | Phone to take them on |
|---|---|---|---|
| Apple | 1 for each of the two iPhone sizes | 9 screens × 2 sizes × 2 languages = 36 | iPhone 17 Pro (1206 × 2622) and iPhone 17 Pro Max (1320 × 2868) |
| Google | 2 phone screenshots, 1 icon, 1 feature graphic | 8 screens × 2 languages = 16, 1 icon, 1 feature graphic | Pixel 8 (1080 × 2400) |

### Sizes

| Store | Picture | Size in pixels | How many |
|---|---|---|---|
| Apple | iPhone with Dynamic Island, medium (iPhone 18 Pro, 17 Pro, 17) | 1206 × 2622 or 1179 × 2556 | 1 to 10 for each language. **Required** |
| Apple | iPhone with Dynamic Island, large (iPhone 18 Pro Max, 17 Pro Max) | 1320 × 2868, 1290 × 2796 or 1260 × 2736 | 1 to 10 for each language. **Required**, or the older 1284 × 2778 in its place |
| Apple | iPhone Duo | Outer 1398 × 2034, inner 2007 × 2853 | Not needed now. Required from April 2027 for apps built with the iOS 27.1 tools or later, and [Expo builds ours with those](https://docs.expo.dev/build-reference/infrastructure/) |
| Google | Phone screenshots | Each side 320 to 3840, the long side at most 2.3 times the short one. Use at least 1080 wide, for example 1080 × 2400 | 2 to 8. Four or more to be eligible for Google's recommendations |
| Google | App icon | 512 × 512, PNG, up to 1 MB | 1, made from `mobile/assets/images/icon.png` |
| Google | Feature graphic | 1024 × 500, JPEG or PNG without transparency | 1. **Not made yet** |

Apple takes JPEG or PNG without transparency. Google takes JPEG or 24-bit PNG without transparency, up to 8 MB each. No iPad or tablet pictures ([decision 0082](./decisions/0082-phones-only.md)).

## What does not match yet

Found on 2026-12-24 while writing this page. The answers above follow **the code**. Each line is done in the place named, before the first submission.

| What | Where | To do |
|---|---|---|
| Country | Privacy policy | Add that Expo works out the country from the internet address. The app itself never asks for the phone's location |
| Visitors | Privacy policy | Name what a visit without an account leaves: the internet address in the server's log for 90 days, and a notification address if the visitor turns notifications on |
| Push | Privacy policy | Name only Apple until Android push is built |
| OpenAI | Privacy policy | Name it: it writes the Arabic of our public content ([privacy-facts.md](./privacy-facts.md)) |
| Race days | Privacy policy and Terms | They are in the members' area, not on the app's public pages |
| "The private app" | The website's app page (`membersApp` in `client/messages/en.json`) | Say it is a public listing with a private members' area |
| Wins since July 2025 | The app's saved copy says 30 (6 in the UK) since 2026-12-24, as the website counts. The numbers our server holds may still say 29 and 5 | The admin sets 30 and 6 (Account, Admin, Content, Stable numbers) ([#248](https://github.com/scottii333/al-leith-racing/issues/248)); until then no total is written on this page |

## Where the facts come from

| Sentence in the texts | Source |
|---|---|
| Libyan-owned; the two racing names | `client/messages/en.json`, `aboutPage` and `legalDocs.terms` |
| Home, Wins, Team, Search and their contents | `mobile/src/features/home/home-feed.tsx`, `wins/`, `team/`, `search/`; [spec.md](./spec.md), section 3 |
| The horse game: free of accounts and internet, four rivals, lanes, jumps, 8 horseshoes for a boost, no betting | [spec.md](./spec.md), R36; [decision 0118](./decisions/0118-horse-game-in-the-app.md); `game/README.md`, `game/js/words.js` |
| What a race report shows | `mobile/src/features/wins/report-facts.ts` |
| A visitor's notifications list the latest wins | `mobile/src/features/notifications/notifications-screen.tsx` |
| Updates, likes, comments, replies | [spec.md](./spec.md), R3, R4, R6, R27 |
| Races and horses | [spec.md](./spec.md), R7, R8, R9, R28 |
| Community rules, reports and the word filter | [spec.md](./spec.md), R22, R23; [decision 0116](./decisions/0116-word-filter.md) |
| Invited accounts only | [spec.md](./spec.md), R14 |
| Unlock, password, photo, delete account | [spec.md](./spec.md), R11, R21, R29, R31 |

## Sources

All read on 2026-12-24.

- **Apple:** [app information](https://developer.apple.com/help/app-store-connect/reference/app-information) (name, subtitle) · [version information](https://developer.apple.com/help/app-store-connect/reference/platform-version-information) (promotional text, description, keywords, support address, copyright, review notes) · [search](https://developer.apple.com/app-store/search/) (keywords) · [categories](https://developer.apple.com/app-store/categories/) · [languages](https://developer.apple.com/help/app-store-connect/reference/app-store-localizations) · [screenshots](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications) · [age ratings](https://developer.apple.com/help/app-store-connect/reference/age-ratings-values-and-definitions) · [App Privacy](https://developer.apple.com/app-store/app-privacy-details/) · [new age questions](https://developer.apple.com/news/?id=yxkh08us) · [laws on age checks](https://developer.apple.com/support/age-assurance/) (updated by Apple on 2026-12-23) · [account deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/) · [review guidelines](https://developer.apple.com/app-store/review/guidelines/) (last updated by Apple on 2026-10-16)
- **Google:** [store texts](https://support.google.com/googleplay/android-developer/answer/9859152) · [pictures](https://support.google.com/googleplay/android-developer/answer/9866151) · [rules for texts](https://support.google.com/googleplay/android-developer/answer/9898842) · [categories and tags](https://support.google.com/googleplay/android-developer/answer/9859673) · [App content](https://support.google.com/googleplay/android-developer/answer/9859455) · [sign-in details](https://support.google.com/googleplay/android-developer/answer/15748846) · [content rating](https://support.google.com/googleplay/android-developer/answer/9859655) and its [help topics](https://support.google.com/googleplay/android-developer/topic/6181287) · [target audience](https://support.google.com/googleplay/android-developer/answer/9867159) · [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469) · [account deletion](https://support.google.com/googleplay/android-developer/answer/13327111) · [content made by users](https://support.google.com/googleplay/android-developer/answer/9876937) · [financial features](https://support.google.com/googleplay/android-developer/answer/13849271) · [health](https://support.google.com/googleplay/android-developer/answer/14738291) · [AI-made pictures](https://support.google.com/googleplay/android-developer/answer/17262077) · [gambling](https://support.google.com/googleplay/android-developer/answer/9877032)
- **Expo:** [what Observe sends](https://docs.expo.dev/eas/observe/reference/store-privacy-declarations/) · [what updates send](https://docs.expo.dev/eas-update/store-privacy-declarations/) · [the build machines](https://docs.expo.dev/build-reference/infrastructure/)

## How to change it

Change this page in the same pull request that changes what the app does or collects, and count the limited fields again. Then change the same words in both stores, the website's privacy policy and [privacy-facts.md](./privacy-facts.md), so all of them say the same.
