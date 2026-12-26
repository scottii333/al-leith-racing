# Store listing: what to paste in the App Store and Google Play

**In plain words:** this page holds every text and every form answer the two stores ask for before the first review, in English and Arabic, ready to copy. The grey boxes are the texts to paste. Next to each one is its real length and the store's limit. The texts state only facts found in the app's code or on our own pages, and each form answer says where it comes from or why.

**State (2026-12-24):** ready to paste for issue [#208](https://github.com/scottii333/al-leith-racing/issues/208), once the owner's answers below are in. Nothing has been typed into a store yet. **Every Arabic text on this page is still to be read by a native reader** (owner item 8). The limits, sizes and questions were read on Apple's and Google's own pages on 2026-12-24 and checked again on 2026-12-25 ([Sources](#sources)); read them again before the first submission. Neither store shows its forms publicly in full, so a question in the form may be worded a little differently from this page. When each step is done: [go-live.md](./go-live.md).

## What blocks the first submission

In this order. "Time" is written only where the store or the service states it. The steps themselves are in [go-live.md](./go-live.md).

| # | What must be done first | Who | Time |
|---|---|---|---|
| 1 | The live server exists and holds the public content: reviewers use the real app on it (go-live.md, [Part 2](./go-live.md#part-2-the-free-part-of-production-on-aws) and [Part 4](./go-live.md#part-4-the-paid-part-of-production-on-aws)) | Owner clicks, lead prepares and checks | Email service (SES): first answer [within 96 hours](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html) |
| 2 | The privacy policy says what the app does ([list](#what-does-not-match-yet)) and Claude has checked it with the Terms ([go-live.md](./go-live.md), step 2) | Lead writes and checks, owner approves | Not known |
| 3 | The nightly clean-up really deletes on the live server, because the policy promises 30 days ([decision 0122](./decisions/0122-nightly-clean-up.md)). Switched on in the code with the owner's yes (2026-12-26); it starts when the live server is deployed ([go-live.md](./go-live.md), step 25) | Owner deploys, lead checks its first line | |
| 4 | Written permission for every photo and video (owner item 3) | Owner | |
| 5 | Push on a real iPhone proven, or left out of the first release (owner item 1) | Owner | Arrived 2026-12-25; tap not tried |
| 6 | All Arabic checked: this page, the two iPhone questions, the community rules, the policy and the Terms (owner item 8) | Claude | App, this page and the iPhone questions checked 2026-12-26; policy and Terms with go-live step 2 |
| 7 | Apple's newest agreement accepted, the app made in both stores, then one store build of each. The first Android file is uploaded by hand | Owner, lead guides | |
| 8 | The two review accounts with sample posts, and a contact person ([store-review-access.md](./store-review-access.md)) | Owner | |
| 9 | The pictures and Google's feature graphic ([Pictures](#pictures)) | Lead makes, owner approves | |
| 10 | The forms on this page typed in, the countries and Google's trader answer chosen | Owner, lead guides | |

**Then the stores:** Apple reviews "at least 50% of submissions in less than 24 hours and 90% in less than 48 hours" ([App Review](https://developer.apple.com/distribute/app-review/)). Google can take [up to 7 days, or longer in exceptional cases](https://support.google.com/googleplay/android-developer/answer/9859751). After the owner's release click, an app can take [up to 24 hours](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/select-an-app-store-version-release-option) to appear at Apple. **Not needed:** Google's test with 12 testers for 14 days, which is only for new personal accounts; ours is an organization ([releasing.md](./releasing.md#accounts)).

## What still waits for the owner

| # | To decide or do | Advice, and why it matters |
|---|---|---|
| 1 | **Are notifications to a locked phone (push) part of the first release?** | Yes on iPhone, once one has arrived on a real phone in Preview (new-win and new-horse pushes did on 2026-12-25; a tap is not tried yet). Android later: it is not built. It changes one Apple privacy answer (Device ID) and the privacy policy |
| 2 | **The privacy policy:** name the company MIDLINE INVESTMENT L.L.C in it or not ([#566](https://github.com/scottii333/al-leith-racing/issues/566)), then Claude's check of the words (owner, 2026-12-26: no lawyer) | Yes, name it: Apple shows that company as the seller, and Google wants the company of the store page, or the app, named in the policy. The policy and both stores' answers must say the same |
| 3 | **Rights to every photo and video** in the app and in the pictures. Known open question: Spareo's photo carries the photographer's signature (`client/docs/achievements-data.md`) | Ask in writing, or replace the photo. Apple 2.3.9 and the Content Rights question |
| 4 | **A name, phone number and email** for the reviewers, and the two review accounts ([store-review-access.md](./store-review-access.md)) | A person who answers the same day. Without a working sign-in the app is refused |
| 5 | ~~Copyright line~~ **Chosen 2026-12-26:** `2026 MIDLINE INVESTMENT L.L.C` | The company of the store accounts, as on its D-U-N-S record. Shown on the App Store page |
| 6 | **Google's target age group** | 18 and over. See [Target audience](#target-audience-and-content) |
| 7 | **Countries** where the app is offered | Leave out mainland China, where some apps need [a government number (ICP)](https://developer.apple.com/help/app-store-connect/reference/app-information). Think about Brazil and the United States first: Brazil, Texas and, from 1 January 2027, California have [laws on checking a user's age](https://developer.apple.com/support/age-assurance/), and our app asks for no age |
| 8 | ~~A native Arabic speaker reads~~ **Claude checked (2026-12-26)** the Arabic texts on this page and the two iPhone questions in `mobile/app.json`. Face ID: "يُستخدم فقط لفتح التطبيق من دون كلمة المرور." Photos: "يُستخدم فقط عند اختيار صور أو مقاطع فيديو لملفك الشخصي أو لحصان أو لتحديث أو لفوز أو لمدرّب." | Checked against dictionaries; no hired reader (owner, 2026-12-26). No native speaker has read them |
| 9 | **An Arabic spelling of the name as a hidden search word** (`الليث`), yes or no | Left out, because the brand name is never translated. People who type the name in Arabic letters may not find the app |
| 10 | **Pictures and Google's feature graphic:** approve them, and choose if Google's page may show the game | Leave the game out of Google's pictures. See [Pictures](#pictures) |
| 11 | **One crash fact still goes to Expo without a question:** the text of an error that stopped the app opening, sent with the next check for a quick fix. Apple 5.1.1(ii) wants a yes for usage data, "even if such data is considered to be anonymous", or a legitimate interest under European law. Expo's speed and crash numbers are switched off since 2026-12-26 ([decision 0055](./decisions/0055-eas-observe.md)) | Keep it for the first release: it comes built into quick fixes, and no setting stops only this. Declare it in both stores, as below and name it in the policy. The other way is to drop quick fixes |
| 12 | **A postal address and phone number on the website's Contact page.** Apple says the support page must lead to a "legal address, email address, telephone number", "as may be required by local law" | Add the company's address if a law requires it. Today the page has the email and a WhatsApp number |
| 13 | **France, because of encryption.** Our sign-in library proves the password with maths of its own inside the app. Apple asks for a [French encryption declaration](https://developer.apple.com/help/app-store-connect/reference/export-compliance-documentation-for-encryption) when an app offered in France uses a standard method "not provided within the Apple operating system" | Leave France out of the countries at first, until the French agency for this (ANSSI) answers in writing. That the password proof falls under Apple's sentence, and that no paper is needed without France, is our reading of Apple's table: it does not name sign-in. What the app uses: [releasing.md](./releasing.md#store-answers-already-in-appjson) |
| 14 | **How a trainer reports a person.** The store descriptions say "members can report content and accounts". An owner can do both, for a trainer's account. A trainer can report a comment, and the app has no button yet for the person who wrote it | (a) Add "Report this person" to the "..." menu of a comment, our advice: the text and rule R22 then hold for everyone, and Google asks for a way to report "content and users" ([its page](https://support.google.com/googleplay/android-developer/answer/9876937)). Or (b) change the sentence in both languages. Until you choose, the texts stay as they are |

**Item 7, new on [Apple's page](https://developer.apple.com/support/age-assurance/) since 2026-12-23:** a law in Alabama starts on 1 January 2027, with its rules not finished, and rules for Apple Accounts "will soon apply" in Indonesia and the United Arab Emirates.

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

Arabic (155 of 170 characters):

```text
انتصارات Al Leith Racing مع تفاصيل كل سباق، والمدربون حسب البلد، ولعبة خيل قصيرة ثلاثية الأبعاد. يسجّل الأعضاء الدخول لمشاهدة صور ومقاطع فيديو من المدربين.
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

Arabic (1642 of 4000 characters):

```text
Al Leith Racing إسطبل سباق خيل مملوك لليبيين. تتسابق خيوله باسم Al Leith Racing في الإمارات العربية المتحدة وباسم Al Leith Racing Club في أوروبا. يعرض هذا التطبيق انتصارات الإسطبل ومدربيه وأرقامه، وفيه لعبة خيل قصيرة، بالعربية والإنجليزية.

للجميع، دون حساب
- الرئيسية: آخر نتيجة، وأحدث الانتصارات، والإسطبل بالأرقام، والفريق، وقصة الإسطبل.
- لعبة الخيل: اركب Miss Yechance في سباق قصير ثلاثي الأبعاد ضد أربعة منافسين. غيّر المسار واقفز واجمع الحدوات لزيادة السرعة. تعمل دون إنترنت، وليس فيها مراهنات ولا شيء للشراء.
- الانتصارات: انتصارات الإسطبل حسب الموسم، مع تصفية لسباقات الفئات ولكل بلد.
- تقارير السباقات: مضمار السباق والتاريخ والمدرب، والفارس والمسافة والزمن والفارق والأرضية والجائزة عندما تكون مسجلة.
- الفريق: المدربون حسب البلد، والخيول التي يدربها كل منهم.
- البحث: ابحث عن فوز أو مدرب باسم حصان أو مدرب أو مكان.
- الإشعارات: قائمة بأحدث انتصارات الإسطبل.

للأعضاء
منطقة الأعضاء خاصة. لا يمكن إنشاء حساب من التطبيق: يدعو الإسطبل كل عضو.
- التحديثات: ينشر المدربون صورًا ومقاطع فيديو، ويمكنهم إضافة وصف وحصان وشعور. يرى الملاك تحديثات كل المدربين. يمكن للأعضاء الإعجاب والتعليق والرد.
- السباقات: السباقات القادمة التي أضافها المدربون، مع الحصان ومضمار السباق والتاريخ.
- الخيول: صفحة لكل حصان، فيها تفاصيله وسجل انتصاراته.
- قواعد المجتمع: يوافق عليها كل عضو قبل دخول منطقة الأعضاء.
- الإبلاغ: يمكن للأعضاء الإبلاغ إلى مدير النظام عن المحتوى والحسابات.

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

#### What's New

Apple does not show this field for the first version, and asks for it on every later one (up to 4000 characters). Write then what changed, in both languages. The first text for Google is [below](#release-notes).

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
| SKU (our own code for the app, shown to nobody) | `al-leith-racing` | Free to choose, and it can never change |
| License agreement | Apple's standard one | Our Terms are on the website; Apple's applies when we give no other |
| Accessibility labels | Leave empty for the first release | Voluntary today. Each one is a promise, so test each feature on a phone first ([Apple's page](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels)) |
| Trader (European Union) | Yes, already declared | [releasing.md](./releasing.md#accounts) |
| Papers for China, Vietnam, South Korea or medical apps | None | They are asked of games, casino apps and health apps; our category is Sports. Mainland China is left out (owner item 7) |
| Encryption | Nothing to type: the app already answers "no" | `usesNonExemptEncryption: false` in `mobile/app.json`. To be confirmed (owner item 13) |
| Release | "Manually release this version" | Approval then does not publish by itself |

### Age rating

Apple works out the rating from the answers. With these answers it is **13+**, because of Social Media. In Brazil the same answer gives A16.

| Question | Answer | Why |
|---|---|---|
| Parental controls · Age assurance | No · No | The app has neither |
| Unrestricted web access | No | Inside the app only our own Privacy, Terms and Contact pages open, and there is no place to type a web address (`mobile/src/hooks/use-website-page.ts`). The members' Contact us screen opens WhatsApp, the email app or Instagram, outside the app (`contact-screen.tsx`) |
| User-generated content | Yes | Members post photos, videos, comments and replies ([spec.md](./spec.md), R4, R6, R27) |
| Social media | Yes | Members like and comment on updates in a feed. This gives 13+ |
| Social media turned off for people under 13 | No | The app does not ask for an age |
| Messaging and chat | **Yes** | Apple's meaning includes "public posting", and members comment and reply under an update. There are no private messages. It does not change the rating |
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
| Name | A member's full name; and the name a visitor types on the website's Contact page | App functionality | Yes | Yes | `backend/src/database/schema/people.ts`, `client/src/lib/contact-schema.ts` |
| Email address | A member's email; and the one a visitor types on the Contact page | App functionality | Yes | Yes | Same files |
| Phone number | The mobile number a visitor types on the Contact page, and whether it is on WhatsApp | App functionality | Yes | Yes, declared to be safe (below) | `client/src/lib/contact-schema.ts` |
| Customer support | The subject and message a visitor sends from the Contact page | App functionality | Yes | Yes, declared to be safe (below) | Same file |
| User ID | The account's number | App functionality | Yes | Yes | `backend/src/database/schema/people.ts` |
| Photos or videos | Profile photo, horse photos, the photos and videos of an update, the system administrator's pictures of wins and trainers | App functionality | Yes | Yes | `people.ts`, `stable.ts`, `updates.ts` and `content.ts` in `backend/src/database/schema/` |
| Other user content | Descriptions, feelings, comments, replies, reports, and a trainer's horses, races and wins | App functionality | Yes | Yes | `updates.ts`, `messages.ts`, `stable.ts` |
| Product interaction | Likes, who has watched an update, when a member last opened Updates, how many files a member sent that day; and how a visitor uses Google's robot check on the Contact page | App functionality | Yes | Yes | `updates.ts`, `people.ts`; `client/src/components/shared/RecaptchaCheckbox.tsx` |
| Device ID | The iPhone's notification address, kept with a member's account or alone for a visitor; and Expo's random install number | App functionality, analytics | Yes | **Waits for owner item 1.** Without push the answer to "linked" is No | `messages.ts` (`devices`), `mobile/src/lib/notifications/push.ts`, [Expo's page for quick fixes](https://docs.expo.dev/eas-update/store-privacy-declarations/) |
| Crash data | The text of an error that stopped the app opening, and which quick fixes failed to start, sent to Expo | App functionality | No | Yes | [Expo's page for quick fixes](https://docs.expo.dev/eas-update/store-privacy-declarations/) |
| Other diagnostic data | The internet address in our own logs (the server's and the file storage's), kept 90 days in production, and in the log of our website's host when the Privacy, Terms or Contact page is opened; and the internet address and browser details that Google's robot check reads on the Contact page, with any cookie it sets | App functionality | **Yes** | Yes. Apple says to declare an internet address by its use and names diagnostics as one choice. Our logs are linked: Apple counts personal data under privacy laws as linked, and the storage log also holds the file's name, which can hold an account's number | `api-gateway.ts` and `media-stack.ts` in `infra/lib/stacks/`, `infra/lib/config/environments.ts` |

**Not collected:** performance data, screen names and approximate location (Expo's speed and crash numbers are switched off, [decision 0055](./decisions/0055-eas-observe.md), and Expo works no location out of a check for a quick fix), exact location, contacts, payment details, purchases, health, web history. The app never reads the phone's own number or address book: a number arrives only when a visitor types it on the Contact page. What people type in Search stays on the phone (`mobile/src/features/search/search-results.ts`), and so do the horse game's best time, number of races and sound settings, so Apple's "Gameplay content" is not collected ([decision 0118](./decisions/0118-horse-game-in-the-app.md)). Check this line again on the code of the release build. Face ID stays on the phone. Passwords go only to Amazon Cognito, our sign-in service ([sign-in.md](./sign-in.md)).

**Why the Contact page is in this table:** since 2026-12-26 the end of Home opens our website's Contact page inside the app ([privacy-facts.md](./privacy-facts.md#the-contact-page)). Apple says data collected through web pages must be declared, unless people are browsing the open web. Apple lets an app leave out a rare, optional form only when it meets all of Apple's conditions, one being that the person gives the data "in your app's interface". Ours is a web page, so we declare it ([Apple's page](https://developer.apple.com/app-store/app-privacy-details/), read 2026-12-26).

**The public list of trainers and jockeys is separate from the accounts**, so their names are not in this table. A trainer on it can also be a member, and nothing links the two ([decision 0063](./decisions/0063-public-content-and-app-accounts-apart.md)). For the Arabic, the server sends OpenAI the English words of that public list: a trainer's name, biography and photo description, and a win's race words, names, report and photo descriptions (`trainer-translation.ts` and `win-translation.ts` in `backend/src/content/`). It never sends anything read from an account, an update or a comment. The privacy policy must say so, and Apple also asks for the person's "explicit permission" before personal data goes to another company's AI (5.1.2(i)). Whether that covers names already published in race results, and the names and biographies of the public trainers, who can also be members, is settled with the policy check ([go-live.md](./go-live.md), step 2).

**Privacy file in the build** (the list of reasons Apple wants for some phone functions): nothing to add. The libraries bring their own, and Expo's iPhone project joins them into one. Not yet seen on a finished upload: Apple sends an email if a reason is missing. Xcode's privacy report built from those files also lists performance data, because Observe's library declares what it could collect; nothing of that kind is sent while it is switched off, so the answers above leave it out.

### Review notes

3911 of 4000 bytes. English only. Fill in the four places in square brackets **in App Store Connect, never in this file**. How to make the two accounts: [store-review-access.md](./store-review-access.md). Apple refuses notes that miss what the app is for, the tested phones, the services it uses or a working account ([Apple's list](https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review/)). If push is left out (owner item 1), take out "Apple notifications" and "or notifications".

- **Sign-in required:** on.
- **User name:** `[REVIEW OWNER EMAIL - OWNER TO FILL IN]`
- **Password:** typed only in App Store Connect, from the company's password manager.

```text
Al Leith Racing is the app of a horse racing stable. It has a public part and a private members' area.

WHAT IT IS FOR
The public part shows the stable's wins, race reports and trainers to anyone who follows horse racing, and has a short horse game. In the members' area the stable's trainers post updates about the horses for the horses' owners. The app is free, sells nothing and has no advertising.

PUBLIC PART, NO ACCOUNT
On the first screen, slide the button to enter. The bottom menu has five icons: Home, Team, Game, Wins and Sign in. Search and the notifications list are at the top of Home. The Privacy Policy, the Terms and Contact us are at the end of Home; members have them in Settings.

HORSE GAME, NO ACCOUNT
Tap the middle icon of the bottom menu (Game), then Play. It is a short 3D horse race against four rivals controlled by the phone, and it turns the picture sideways. It is inside the app and works without internet. It has no betting, no coins and nothing to buy. The best time stays on the phone.

MEMBERS' AREA, BY INVITATION ONLY
There is no sign-up in the app. The stable's system administrator invites each person and gives the account its role.
1. Tap the last icon of the bottom menu (Sign in).
2. Enter the email and password from the sign-in fields of this page. This account has the role Owner (the app calls it "Al Leith Racing Member").
3. If the Community rules show, scroll down and tap "I agree".
4. If the app asks about Face ID or notifications, tap "Not now". Both are optional.
It opens on Updates. The icons of the bottom menu are: Updates, Races, Trainers, Horses, Account.

SECOND ACCOUNT, ROLE TRAINER
Email: [REVIEW TRAINER EMAIL - OWNER TO FILL IN]
Password: [FROM THE COMPANY PASSWORD MANAGER - TYPE IT ONLY IN APP STORE CONNECT]
A trainer sees only their own updates, races and horses. The + in the bottom menu posts an update with photos or videos.

The Owner account sees what the Trainer account posts. Both are kept apart from the members' private posts. Every feature works the same.

No one-time code is asked for. The server stays on during the whole review.

THE THIRD ROLE
The system administrator invites and removes members, edits the public pages and acts on reports. We do not give this account because it changes live data. We can send a video of its screens.

CONTENT MADE BY MEMBERS
- Each member agrees to the community rules before entering the members' area. We have no tolerance for objectionable content or abusive users.
- Only trainers that we invite post updates with photos and videos. Members add comments and their own profile photo.
- Our server refuses comments, replies, updates, horses, races and wins that hold a word from its list of rude words.
- An owner reports an update with the "..." on it, and a trainer's account from its profile. Owners and trainers report another member's comment with the "..." on it.
- The system administrator reads each report and can remove the content or the member's access.
- Contact details: Account, Contact us (owner), or Account, Settings, Contact us (trainer).

DELETE ACCOUNT
Owner: Account, Delete account. Trainer: Account, Settings, Delete account. It asks for the password and deletes the account at once. If you try it, please tell us and we will invite the account again.

GOOD TO KNOW
- Some race reports show the starting price under "Odds". It is a fact from the race record. Nothing can be bet on.
- The app works the same in every country, in English and Arabic.
- Services we use: Amazon Web Services (sign-in, server, files), Expo (app updates), Apple notifications, and OpenAI (our server uses it to write the Arabic of the public pages). The Contact us page of our website uses Resend (email) and Google reCAPTCHA (robot check).
- Tested on: [IPHONE MODELS AND IOS VERSIONS - TO FILL IN]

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

English (73 of 80 characters):

```text
Race wins, race reports and trainers of Al Leith Racing, and a horse game
```

Arabic (68 of 80 characters):

```text
انتصارات Al Leith Racing وتقارير السباقات والمدربون، ولعبة خيل قصيرة
```

Google wants no full stop when this text is one sentence.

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

Arabic (1643 of 4000 characters):

```text
Al Leith Racing إسطبل سباق خيل مملوك لليبيين. تتسابق خيوله باسم Al Leith Racing في الإمارات العربية المتحدة وباسم Al Leith Racing Club في أوروبا. يعرض هذا التطبيق انتصارات الإسطبل ومدربيه وأرقامه، وفيه لعبة خيل قصيرة، بالعربية والإنجليزية.

للجميع، دون حساب
- الرئيسية: آخر نتيجة، وأحدث الانتصارات، والإسطبل بالأرقام، والفريق، وقصة الإسطبل.
- لعبة الخيل: اركب Miss Yechance في سباق قصير ثلاثي الأبعاد ضد أربعة منافسين. غيّر المسار واقفز واجمع الحدوات لزيادة السرعة. تعمل دون إنترنت، وليس فيها مراهنات ولا شيء للشراء.
- الانتصارات: انتصارات الإسطبل حسب الموسم، مع تصفية لسباقات الفئات ولكل بلد.
- تقارير السباقات: مضمار السباق والتاريخ والمدرب، والفارس والمسافة والزمن والفارق والأرضية والجائزة عندما تكون مسجلة.
- الفريق: المدربون حسب البلد، والخيول التي يدربها كل منهم.
- البحث: ابحث عن فوز أو مدرب باسم حصان أو مدرب أو مكان.
- الإشعارات: قائمة بأحدث انتصارات الإسطبل.

للأعضاء
منطقة الأعضاء خاصة. لا يمكن إنشاء حساب من التطبيق: يدعو الإسطبل كل عضو.
- التحديثات: ينشر المدربون صورًا ومقاطع فيديو، ويمكنهم إضافة وصف وحصان وشعور. يرى الملاك تحديثات كل المدربين. يمكن للأعضاء الإعجاب والتعليق والرد.
- السباقات: السباقات القادمة التي أضافها المدربون، مع الحصان ومضمار السباق والتاريخ.
- الخيول: صفحة لكل حصان، فيها تفاصيله وسجل انتصاراته.
- قواعد المجتمع: يوافق عليها كل عضو قبل دخول منطقة الأعضاء.
- الإبلاغ: يمكن للأعضاء الإبلاغ إلى مدير النظام عن المحتوى والحسابات.

حسابك
- سجّل الدخول ببريدك الإلكتروني وكلمة المرور. يمكنك بعد ذلك اختيار فتح التطبيق باستخدام بصمة الإصبع أو الوجه.
- غيّر صورة ملفك الشخصي أو كلمة المرور، أو احذف حسابك، من داخل التطبيق.

التطبيق بالعربية والإنجليزية، بمظهر فاتح ومظهر داكن.

للتواصل: info@al-leithracing.com
```

The only difference from Apple's description is the unlock line: Android uses the phone's fingerprint or face. Notifications are described only as the list inside the app, because messages to a locked Android phone are not built.

#### Release notes

Google shows these as "What's new". Up to 500 characters for each language, and no advertising words. In the console, each text goes between the tags of its language, which already stand in the box.

English (368 of 500 characters):

```text
The first version of the Al Leith Racing app.
- The stable's wins by season, with race reports.
- The trainers by country, and the horses each one trains.
- A short 3D horse game that works without internet.
- A private members' area with updates from the trainers, upcoming races and a page for each horse.
- In English and Arabic, with a light and a dark appearance.
```

Arabic (315 of 500 characters):

```text
النسخة الأولى من تطبيق Al Leith Racing.
- انتصارات الإسطبل حسب الموسم، مع تقارير السباقات.
- المدربون حسب البلد، والخيول التي يدربها كل منهم.
- لعبة خيل قصيرة ثلاثية الأبعاد تعمل دون إنترنت.
- منطقة خاصة للأعضاء، فيها تحديثات المدربين والسباقات القادمة وصفحة لكل حصان.
- بالعربية والإنجليزية، بمظهر فاتح ومظهر داكن.
```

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
| Trader | Yes, for the account and then for the app. Google also asks for the app's terms: `https://al-leithracing.com/en/terms` | Same answer as at Apple. Due by 1 February 2027 ([Google's page](https://support.google.com/googleplay/android-developer/answer/17594752)) |
| Shown to everyone about an organization | Legal name, D-U-N-S number, legal address, developer email and developer phone number | [Google's page](https://support.google.com/googleplay/android-developer/answer/13628312). Check that each is right before the release |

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
| AI-made pictures (a box to tick for each store picture) | Leave it empty, if the pictures are real screenshots and photos | Tick it for a picture that AI made or changed, the feature graphic too |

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

Not needed for the internal test, needed for every other track. This form is about the Android app only. The Android app sends no notification address, so none is listed (`mobile/src/lib/notifications/push.ts`). Add it to "Device or other IDs" when Android push is built.

**The website's Contact page** opens inside the app from the end of Home. Google counts what a web view opened from the app collects, when the developer controls its page. Ours opens in the phone's browser over the app, not in a web view; we count it the same, to be safe.

| Question | Answer | Why |
|---|---|---|
| Does the app collect or share the listed kinds of data? | Yes | The table below |
| Is all of it encrypted on the way? | Yes | A store build stops if our server's address is not https (`mobile/app.config.ts`); files, sign-in, Expo and our website use https too |
| Can people create an account in the app? | No. The stable's system administrator invites each person, and the app does not send anyone to a sign-up page | [spec.md](./spec.md), R14. **Not sure** how the form words an account made outside the app: read its choices |
| Can people ask for their data to be deleted? | Yes | In the app: Delete account ([spec.md](./spec.md), R21). Google asks every app this question. The way to delete in the app and the web link below are a must only where people make an account in the app; ours has both |
| Link to ask for account deletion | `https://al-leithracing.com/en/delete-account` (Arabic: `/ar/delete-account`) | Both opened on 2026-12-24 |
| What stays after a deletion (Google wants people told) | A note that an account was deleted, with no name or email; reports the member sent, or about their account; backups, and a hidden copy of the deleted files, for 14 days; logs for 90 days | [decision 0097](./decisions/0097-how-an-account-is-deleted.md), `infra/lib/config/environments.ts`, `infra/lib/stacks/media-stack.ts` |

**Shared with other companies: No for every line.** Amazon Web Services and Expo handle the data for us, which Google counts as collecting, not sharing. So do Resend, which emails a Contact page message to us, and Google's robot check on that page: Google says [it processes that data for the site owner](https://docs.cloud.google.com/recaptcha/docs/faq) (see [What does not match yet](#what-does-not-match-yet)). OpenAI gets only the words of the public pages.

**Optional or required:** Google calls data optional when a person "can use the app without providing it". The public pages and the game need no account, so what only a member gives, and what a visitor types on the Contact page, is optional. What Expo gets from every phone is required.

| Google's name | What it is here | Required or optional | Used for | Sure? |
|---|---|---|---|---|
| Name · Email address | A member's details, typed by the system administrator; a visitor's, typed on the Contact page | Optional | App functionality, account management | Yes |
| Phone number | The mobile number a visitor types on the Contact page | Optional | App functionality | Yes |
| User IDs | The account's number | Optional | App functionality, account management | Yes |
| Photos · Videos | What a member picks: profile photo, horse photo, update; the system administrator's pictures of wins and trainers | Optional | App functionality | Yes |
| Other user-generated content | Descriptions, comments, replies, reports, horses, races, wins; the subject and message sent from the Contact page | Optional | App functionality | Yes |
| Other actions | Likes | Optional | App functionality | Yes |
| App interactions | Who has watched an update, when a member last opened Updates, how many files a member sent that day; how a visitor uses Google's robot check on the Contact page | Optional | App functionality, security | Yes |
| Crash logs | The text of an error that stopped the app opening, and which quick fixes failed to start (Expo) | Required | Analytics | Yes, [Expo's page for quick fixes](https://docs.expo.dev/eas-update/store-privacy-declarations/) says so. Google counts finding and fixing crashes as analytics |
| Device or other IDs | Expo's random install number; the internet address in our logs; a cookie the robot check may set on the Contact page | Required | App functionality, analytics, security | **Not sure** for the internet address: Google says to declare it by its use, and names no kind for a security log |

None of it is handled only for a moment ("ephemerally"): all of it is stored. The files behind each line are the ones in the Apple table above.

### Sign-in details

Choose that part of the app is restricted, then add the instructions in English. Up to five sets are allowed. Type the emails and passwords **only in Play Console**.

Set 1, `Review Owner`, "Any other instructions":

```text
Tap the last icon of the bottom menu (Sign in) and enter the email and password. Role: Owner, shown in the app as "Al Leith Racing Member". It sees the updates, races and horses of the Review Trainer account; the members' private posts are kept apart. If the Community rules show, scroll down and tap "I agree". If the app asks about fingerprint or face unlock, tap "Not now". No one-time code is asked for. Home, Team, Game, Wins and Search are public and need no account.
```

Set 2, `Review Trainer`:

```text
Sign in the same way. Role: Trainer. It sees only its own updates, races and horses. The + in the bottom menu posts an update with photos or videos. No one-time code is asked for.
```

Set 3 is optional: a separate account for Google's automatic test before launch ([store-review-access.md](./store-review-access.md)).

## Pictures

### Which screens

In this order, in English and again in Arabic. The caption is one short line above the screen, on at most a fifth of the picture. All captions in Arabic are to be read by a native reader.

| # | Screen | Mode | Caption, English | Caption, Arabic | Note |
|---|---|---|---|---|---|
| 1 | Home: the latest result | Light | The latest result | آخر نتيجة | Public |
| 2 | Wins: results at a glance and the season list | Light | Wins by season | الانتصارات حسب الموسم | Public |
| 3 | A race report: UAE Breeders' Cup for Arabian Purebreds, 12 December 2026 | Light | The facts of each race | تفاصيل كل سباق | Public. Pick a win **without** a starting price, so no picture shows one |
| 4 | Team: the trainers by country | Dark | Trainers by country | المدربون حسب البلد | Public |
| 5 | A trainer's sheet with the horses | Light | The horses each one trains | الخيول التي يدربها كل منهم | Public |
| 6 | Updates | Light | For members: updates from the trainers | للأعضاء: تحديثات المدربين | Members' area |
| 7 | A race on its own page | Light | For members: upcoming races | للأعضاء: السباقات القادمة | Members' area |
| 8 | A horse's page | Dark | For members: a page for each horse | للأعضاء: صفحة لكل حصان | Members' area |
| 9 | The horse game during a race | - | A short 3D horse game | لعبة خيل قصيرة ثلاثية الأبعاد | Public. **Apple only.** The picture is sideways, so width and height change places |

- Pictures 6 to 8 use the review accounts with made-up names: Apple asks for "fictional account information instead of data from a real person" (2.3.9).
- Never the first screen, the sign-in screen or the launch picture (Apple 2.3.3). No Android phone in Apple's pictures (2.3.10).
- No words such as "best", "new" or "number one", no "download now", and no phone frame around Google's pictures.
- A full battery and full signal at the top of the screen, and no other app's notifications (Google).
- Take picture 6 signed in as the review owner. "Seen by" shows only to the trainer who posted.

**Words for people who cannot see the picture (Google, up to 140 characters each):**

| # | English | Arabic |
|---|---|---|
| 1 | Home screen with the stable's latest race result | الشاشة الرئيسية وفيها آخر نتيجة سباق للإسطبل |
| 2 | Wins screen with the results at a glance and the wins by season | شاشة الانتصارات وفيها ملخص النتائج والانتصارات حسب الموسم |
| 3 | Race report with the racecourse, date and trainer of one win | تقرير سباق فيه مضمار السباق والتاريخ والمدرب لأحد الانتصارات |
| 4 | Team screen with the trainers listed by country | شاشة الفريق وفيها المدربون حسب البلد |
| 5 | A trainer's sheet with the horses in training | صفحة مدرب وفيها الخيول التي يدربها |
| 6 | Members' updates screen with a trainer's post | شاشة التحديثات للأعضاء وفيها تحديث من مدرب |
| 7 | Members' race page with the horse, racecourse and date | صفحة سباق للأعضاء فيها الحصان ومضمار السباق والتاريخ |
| 8 | Members' horse page with its details and record of wins | صفحة حصان للأعضاء فيها تفاصيله وسجل انتصاراته |

The icon and the feature graphic need such a line too: write it when they are made.

### How many

| Store | The least the store accepts today | Our plan | Phone to take them on |
|---|---|---|---|
| Apple | 1, for the medium iPhone size | 9 screens × 2 sizes × 2 languages = 36 | iPhone 17 Pro (1206 × 2622) and iPhone 17 Pro Max (1320 × 2868) |
| Google | 2 phone screenshots, 1 icon, 1 feature graphic | 8 screens × 2 languages = 16, 1 icon, 1 feature graphic | Pixel 8 (1080 × 2400), placed under the caption in a picture of 1080 × 1920 |

### Sizes

| Store | Picture | Size in pixels | How many |
|---|---|---|---|
| Apple | iPhone with Dynamic Island, medium (iPhone 18 Pro, 17 Pro, 17) | 1206 × 2622 or 1179 × 2556 | 1 to 10 for each language. **Required:** Apple names this size on its list |
| Apple | iPhone with Dynamic Island, large (iPhone 18 Pro Max, 17 Pro Max) | 1320 × 2868, 1290 × 2796 or 1260 × 2736 | 1 to 10 for each language. Give them: lower on the page Apple calls the older large size (1284 × 2778 or 1242 × 2688) required when these are missing |
| Apple | iPhone Duo | Outer 1398 × 2034, inner 2007 × 2853 | Not needed now. Required from April 2027 for apps built with the iOS 27.1 tools or later, and [Expo builds ours with those](https://docs.expo.dev/build-reference/infrastructure/) |
| Google | Phone screenshots | Each side 320 to 3840, the long side at most 2.3 times the short one. Ours: 1080 × 1920 | 2 to 8. For Google's recommendations it wants four or more, in the shape 9:16, at least 1080 × 1920 |
| Google | App icon | 512 × 512, 32-bit PNG, up to 1 MB | 1, made from `mobile/assets/images/icon.png` |
| Google | Feature graphic | 1024 × 500, JPEG or 24-bit PNG without transparency | 1. **Not made yet.** The important part in the middle, no phone in it, no plain white, black or dark grey, and not simply the app icon again |

Apple takes JPEG or PNG without transparency. Google takes JPEG or 24-bit PNG without transparency, up to 8 MB each. No iPad or tablet pictures ([decision 0082](./decisions/0082-phones-only.md)).

## What does not match yet

Found from 2026-12-24 to 2026-12-26 while writing this page. The answers above follow **the code**. Each line is done in the place named, before the first submission. A sentence in quotes is a proposal for the lawyer (owner item 2); its Arabic follows, and a native reader checks it.

| What | Where | To do |
|---|---|---|
| Visitors and logs, what goes to Expo and OpenAI, photos and videos, notifications, how long files and removed words are kept, a trainer's wins, the files a member sends in a day, the country, the company | Privacy policy | The wording is in the draft branch `draft/privacy-policy-match` (`client/messages/en.json` and `ar.json`), not merged yet. The lawyer reads that one, so no second version is kept here. Its 30 days for a member's file are true once the clean-up deletes ([decision 0122](./decisions/0122-nightly-clean-up.md)) |
| What goes to Expo: the policy and the draft still say speed and crash figures are sent. The first store build will not send them ([decision 0055](./decisions/0055-eas-observe.md)) | Privacy policy | "When the app opens, it asks Expo, the service that delivers our app updates, whether there is a newer version, sending a random code for this install, whether your phone is an iPhone or Android, which versions of the app and its updates it has or could not open and, after a failed opening, the text of that error; like any connection, this shows Expo your internet address. Expo gets no speed figures, screen names or other crash reports from the app, and what it gets is not linked to your name or used for tracking." |
| Who has watched: only "plays a video" is named, in the draft too | Privacy policy | "when an owner or a system admin plays a video in an update, or keeps its photo on the screen for a second: who it was and when" |
| Race days are named as a public page of the app; the draft puts them in the members' area | Privacy policy and Terms | Take them out: no screen of the app shows them today. A member only gets a notification when one is added |
| "The private app" | The website's app page (`membersApp` in `client/messages/en.json`) | Say it is a public listing with a private members' area |
| Google's robot check on the website's forms: the policies say Google handles its data under Google's own rules, but [Google says](https://docs.cloud.google.com/recaptcha/docs/faq) (read 2026-12-26) that since 2 April 2026 it processes it for the site owner | Privacy policy and Cookies policy | The lawyer checks that this holds for our reCAPTCHA key, then the words change. "Not shared" in [Data safety](#data-safety) rests on it |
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

All read on 2026-12-24 and again on 2026-12-25; Expo's two privacy pages once more on 2026-12-26. Apple's App Privacy page and Google's Data safety page were read once more on 2026-12-26, and Google's [reCAPTCHA FAQ](https://docs.cloud.google.com/recaptcha/docs/faq) for the first time.

- **Apple:** [app information](https://developer.apple.com/help/app-store-connect/reference/app-information) (name, subtitle) · [version information](https://developer.apple.com/help/app-store-connect/reference/platform-version-information) (promotional text, description, keywords, support address, copyright, review notes) · [search](https://developer.apple.com/app-store/search/) (keywords) · [categories](https://developer.apple.com/app-store/categories/) · [languages](https://developer.apple.com/help/app-store-connect/reference/app-store-localizations) · [screenshots](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications) · [age ratings](https://developer.apple.com/help/app-store-connect/reference/age-ratings-values-and-definitions) · [App Privacy](https://developer.apple.com/app-store/app-privacy-details/) · [encryption papers](https://developer.apple.com/help/app-store-connect/reference/export-compliance-documentation-for-encryption) · [privacy file of libraries](https://developer.apple.com/support/third-party-SDK-requirements/) · [what a complete review needs](https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review/) · [review times](https://developer.apple.com/distribute/app-review/) · [new age questions](https://developer.apple.com/news/?id=yxkh08us) · [laws on age checks](https://developer.apple.com/support/age-assurance/) (updated by Apple on 2026-12-23) · [account deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/) · [review guidelines](https://developer.apple.com/app-store/review/guidelines/) (last updated by Apple on 2026-10-16)
- **Google:** [store texts](https://support.google.com/googleplay/android-developer/answer/9859152) · [pictures](https://support.google.com/googleplay/android-developer/answer/9866151) · [rules for texts](https://support.google.com/googleplay/android-developer/answer/9898842) · [categories and tags](https://support.google.com/googleplay/android-developer/answer/9859673) · [App content](https://support.google.com/googleplay/android-developer/answer/9859455) · [sign-in details](https://support.google.com/googleplay/android-developer/answer/15748846) · [release notes](https://support.google.com/googleplay/android-developer/answer/9859348) · [developer account details](https://support.google.com/googleplay/android-developer/answer/13628312) · [trader status](https://support.google.com/googleplay/android-developer/answer/17594752) · [tests for new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465) · [photo permissions](https://support.google.com/googleplay/android-developer/answer/16935362) · [user data](https://support.google.com/googleplay/android-developer/answer/10144311) · [content rating](https://support.google.com/googleplay/android-developer/answer/9859655) and its [help topics](https://support.google.com/googleplay/android-developer/topic/6181287) · [target audience](https://support.google.com/googleplay/android-developer/answer/9867159) · [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469) · [account deletion](https://support.google.com/googleplay/android-developer/answer/13327111) · [content made by users](https://support.google.com/googleplay/android-developer/answer/9876937) · [financial features](https://support.google.com/googleplay/android-developer/answer/13849271) · [health](https://support.google.com/googleplay/android-developer/answer/14738291) · [AI-made pictures](https://support.google.com/googleplay/android-developer/answer/17262077) · [gambling](https://support.google.com/googleplay/android-developer/answer/9877032)
- **Expo:** [what Observe sends](https://docs.expo.dev/eas/observe/reference/store-privacy-declarations/) · [what updates send](https://docs.expo.dev/eas-update/store-privacy-declarations/) · [the build machines](https://docs.expo.dev/build-reference/infrastructure/)

## How to change it

Change this page in the same pull request that changes what the app does or collects, and count the limited fields again. Then change the same words in both stores, the website's privacy policy and [privacy-facts.md](./privacy-facts.md), so all of them say the same.
