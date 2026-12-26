# Releasing (getting the app to phones)

**In plain words:** a "release" is a new version that people can download. We build it in the cloud, check it, and send it to the App Store and Google Play. Fixes, words and pictures can reach phones faster, without a new download. The short list of every step to the stores, in order: [go-live.md](./go-live.md).

**State (2026-12-24, push as of 2026-12-25):** the preview app is being tested. The app is linked to its Expo project (2026-12-11), and the build types (`eas.json`, `app.config.ts`) and the store answers in `app.json` exist. The preview server is on AWS, and iPhone preview builds are on TestFlight: build 5 crashed on a push address loop and was fixed with an over-the-air update ([#615](https://github.com/scottii333/al-leith-racing/pull/615)), confirmed on 2026-12-22. An Android test build exists since 2026-12-24 and is tried on the emulator only. New-win and new-horse pushes reached a real iPhone in Preview on 2026-12-25 (a tap opening its page is not tried yet), and nothing has been sent to the public stores. Production is not set up.

## Accounts

Al Leith Racing and Midline Hub (the company's staff app) are the first apps on the company's accounts, so what is set up here is the pattern for the next ones. All three accounts are run with the company email appdev@midline-investment.com.

| Account | What it holds | Notes |
|---|---|---|
| Expo: organization `midline-application` ([expo.dev/accounts/midline-application](https://expo.dev/accounts/midline-application)) | The project [`@midline-application/al-leith-racing`](https://expo.dev/accounts/midline-application/projects/al-leith-racing), next to `@midline-application/midline-hub` | Became an organization on 2026-12-11 (free plan), then was renamed from `midline-dev` the same day. Its Owner is the user `midline-appdev` (appdev@ sign-in, two-step sign-in on). Anyone else joins as a member with their own login and two-step sign-in, with the lowest role they need. Nobody shares the `midline-appdev` login. |
| Apple Developer Program (organization) | App Store Connect, TestFlight, certificates | Seller: MIDLINE INVESTMENT L.L.C (Business Bay, Dubai), checked 2026-12-11. Free Apps Agreement active until 2027-12-10. The Paid Apps Agreement is not needed (the app is free, with nothing to buy inside). Declared an EU trader (Digital Services Act, 27 countries): the company's name, address, phone, email and D-U-N-S number are public in the EU. The distribution certificate and the push key belong to the whole team and are shared with Midline Hub: reuse them, never revoke them for one app. |
| Google Play Console (organization) | The store listing and testing tracks | Developer name "Midline Investment" (MIDLINE INVESTMENT L.L.C), checked 2026-12-11. Organization accounts skip the 12-tester, 14-day test. Trader status shows the company email and phone on the app's page, so they stay company contacts. Before the first Android release: check under "Android developer verification" that the package name is registered ([Google says](https://developer.android.com/developer-verification) it registers 99% of Play apps by itself), and upload the first build by hand (Google's API cannot create the first release). |
| AWS: the company's organization in AWS Settings ([settings.aws.com](https://settings.aws.com/)) | One AWS account per project: "Al Leith Racing Development" (Stockholm, `eu-north-1`, fake data only) and "Midline Hub Development" | Signed in with one AWS Builder ID, appdev@midline-investment.com, with two-step sign-in on. One shared bill and Free plan (about $120 of credits until 2027-05-09). Budget per project: `al-leith-racing-dev-zero-spend` (created 2026-12-12: email to appdev@ on any spend over $0.01). Production will be one more project here, on the Paid plan, which covers both apps ([decision 0115](./decisions/0115-production-in-stockholm.md)). |

Three different names on Expo, so they are not mixed up:

1. **Project name** `al-leith-racing`: comes from `slug` in `app.json`. Keep it.
2. **Organization name** `midline-application`: used in `owner`, in every expo.dev address and in `@midline-application/…`. Do not rename it again: Expo allows only a few renames, and every app's `owner` must then change too or its Expo commands stop working (this happened once, 2026-12-11). The project ID, the update address and push are not affected. The person signed in is a different name (`midline-appdev`), so `eas whoami` shows that user, a member of `midline-application`.
3. **Display name**: only a label on the Expo dashboard (Settings, General). Today it is the same as the organization name. Safe to change (for example to "Midline Investment").

## How the app is offered

Decided 2026-12-11: a **public listing** on both stores. Anyone can download the app and use its public screens (Home, Team, Wins). Members sign in with accounts the stable creates. Because the public screens work without an account, the app is not a private business tool for Apple's guideline 3.2. If Apple still rejects it under that rule, the fallback is Apple's unlisted distribution, without changing the app.

## The pieces

| Piece | Tool | When |
|---|---|---|
| Build and sign the app | EAS Build (`eas build`) | Every store release, and when phone features change |
| Send to the stores | EAS Submit (`eas submit`) | After a production build passes the checklist |
| Quick fixes | EAS Update (over the air), `expo-updates` in the app ([decision 0052](./decisions/0052-over-the-air-updates.md)) | Only fixes, words and pictures. New features and games ship in a store build (rule 7). |
| Developer version of the app | `expo-dev-client`, `npx expo run:ios` (on this Mac) or `eas build --profile development` | Daily work: the app runs as our own development build, not Expo Go ([decision 0011](./decisions/0011-expo-go-until-needed.md)) |

**No automatic app builds.** GitHub Actions deploys the server ([deploy-flow.md](./deploy-flow.md)) but never runs `eas build`, `eas submit` or `eas update`: each of those still waits for the owner's yes.

## Rules for builds, submissions and quick fixes

Agreed with the owner on 2026-12-12. Midline Hub follows the same rules. They apply to anyone working on the app, including Claude through the terminal or the Expo connector (which has the Developer role in the Expo organization):

1. **Ask the owner before every build, store submission or quick fix.** Builds on the free Expo plan are limited (15 iPhone and 15 Android cloud builds a month, probably shared with Midline Hub). Builds made on this Mac with `npx expo run:ios` are free and not counted.
2. **Nothing goes to the `production` channel (the people using the store app) without the owner's yes.**
3. **Never create, replace or revoke the Apple distribution certificate or the push key.** They belong to the whole Apple team and Midline Hub uses them too.
4. **Before the first release, make the `production` channel a protected channel in Expo.** Then only the owner (Owner role) can publish to it, not a Developer-role login.
5. **Never go back to a version from before 24 December 2026 without telling people.** The sign-in is kept in a new way since then (issue #555), which the older app cannot read, so everyone would have to sign in again. Going forward keeps everybody signed in.
6. **Tell Midline Hub before a cloud build.** Both apps share the Expo organization's free monthly builds.
7. **The store app gets only fixes, words and pictures over the air.** A new feature or a new game ships in a new store build, even when it is only screen code (the horse game is one file). Apple forbids downloading code that "introduces or changes features or functionality of the app" ([guideline 2.5.2](https://developer.apple.com/app-store/review/guidelines/)). While a build is in review, no update may add or change a feature.

Not used: Xcode Cloud. EAS builds both phones, and GitHub Actions runs the checks (owner, 2026-12-11).

### What the free Expo plan allows (read on [expo.dev/pricing](https://expo.dev/pricing), 2026-12-21)

**In plain words:** a small number of cloud builds each month, and no bill if they run out.

- **15 iPhone builds and 15 Android builds a month**, counted separately. The count starts again on the first day of each month. The count is for the whole Expo organization, so **Midline Hub's builds use the same quota**. The real number left is on [expo.dev/settings/billing](https://expo.dev/settings/billing), under Usage.
- **No extra charge on the Free plan.** When the quota is used up, new builds wait for the next month. Choices then: the Starter plan ($19 a month, with $45 of build credit) or a build on this Mac.
- A build waits in a low-priority queue (90 minutes or more at busy times) and stops after 45 minutes.
- **Not counted:** `eas submit` to TestFlight or Google Play, quick fixes (`eas update`, 1,000 active users a month on Free), and development builds made on this Mac.
- **So a new build only when it is needed:** a library with native code is added, a native setting in `app.json` or `app.config.ts` changes, or the store app gets a new feature (rule 7). Fixes, words and pictures go as a quick fix to the matching channel (decision [0052](./decisions/0052-over-the-air-updates.md)).
- Preview app builds so far: iPhone build 4 (2026-12-21) and build 5 (2026-12-22), one `preview-simulator` build, and Android build 2 (2026-12-24, an APK file, profile `preview-apk`). The Android build is tested on the emulator only, not yet on a real phone.

## Try it on your own iPhone

A development build installed straight from this Mac. It does not use Expo's monthly cloud builds. It works for about 7 days, and then it is installed again the same way. Testers on other phones get the app through TestFlight or Google Play internal testing instead, once our server is online.

1. **Once per iPhone:** Developer Mode is on (Settings, Privacy and Security), and the phone is paired with this Mac by cable.
2. **Once per Mac:** Xcode, Settings, Apple Accounts is signed in with appdev@midline-investment.com, team MIDLINE INVESTMENT L.L.C. A personal Apple ID cannot sign the app, because personal teams do not allow push notifications.
3. `app.json` has `ios.appleTeamId` `Z7LML2783H` (the Midline team, not a secret). After changing `app.json`, run `CI=1 npx expo prebuild --platform ios --clean`. The `ios/` folder is made from `app.json`, so an old one keeps old settings such as the template icon.
4. Build once with Xcode's command line. It registers the phone with the team and makes the signing profile: `xcodebuild -workspace ios/AlLeithRacing.xcworkspace -scheme AlLeithRacing -configuration Debug -destination id=<phone ID> -allowProvisioningUpdates -allowProvisioningDeviceRegistration build`. Then install it with `xcrun devicectl device install app --device <phone ID> <the .app in Xcode's DerivedData>` while the phone is unlocked.
5. The first time, the phone asks to trust the developer: Settings, General, VPN and Device Management, MIDLINE INVESTMENT L.L.C, Trust. Midline Hub already did this on the owner's iPhone.
6. The phone cannot reach `localhost`, so it opens the dev server at the Mac's Wi-Fi address (for example `http://192.168.70.188:8082`), on the same Wi-Fi. The practice sign-in uses the same address (`mobile/.env.development.local`).

## Build types (`eas.json` and `app.config.ts`)

`development` (developer version), `preview` (testers) and `production` (the stores). Each profile sets `APP_VARIANT`, listens to the update channel of the same name and reads its settings from the EAS environment of the same name, so a build never mixes them. What differs per build, and the guard that stops a wrong one: [environments.md](./environments.md) and [decision 0093](./decisions/0093-app-builds-per-environment.md).

- **Preview is its own app** (`com.alleithracing.app.preview`, "Al Leith Preview"), built as a store build so it goes to TestFlight and Google Play internal testing. It is never released to the public.
- **Build command** (needed on this computer, 2026-12-21): `npx eas-cli@latest env:exec <environment> "APP_VARIANT=<environment> npx eas-cli@latest build --profile <environment> --platform ios"`. The build guard also runs on this computer and needs the environment's variables and `APP_VARIANT`; the same applies to `eas submit`. Details and the Apple key used: [aws-setup.md](./aws-setup.md), steps 20 and 21.
- **Preview on the Mac simulator (2026-12-22):** the profile `preview-simulator` is the preview app built as a simulator app (`.app`), so a second person can act on this computer while the iPhone receives the push. It uses the Preview server and the same bundle id, is not a store build, does not use up a build number, and cannot receive real push (the simulator has no Apple push address). Build: from `mobile/`, `npx eas-cli@latest env:exec preview "APP_VARIANT=preview npx eas-cli@latest build --profile preview-simulator --platform ios"`; run: `npx eas-cli@latest build:run --platform ios --latest --profile preview-simulator`. No Apple key is needed.
- **Preview on an Android phone, as one file (2026-12-23):** the profile `preview-apk` is the same preview app built as an APK, a file that installs straight from a link, with no Play Console account and no store. The normal `preview` profile makes an AAB, which only Google Play can open. Build, from `mobile/` on a clean `main`: `npx eas-cli@latest env:exec preview "APP_VARIANT=preview npx eas-cli@latest build --profile preview-apk --platform android"`. It asks three things:
  1. *Generate a new Android Keystore?* **Yes**, the first time only. This key signs every later preview build. Expo keeps it; never delete it or make a new one, or phones refuse the next version and testers must remove the app first.
  2. *Install and run on an emulator?* **No.**
  3. An offer to pay for a faster queue: **no**, the free plan is enough.

  When it ends, open its link on the Android phone, download, and allow the browser to install apps when the phone asks. It listens to the `preview` channel, so later screen changes reach it as a quick fix. The first APK has no push notifications ([decision 0110](./decisions/0110-real-push-in-preview-iphone-first.md): iPhone first).
- **Build numbers** are kept by EAS (`appVersionSource: remote`) and go up by one with each store build and each APK (`autoIncrement`, preview and production), so two uploads never clash.
- **The developer menu is not in the apps we give out (checked 2026-12-24, issue #553).** The package `expo-dev-client` is installed for our own development build. Checked by making the native projects of the preview app and reading them, and by reading the package's code:
  - **iPhone:** the developer launcher and menu are only compiled into a Debug version. **Android:** a release version gets empty stand-ins instead of them. No profile in `eas.json` except `development` asks for a developer or Debug version.
  - **The local network questions** the package adds on iPhone are removed again when a release version is built.
  - **The package's own link start** (`exp+al-leith-racing://`) is only in the development build since 2026-12-24: `app.config.ts` leaves it out of preview and production, which open only through the app's own link start and, on iPhone, the app's ID. `config/app-config.test.ts` guards it. Builds made before that date still have it, and it opens the same screens with the same sign-in and checks.
  - **Not checked:** a finished cloud build was not opened.
- **Update channels:** each build type listens to the channel of the same name (`development`, `preview`, `production`), so a quick fix sent to testers never reaches the stores' users.
- **Submit:** `preview` and `production` both upload to Google Play's **internal testing** track, never straight to the public: the owner moves a release up in the Play Console. On iPhone, `eas submit` signs in to Apple with the App Store Connect API key named in `eas.json` (`ascApiKeyPath`, `ascApiKeyId`, `ascApiKeyIssuerId`). Each is a variable (`ASC_API_KEY_PATH`, `ASC_API_KEY_ID`, `ASC_API_KEY_ISSUER_ID`) set in the owner's terminal, so no path, key or ID is in the repository. The `EXPO_ASC_*` variables are for builds only. Signing in to Apple with a password through the EAS tool failed twice, so it is not used. Since 2026-12-21 the iPhone `preview` profile also names the TestFlight group `Team (Expo)` (`groups`), so each new Preview build is added to that group by the submit itself and does not depend on App Store Connect's automatic setting, which Expo's documentation ties to builds from Xcode. It is checked on the first submit after this change. `production` has no group yet. **Since 2026-12-22 the `preview` profile also names `ascAppId`** (the app's Apple ID number in App Store Connect, App Information: not a secret, it is part of the app's store links; written as the number itself because the tool does not replace a `$VARIABLE` in this one field and refused it), which makes the tool skip its own Apple ID login (`production` names it too since 2026-12-26): on 2026-12-22 that login crashed twice on the owner's Mac with a Node error ("first argument must be of type string… Received undefined") right after the password was read from the Keychain, even with a fresh session.
- **Linked to Expo (done 2026-12-11):** `npx eas-cli@latest init --account midline-dev` (the organization's name at the time) created the project and added `owner` and the project ID to `app.json`. `npx eas-cli@latest update:configure` added the update server's address (`updates.url`) and the channels. None of these is a secret.
- **Watch out when running those commands again:** they also write settings that the plugins already produce (iPhone languages, router settings), and repeat them on a second run. After each one, check the `app.json` change and keep only `owner`, `extra.eas.projectId` and `updates.url`. Keep `runtimeVersion` on `fingerprint` ([decision 0052](./decisions/0052-over-the-air-updates.md)).

### Owner steps for the two store apps

The owner clicks each of these, Claude guides and waits for "done" (nothing is created by Claude):

1. **Apple:** register the App ID `com.alleithracing.app.preview` (Push Notifications was turned on for it on 2026-12-21 for the push test, decision [0110](./decisions/0110-real-push-in-preview-iphone-first.md); if push is part of version 1, which the owner still has to say ([store-listing.md](./store-listing.md#what-still-waits-for-the-owner), item 1), the production App ID needs it too before the first production build, with its own SNS platform application and its address passed to the deploy), and create a second App Store Connect app, "Al Leith Preview", for TestFlight only. Never revoke the shared distribution certificate or push key. Done 2026-12-21 for preview ([aws-setup.md](./aws-setup.md), steps 21 and 22).
2. **Google Play Console:** create a second app with the package `com.alleithracing.app.preview`, and check under "Android developer verification" that both package names are registered. Upload the first build of each app by hand (Google's API cannot create the first release).
3. **Expo:** the environments and their three public variables ([environments.md](./environments.md)).

For the store app these steps have their place in the whole order: [go-live.md](./go-live.md).

## Store answers already in `app.json`

- **Encryption:** `usesNonExemptEncryption` is `false`, so Apple does not ask the export question on every upload. HTTPS and secure storage come from the phone, and our own code encrypts no data. The sign-in library (`amazon-cognito-identity-js`) also does a password proof (SRP) inside the app, for authentication only. That this counts as exempt is our reading of [Apple's table](https://developer.apple.com/help/app-store-connect/reference/export-compliance-documentation-for-encryption), which does not name sign-in. France is decided apart (owner item 13 in [store-listing.md](./store-listing.md#what-still-waits-for-the-owner)).
- **Photo access message (iPhone):** "Used only when you pick photos or videos for your profile, a horse, an update, a win or a trainer." These are all the places that open the picker; add a new one here, because Apple rejects a message that does not match what the app does. The phone's own picker opens without asking, so members normally never see this message.
- **Face ID message:** "Used only to open the app without your password."
- **Both in Arabic too:** under `locales` in `app.json`, shown when the iPhone uses the app in Arabic. They are the only questions of our own in a store build: the words of the notifications question are Apple's, and the local network one is for development only.
- These two messages are part of the native app, so a change to them reaches phones only with the next build, never with an over-the-air update.
- **Android permissions:** a store build asks for 11, none of which needs a form in Google Play (read from the finished release settings on 2026-12-24). Libraries ask for more than we use, so preview and production builds remove the rest through `android.blockedPermissions` in `app.config.ts`:

  | Removed | Why it is not needed |
  |---|---|
  | Camera, microphone (set to `false` in `app.json`) | The app only opens the phone's own photo picker |
  | `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` | The picker hands over only the chosen files, on old phones too |
  | `SYSTEM_ALERT_WINDOW` (draw over other apps) | Only the developer menu uses it, so development keeps it |
  | 16 permissions for a number on the app's icon, one or more per phone maker | The app never shows that number |
  | The install referrer (which advert or link led to the install) | The app never reads it |

  | Kept | Why |
  |---|---|
  | `INTERNET`, `ACCESS_NETWORK_STATE` | Our server, photos and videos; libraries check if there is a connection |
  | `USE_BIOMETRIC`, `USE_FINGERPRINT` | Unlock with a fingerprint or face; the second is for Android 8.1 and older |
  | `VIBRATE` | The horse game |
  | `POST_NOTIFICATIONS`, Google's message permission (`c2dm.permission.RECEIVE`) | Notifications, for when Android push is built |
  | `WAKE_LOCK`, `FOREGROUND_SERVICE` | Playing a video, and the library for Expo's measurements, which can send them in the background (switched off, [decision 0055](./decisions/0055-eas-observe.md)) |
  | `RECEIVE_BOOT_COMPLETED` | The same library, to go on after the phone restarts; also notifications, for when Android push is built |
  | One permission named after the app itself | Android's own code adds it, so other apps cannot send this app internal messages |

  - **Guards:** `scripts/android-permissions.test.js` fails when a new or updated library in `node_modules`, or a module of our own, asks for something not on these lists, and `config/app-config.test.ts` checks what is removed.
  - **Read the full list** before a release, because libraries downloaded during the build, such as Google's and the icon-number one, are not in `node_modules` and the test cannot see them. Use production's values from `KNOWN` in `app.config.ts`: `APP_VARIANT=production EXPO_PUBLIC_API_URL=https://api.al-leithracing.com EXPO_PUBLIC_COGNITO_USER_POOL_ID=… EXPO_PUBLIC_COGNITO_CLIENT_ID=… CI=1 npx expo prebuild --platform android --no-install --clean`, then in `android/` run `./gradlew :app:processReleaseMainManifest` and read `app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml`. Delete `android/` after (it is never committed).
  - **A change to this list needs a new build of both apps,** iPhone too: it changes the mark that decides which builds a quick fix reaches (measured 2026-12-24).
- **Biometric permissions (2026-12-20, [decision 0107](./decisions/0107-biometric-name-from-the-phone.md)):** `expo-local-authentication` is a native module that adds the Android permissions `USE_BIOMETRIC` and `USE_FINGERPRINT`. It reads only which kind of unlock the phone has. The Preview and TestFlight builds must be made after it, since an old build keeps the old words.

## Version numbers (Semantic Versioning)

- The version people see is in `app.json` (`version`), changed on purpose: big change = first number, new feature = second, fix = third.
- The build number is raised by EAS, not by hand.
- A quick fix over the air only reaches builds of the same "runtime version".

## Release checklist

1. Everything in "Definition of done" in [testing.md](./testing.md) passes.
2. "Before any release" in [security.md](./security.md) is done, and [maintenance.md](./maintenance.md) update check is current.
3. The production build uses production settings only. The guard in `app.config.ts` stops a production build with an address, pool or app client that is not production's own, and every production build until those are written in `KNOWN` ([environments.md](./environments.md)); still check the flow in a preview build first.
4. Every part of the "Store approval checklist" below is done, read again against Apple's and Google's own pages (they change their rules).
5. For Android, run Google's `play-policy-insights` check (the `android-skills` plugin) on a fresh `npx expo prebuild`.
6. Reviewers can get in: the review accounts work (part 1 of the checklist below).
7. Tag the release in git.

## Store approval checklist

**In plain words:** what Apple and Google check before they let the app into their stores, and what we must have ready, so nothing is missed. Checked against their own pages on 2026-12-15 (links in each part). Work still to do is in the GitHub issues named in each part. Apple's guidelines were last updated on 2026-10-16: read them again before each first submission.

### 1. Reviewers can get in ([#207](https://github.com/scottii333/al-leith-racing/issues/207))

- **The rules.** Apple: "include demo account info (and turn on your back-end service!) if your app includes a login", and "Credentials that expire or change before your review starts may result in the submission being rejected" ([guidelines 2.1](https://developer.apple.com/app-store/review/guidelines/), [complete review](https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review)). Google: "Your sign-in details must be accessible at all times, reusable, and valid regardless of user location", in English, with no one-time codes and no password that expires ([sign-in details](https://support.google.com/googleplay/android-developer/answer/15748846)).
- **Three review accounts in the live sign-in (Cognito):** an owner and a trainer, because each role sees different screens, and a second owner used only to try Delete account. **Never the system admin**: reviewers must not be able to change live data.
- **We set their passwords first,** so Cognito shows them as "Confirmed". The invitation password expires after 7 days and would get the app rejected.
- **No one-time codes:** multi-factor sign-in is off, and Face ID is optional after signing in.
- **Which system:** the store's reviewers test the production app, so these accounts are in production; testers use the preview app and its own accounts ([store-review-access.md](./store-review-access.md), which also has the texts to paste and how to change a password after a review).
- **Where they go:** Apple, App Store Connect, App Review Information (owner), with the other two accounts in Notes. Google, Play Console, App content, Sign-in details (up to five sets), one for each account, plus a separate account for the pre-launch report.
- **Kept safe:** the passwords live in the company's password manager, never in the repository. When one changes, update it in both stores before the next submission.

### 2. The live server is on ([#209](https://github.com/scottii333/al-leith-racing/issues/209), [#134](https://github.com/scottii333/al-leith-racing/issues/134))

- **Running during the whole review** (Apple 2.1, above).
- **Emails go through Amazon SES** (Amazon's email service). Cognito's own email sends "only a limited number of emails each day", below what live use needs ([Cognito email](https://docs.aws.amazon.com/cognito/latest/developerguide/user-pool-email.html)).
- **SES is out of its "sandbox".** A new SES account sends only to verified addresses, at most 200 a day, until AWS moves it to production ([SES production access](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html)). Emails come from our own domain.
- **Works on IPv6-only networks** (the newer kind of internet address). Apple 2.5.5: "Apps must be fully functional on IPv6-only networks." The app reaches the API by its name, never by a fixed address.
- **No country blocking** on the live firewall (WAF): reviewers sign in from other countries.
- **Push keys for live:** the Apple push key (shared with Midline Hub, never revoked) and the Android one (Firebase Cloud Messaging), kept only in AWS secret storage.
- Budget alarm, logs and alarms, and database backups are on before the first review.

### 3. What the app itself must have

| Rule | What it asks | Our state |
|---|---|---|
| Account deletion ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/), [Google](https://support.google.com/googleplay/android-developer/answer/13327111)) | Apps that let people create an account must let them delete it in the app (Google: also on a web page) | Decided: a member deletes their own account in Settings, right away, and people without the app ask on the website ([decision 0066](./decisions/0066-account-deletion.md)). Our server's `DELETE /me` and the app's Settings screen are built (2026-12-20, [decision 0097](./decisions/0097-how-an-account-is-deleted.md), not tried on a phone yet); the website request page (Google asks for a web link: `/en/delete-account`) is built (2026-12-24), and the system admin carries out a request with Delete account on the member's page ([decision 0117](./decisions/0117-the-admin-deletes-an-account.md), [#205](https://github.com/scottii333/al-leith-racing/issues/205)) |
| Content made by users ([Apple 1.2](https://developer.apple.com/app-store/review/guidelines/#user-generated-content), [Google](https://support.google.com/googleplay/android-developer/answer/9876937)) | Posts and comments need: rules people accept before posting, a filter against objectionable words (Apple), a way to report content and people, a person who removes bad content, a way to remove abusive members, and contact details | **Built:** reporting is in the app. An owner reports an update or someone else's comment, owners and trainers report an account, and every system admin is notified (`POST /reports`, [decision 0075](./decisions/0075-reports.md)). The system admin reads the reports in Account › Admin › Reports and closes each with Remove content, Remove access or No action, each written in the admin record. **Still to do:** the owner reads the Arabic of the rules, and the Android and Arabic checks ([#206](https://github.com/scottii333/al-leith-racing/issues/206)). The community rules are built on the server and in the app: each member agrees on the Community rules screen after their first sign-in, and is asked again when the rules change ([decision 0076](./decisions/0076-community-rules.md), #311); our server refuses adding or editing a comment, a race or a horse until the member agrees (403), while reporting and removing stay open (#316). Decided: the system admin removing an abusive member covers "block"; members do not block each other. Contact us exists. A word filter on our server refuses rude words in comments, updates, wins, horses and races ([decision 0116](./decisions/0116-word-filter.md)), and the app says so in the form |
| Privacy policy (Apple 5.1.1(i), [Google](https://support.google.com/googleplay/android-developer/answer/9859455)) | A public page, reachable worldwide without signing in, linked in the store and inside the app. It says what we collect, who sees it, how long we keep it and how to ask for deletion | Built 2026-12-20: the website's Privacy Policy and Terms cover the app, in English and Arabic ([#519](https://github.com/scottii333/al-leith-racing/pull/519), [#521](https://github.com/scottii333/al-leith-racing/pull/521)), and both are linked in the app: at the end of the public Home for everyone (2026-12-24), and in Settings for members. The web page to ask for account deletion is built (2026-12-24, [#205](https://github.com/scottii333/al-leith-racing/issues/205)). Claude checked both pages and the Arabic on 2026-12-26, and the pages were rewritten from the facts then ([go-live.md](./go-live.md), step 2). The facts behind them: [privacy-facts.md](./privacy-facts.md) |
| Sign in with Apple (Apple 4.8) | Needed only when an app offers Google, Facebook or similar sign-in | Not needed: we use only our own sign-in ("your company's own account setup and sign-in systems") |
| Minimum features (Apple 4.2) | More than a repackaged website | Public screens plus the members' area |
| Private business apps (Apple 3.2) | An app only for one company's own people may be refused for the public App Store | Public listing decided (see "How the app is offered" above); fallback is unlisted distribution |
| Notifications (Apple 4.5.4) | The app works without them; no advertising without a clear yes | Notifications are optional |
| Permission messages | Each message says exactly what the app does | Face ID and photos messages in `app.json` |
| No betting ([Google](https://support.google.com/googleplay/android-developer/answer/9877032)) | No link or button that invites people to bet | Starting prices are shown only as race facts. Never add a betting link |
| Rights to content (Apple 5.2 and 2.3.9) | We may use every photo and video in the app and on the store page | Confirm who took the race photos ([#208](https://github.com/scottii333/al-leith-racing/issues/208)) |

### 4. Build requirements

- **Apple:** built with Xcode 26 or later and the iOS 26 SDK (since 2026-04-28), for iOS 13 or later (since 2026-09-09) ([upcoming requirements](https://developer.apple.com/news/upcoming-requirements/)). Met: Expo builds our version (SDK 58) with Xcode 27.1 ([build machines](https://docs.expo.dev/build-reference/infrastructure/), read 2026-12-24).
- **Google:** new apps and updates target Android 16 (API level 36) since 2026-08-31 ([target level](https://developer.android.com/google/play/requirements/target-sdk)). Our release build targets 36 and runs on Android 7 (level 24) and newer (checked 2026-12-24).
- **Google, memory pages of 16 KB:** from 2027-02-01 an app without them cannot be updated ([page sizes](https://developer.android.com/guide/practices/page-sizes)). Play Console shows the answer for each uploaded build: read it on the first one.
- **Google developer verification:** check in Play Console that `com.alleithracing.app` is registered ([#133](https://github.com/scottii333/al-leith-racing/issues/133)). It applies in four countries since 2026-09-30 and worldwide in 2027 ([verification](https://developer.android.com/developer-verification)).
- **Google's 12-tester, 14-day test:** not needed for an organization account (see "Accounts" above).
- **Encryption:** answered once in `app.json` (see "Store answers already in `app.json`" above).

### 5. Store pages and forms ([#208](https://github.com/scottii333/al-leith-racing/issues/208))

All in English and Arabic, facts only (see "Store listing" below).

- **Apple (App Store Connect):** name, subtitle, description (up to 4,000 characters), keywords (up to 100 bytes), category, copyright, privacy policy address, and a support page with real contact details (legal address, email, phone) ([app information](https://developer.apple.com/help/app-store-connect/reference/app-information)).
- **Apple screenshots** that show the app in use, not the sign-in or launch screen: two iPhone sizes, medium and large. The app is phones only, so no iPad screenshots. The sizes, the screens and how many: [store-listing.md](./store-listing.md#pictures) ([screenshots](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications)).
- **Google Play, phones only (owner step, [decision 0082](./decisions/0082-phones-only.md)):** in the Play Console, device catalog, leave tablets out when the app is released. Apple shows an iPhone-only app on an iPad as a small phone window; that is expected.
- **Apple age rating:** the questions changed in 2026 (ratings 4+, 9+, 13+, 16+, 18+), with two more since 2026-11-16 (shared location, dating). Likes, comments and views count as Social Media, rated 13+ ([age ratings](https://developer.apple.com/help/app-store-connect/reference/age-ratings-values-and-definitions)).
- **Apple App Privacy** answers (see "Privacy answers" below) and **review notes** that say exactly how to reach the members' area and that accounts are invited only. Apple rejects vague notes (guideline 2.3.1).
- **Google (Play Console, App content):** privacy policy, sign-in details, ads (no), content rating questions, target audience (age group), and the Data safety form with its data deletion questions ([prepare for review](https://support.google.com/googleplay/android-developer/answer/9859455)).
- **Google store listing:** icon 512 × 512, feature graphic 1024 × 500, 2 to 8 phone screenshots, short description up to 80 characters, and the full description ([store listing](https://support.google.com/googleplay/android-developer/answer/9866151)).

### 6. Testers before the review

- Every tester needs an account invited by the system admin: there is no sign-up.
- iPhone: the team tests through TestFlight with the **preview** app. Testers outside the team need Apple's beta review first, with a **preview** review account (not the production one). Who uses which system, and the texts to paste in both stores: [store-review-access.md](./store-review-access.md).
- Android: internal testing, up to 100 chosen testers ([tracks](https://support.google.com/googleplay/android-developer/answer/9859348)).

### 7. Release and after

- **Google:** a first release goes to everyone at once ("Rollout percentage options are unavailable for a first release"). Later updates can go out to a share of people first ([tracks](https://support.google.com/googleplay/android-developer/answer/9859348)).
- **Apple:** later updates can be released in phases to people with automatic updates.
- **If a store says no:** read the guideline it names, fix it on a branch, and answer in the review messages in plain words.
- After release: watch crashes in Apple's and Google's developer pages, which show those of people whose phone shares them (Expo's speed and crash numbers are switched off, [decision 0055](./decisions/0055-eas-observe.md)), and keep the review accounts working for the next update.

### Dates to watch

Read on 2026-12-24 at the source. After each date, a store can refuse an update that does not meet it.

| Date | Store | What |
|---|---|---|
| 2027-01-12 | Apple | The two new age questions are answered ([news](https://developer.apple.com/news/?id=yxkh08us)); the answers are in [store-listing.md](./store-listing.md#age-rating) |
| 2027-02-01 | Google | Every developer account has declared if it is a trader ([trader status](https://support.google.com/googleplay/android-developer/answer/17594752)). From 2027-03-01 the contact details of traders show to everyone |
| 2027-02-01 | Google | The app works with 16 KB memory pages ([page sizes](https://developer.android.com/guide/practices/page-sizes)) |
| 2027-02-15 | Google | Limits on memory use, and code shrinking for apps with more than 10 MB of Android code ([deadlines](https://support.google.com/googleplay/android-developer/table/12921780)) |
| April 2027 | Apple | Pictures for the iPhone Duo ([screenshots](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications)) |

## Privacy answers

The store privacy forms cover every library in the app, not only our own code. The answers for both stores, line by line, with the source of each and what is still unsure, are in [store-listing.md](./store-listing.md): [Apple](./store-listing.md#app-privacy) and [Google](./store-listing.md#data-safety).

Only quick fixes (`expo-updates`) send data to Expo. When the app opens it sends a random install ID, iPhone or Android, the versions of the app and its quick fixes, which quick fixes failed to start and, after a failed start, that error's text (up to 1,024 letters); Expo also sees the internet address ([Expo's guide](https://docs.expo.dev/eas-update/store-privacy-declarations/)). None of it is linked to the person or used for tracking.

The speed and crash numbers (`expo-observe`) are in the app but switched off until a person says yes, so they collect and send nothing ([decision 0055](./decisions/0055-eas-observe.md)). Test builds made before the switch-off still send them.

## Store listing (App Store Optimization)

**In plain words:** the store page is the app's front door, the way search results are for the website. It must be found and must make people want it.

- The texts, form answers and screenshot list to paste in both stores: [store-listing.md](./store-listing.md).
- Name and subtitle say plainly what the app is (horse racing, Al Leith) in English and Arabic. The brand name is never translated.
- Keywords, description and screenshots in both languages, made from the real app, in light and dark. Facts only.
- The privacy answers match what the app really collects.
- Ratings: ask only after a good moment, using the system's own review prompt, never more than the system allows.

## Links between the website and the app

The website's pages (a race, a horse, news) should open the matching screen in the app if it is installed (universal links on iOS, app links on Android), and the website otherwise. This is not built yet. The app's link name (`scheme`) is `alleithracing`, and `alleithracing-preview` for preview. Every link into the app is treated as untrusted ([security.md](./security.md)).

## Before the first release

**Store accounts:** approved and checked on 2026-12-11; see "Accounts" above.

Done 2026-11-06: the app has its own ID (`com.alleithracing.app`), name and scheme, and the Maestro flows use it. Done 2026-12-10: the app icon is the website's icon (the stable's logo on the brand cream `#fdfbf6`), made from `src/assets/brand/leith-logo.png`: `assets/images/icon.png` for iPhone and the stores, and the Android foreground and one-colour pictures (the logo sits inside the circle every Android launcher shape shows). The launch picture was already the brand's ([decision 0024](./decisions/0024-launch-animation.md)). The logo file is 384 pixels, so the 1024-pixel icon is enlarged from it: when a larger or vector logo exists, make the icons again from it for a sharper result. Tablets are not supported: phones only ([decision 0082](./decisions/0082-phones-only.md)).
