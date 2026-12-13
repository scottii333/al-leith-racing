# Releasing (getting the app to phones)

**In plain words:** a "release" is a new version that people can download. We build it in the cloud, check it, and send it to the App Store and Google Play. Small fixes (words, images, screen code) can reach phones faster without a new download.

**State:** being prepared. The app is linked to its Expo project (2026-12-11), and the build types (`eas.json`) and the store answers in `app.json` exist. No build has been sent to a store yet. **Next: the AWS backend first** (sign-in must work before reviewers can test the members' area, [decision 0035](./decisions/0035-aws-only.md)), then the first build goes to TestFlight and Google Play internal testing.

## Accounts

Al Leith Racing and Midline Hub (the company's staff app) are the first apps on the company's accounts, so what is set up here is the pattern for the next ones. All three accounts are run with the company email appdev@midline-investment.com.

| Account | What it holds | Notes |
|---|---|---|
| Expo: organization `midline-application` ([expo.dev/accounts/midline-application](https://expo.dev/accounts/midline-application)) | The project [`@midline-application/al-leith-racing`](https://expo.dev/accounts/midline-application/projects/al-leith-racing), next to `@midline-application/midline-hub` | Became an organization on 2026-12-11 (free plan), then was renamed from `midline-dev` the same day. Its Owner is the user `midline-appdev` (appdev@ sign-in, two-step sign-in on). Anyone else joins as a member with their own login and two-step sign-in, with the lowest role they need. Nobody shares the `midline-appdev` login. |
| Apple Developer Program (organization) | App Store Connect, TestFlight, certificates | Seller: MIDLINE INVESTMENT L.L.C (Business Bay, Dubai), checked 2026-12-11. Free Apps Agreement active until 2027-12-10. The Paid Apps Agreement is not needed (the app is free, with nothing to buy inside). Declared an EU trader (Digital Services Act, 27 countries): the company's name, address, phone, email and D-U-N-S number are public in the EU. The distribution certificate and the push key belong to the whole team and are shared with Midline Hub: reuse them, never revoke them for one app. |
| Google Play Console (organization) | The store listing and testing tracks | Developer name "Midline Investment" (MIDLINE INVESTMENT L.L.C), checked 2026-12-11. Organization accounts skip the 12-tester, 14-day test. Trader status shows the company email and phone on the app's page, so they stay company contacts. Before the first Android release: register the package name under "Android developer verification", and upload the first build by hand (Google's API cannot create the first release). |
| AWS: the company's organization in AWS Settings ([settings.aws.com](https://settings.aws.com/)) | One AWS account per project: "Al Leith Racing Development" (Stockholm, `eu-north-1`, fake data only) and "Midline Hub Development" | Signed in with one AWS Builder ID, appdev@midline-investment.com, with two-step sign-in on. One shared bill and Free plan (about $120 of credits until 2027-05-09). Budget per project: `al-leith-racing-dev-zero-spend` (created 2026-12-12: email to appdev@ on any spend over $0.01). "Activate advanced features" (UAE Region, one login, live accounts) is one decision for both apps, taken before the live release ([decision 0054](./decisions/0054-aws-development-in-stockholm.md)). |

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
| Quick fixes | EAS Update (over the air), `expo-updates` in the app ([decision 0052](./decisions/0052-over-the-air-updates.md)) | Words, images and screen code only. Never for new phone features. |
| Developer version of the app | `expo-dev-client`, `npx expo run:ios` (on this Mac) or `eas build --profile development` | Only when a trigger in [decision 0011](./decisions/0011-expo-go-until-needed.md) happens. Until then, Expo Go. |

## Rules for builds, submissions and quick fixes

Agreed with the owner on 2026-12-12. Midline Hub follows the same rules. They apply to anyone working on the app, including Claude through the terminal or the Expo connector (which has the Developer role in the Expo organization):

1. **Ask the owner before every build, store submission or quick fix.** Builds on the free Expo plan are limited (15 iPhone and 15 Android cloud builds a month, probably shared with Midline Hub). Builds made on this Mac with `npx expo run:ios` are free and not counted.
2. **Nothing goes to the `production` channel (the people using the store app) without the owner's yes.**
3. **Never create, replace or revoke the Apple distribution certificate or the push key.** They belong to the whole Apple team and Midline Hub uses them too.
4. **Before the first release, make the `production` channel a protected channel in Expo.** Then only the owner (Owner role) can publish to it, not a Developer-role login.
5. **Tell Midline Hub before a cloud build.** Both apps share the Expo organization's free monthly builds.

Not used: Xcode Cloud. EAS builds both phones, and GitHub Actions runs the checks (owner, 2026-12-11).

## Try it on your own iPhone

A development build installed straight from this Mac. It does not use Expo's monthly cloud builds. It works for about 7 days, and then it is installed again the same way. Testers on other phones get the app through TestFlight or Google Play internal testing instead, once our server is online.

1. **Once per iPhone:** Developer Mode is on (Settings, Privacy and Security), and the phone is paired with this Mac by cable.
2. **Once per Mac:** Xcode, Settings, Apple Accounts is signed in with appdev@midline-investment.com, team MIDLINE INVESTMENT L.L.C. A personal Apple ID cannot sign the app, because personal teams do not allow push notifications.
3. `app.json` has `ios.appleTeamId` `Z7LML2783H` (the Midline team, not a secret). After changing `app.json`, run `CI=1 npx expo prebuild --platform ios --clean`. The `ios/` folder is made from `app.json`, so an old one keeps old settings such as the template icon.
4. Build once with Xcode's command line. It registers the phone with the team and makes the signing profile: `xcodebuild -workspace ios/AlLeithRacing.xcworkspace -scheme AlLeithRacing -configuration Debug -destination id=<phone ID> -allowProvisioningUpdates -allowProvisioningDeviceRegistration build`. Then install it with `xcrun devicectl device install app --device <phone ID> <the .app in Xcode's DerivedData>` while the phone is unlocked.
5. The first time, the phone asks to trust the developer: Settings, General, VPN and Device Management, MIDLINE INVESTMENT L.L.C, Trust. Midline Hub already did this on the owner's iPhone.
6. The phone cannot reach `localhost`, so it opens the dev server at the Mac's Wi-Fi address (for example `http://192.168.70.188:8082`), on the same Wi-Fi. The practice sign-in uses the same address (`mobile/.env.development.local`).

## Build types (`eas.json`)

`development` (developer version), `preview` (testers), `production` (the stores). Each reads its own settings from the matching EAS environment (development, preview, production), so a build never mixes them. See [environments.md](./environments.md).

- **Build numbers** are kept by EAS (`appVersionSource: remote`) and go up by one with each store build (`autoIncrement`), so two uploads never clash.
- **Update channels:** each build type listens to the channel of the same name (`development`, `preview`, `production`), so a quick fix sent to testers never reaches the stores' users.
- **Linked to Expo (done 2026-12-11):** `npx eas-cli@latest init --account midline-dev` (the organization's name at the time) created the project and added `owner` and the project ID to `app.json`. `npx eas-cli@latest update:configure` added the update server's address (`updates.url`) and the channels. None of these is a secret.
- **Watch out when running those commands again:** they also write settings that the plugins already produce (iPhone languages, router settings), and repeat them on a second run. After each one, check the `app.json` change and keep only `owner`, `extra.eas.projectId` and `updates.url`. Keep `runtimeVersion` on `fingerprint` ([decision 0052](./decisions/0052-over-the-air-updates.md)).

## Store answers already in `app.json`

- **Encryption:** the app only uses the phone's standard encryption (HTTPS and the secure store), so `usesNonExemptEncryption` is `false`. Apple then stops asking the export question on every upload.
- **Photo access message:** says exactly what the app opens (a profile photo, a cover photo or a video to post). Apple rejects a message that does not match what the app does.
- **Android permissions:** camera and microphone are blocked (`cameraPermission` and `microphonePermission` set to `false`), because the app only opens the phone's own photo picker.

## Version numbers (Semantic Versioning)

- The version people see is in `app.json` (`version`), changed on purpose: big change = first number, new feature = second, fix = third.
- The build number is raised by EAS, not by hand.
- A quick fix over the air only reaches builds of the same "runtime version".

## Release checklist

1. Everything in "Definition of done" in [testing.md](./testing.md) passes.
2. "Before any release" in [security.md](./security.md) is done, and [maintenance.md](./maintenance.md) update check is current.
3. The production build uses production settings only. Check it in a preview build first.
4. Store listing, screenshots and privacy answers are ready in English and Arabic, and match what is really collected (see "Privacy answers" below). Apple and Google policies are checked (see [standards.md](./standards.md)).
5. For Android, run Google's `play-policy-insights` check (the `android-skills` plugin) on a fresh `npx expo prebuild`.
6. Reviewers can get in: a working review account for the members' area is in the review notes (Apple) and in "App access" (Google), and a separate test account is in Google's pre-launch report settings.
7. Tag the release in git.

## Privacy answers

The store privacy forms cover every library in the app, not only our own code. Quick fixes (`expo-updates`) send Expo a random install ID, the IDs of the updates and the error that stopped a launch ([Expo's guide](https://docs.expo.dev/eas-update/store-privacy-declarations/)). Speed numbers (`expo-observe`, [decision 0055](./decisions/0055-eas-observe.md)) send Expo the same random install ID with start-up and screen times, errors and crashes; its own Apple privacy file declares them as not linked to the person and not used for tracking. So the answers include at least:

| Store | Data type | Answers |
|---|---|---|
| Google Play, Data safety | Device or other IDs; App info and performance: Crash logs, Diagnostics | Collected, not shared; required. IDs: app functionality and analytics. Crash logs and Diagnostics: app functionality and analytics |
| App Store, App Privacy | Identifiers, Device ID; Diagnostics: Crash Data, Performance Data, Other Diagnostic Data | Not linked to the person, not used for tracking. Device ID: app functionality and analytics. Diagnostics: app functionality |

Add what the rest of the app collects (the members' account details, photos and videos they post, the phone's notification address) when the backend is live.

## Store listing (App Store Optimization)

**In plain words:** the store page is the app's front door, the way search results are for the website. It must be found and must make people want it.

- Name and subtitle say plainly what the app is (horse racing, Al Leith) in English and Arabic. The brand name is never translated.
- Keywords, description and screenshots in both languages, made from the real app, in light and dark. Facts only.
- The privacy answers match what the app really collects.
- Ratings: ask only after a good moment, using the system's own review prompt, never more than the system allows.

## Links between the website and the app

When the app has its own ID, the website's pages (a race, a horse, news) should open the matching screen in the app if it is installed (universal links on iOS, app links on Android), and the website otherwise. The app's link name (`scheme`, now `mobile`) is chosen at the same time. Every link into the app is treated as untrusted ([security.md](./security.md)).

## Before the first release

**Store accounts:** approved and checked on 2026-12-11; see "Accounts" above.

Done 2026-11-06: the app has its own ID (`com.alleithracing.app`), name and scheme, and the Maestro flows use it. Done 2026-12-10: the app icon is the website's icon (the stable's logo on the brand cream `#fdfbf6`), made from `src/assets/brand/leith-logo.png`: `assets/images/icon.png` for iPhone and the stores, and the Android foreground and one-colour pictures (the logo sits inside the circle every Android launcher shape shows). The launch picture was already the brand's ([decision 0024](./decisions/0024-launch-animation.md)). The logo file is 384 pixels, so the 1024-pixel icon is enlarged from it: when a larger or vector logo exists, make the icons again from it for a sharper result. Also decide tablet rotation: see [responsive.md](./responsive.md).
