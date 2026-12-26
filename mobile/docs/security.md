# Security

**In plain words:** security comes first. If it ever clashes with speed, looks or convenience, security wins. The core idea is simple: **we never trust the phone.** Anyone can open the app file and read it, or send requests to our server by hand. So the **server** decides who may see or change what. The app only asks politely and shows the answer.

**Who should read it:** developers before touching sign-in, data, keys or packages. Managers can read [How we protect the app](./how-we-protect.md) (what someone could try and what stops it), the "In one page" table and "Before any release".

We follow the public standard **OWASP MASVS 2.1** (see [standards.md](./standards.md)). That is a checklist we use, not a certificate. Word help: [glossary](./glossary.md).

## In one page: what we protect and how

| Risk | What we do | State |
|---|---|---|
| A secret is read from the app file | No secrets in the app. Only public values. | Rule in place |
| Someone steals a sign-in pass from the phone | Keep it only in the phone's locked box (secure storage) | Built (`src/lib/auth/secure-storage.ts`) |
| Someone reads or changes other people's data | Our API (NestJS) checks the sign-in pass on every request, reads the person's role from our database and decides what they may do. The apps never reach the database. The database itself also refuses some wrong changes, such as a trainer's race entry for someone else's horse ([backend security](../../backend/docs/security.md)). | Built: on this computer and in Preview on AWS; production not set up yet |
| Bad input breaks or attacks the system | Check every input in the app and again on the server | Built (app forms and server schemas) |
| Data is read while travelling over the internet | Secure connections (HTTPS) only | Built in the app: a store build refuses a plain http address (`src/lib/config.ts`). Server reached over HTTPS (API Gateway, Preview); production not set up yet |
| A library we use has a known flaw | Locked versions, weekly update proposals, audits | Built |
| Development mistakes touch real data | Separate development and live data, different keys | Partly: development and Preview are separate; production is being set up (network and sign-in since 2026-12-26) |
| Personal data is collected carelessly | Collect only what a feature needs, say so first | Personal data is collected: see [privacy-facts.md](./privacy-facts.md). The place where a photo or video was taken is taken out on the phone, before it is sent (`src/lib/place/`, [decision 0123](./decisions/0123-photos-leave-without-their-place.md)) |

## Rules

- **The Stockholm development project holds fake data only**, never real member data. Real data waits for the separate production project ([decision 0115](./decisions/0115-production-in-stockholm.md)).

### Secrets and keys
- Nothing secret goes in the app. Every value whose name starts with `EXPO_PUBLIC_` is copied into the app file and can be read by anyone. Only public values may use that prefix: our API's address and the Cognito pool and app client IDs.
- Never put a server key, admin key, database password or API secret in the app. Those stay on a server.
- Local settings files (`.env*.local`) are never saved to the repository. A saved `.env.example` lists names only, never values.
- Development and live use different keys and different databases. See [environments.md](./environments.md).

### Signing in and storage on the phone
- The sign-in pass (token) and anything private go in `expo-secure-store` (the phone's locked box), never in ordinary storage or files.
- **A new pass never leaves a gap (2026-12-24, issue #555).** The pass is renewed about every 15 minutes and is kept in small pieces. The new pieces are written next to the old ones, then one small note is switched to point at the new ones, and only then are the old ones deleted. If the app is closed at any moment, the phone holds the whole old pass or the whole new one. Reads and writes wait for each other. A pass saved by an earlier version is read as it is, so nobody signs in again because of this change (`src/lib/auth/secure-storage.ts`).
- **The sign-in belongs to one phone (2026-12-24).** The pass, the Face ID or fingerprint switch and the note of who was asked are saved with the iPhone's "this device only" setting, so a backup never carries them to another phone: there the person signs in and is asked about Face ID again. People already signed in stay signed in; the pass takes the new setting when it is next renewed. Android's own key never leaves the phone.
- **What signing out does:** the app stops push messages to this phone, removes the pass from it, and asks Cognito to cancel this phone's sign-in. Without internet the pass is removed from the phone all the same. The copies of photos the app kept, and the photos and videos picked for an update, are deleted too, and the app's notifications leave the lock screen (2026-12-24, `src/lib/forget-member.ts`); the phone's own photo library is never touched. If the sign-in ended while the app was closed, this happens at the next opening. A lost or stolen phone is a case for "Remove access" by the system admin: our server refuses a removed account at once. Signing out is for this phone only; a new password signs the other phones out.
- Passwords are never stored, logged or put in a web address.
- **Changing a password while signed in** goes from the app straight to Amazon Cognito, never through our API, so our server never sees a password ([decision 0090](./decisions/0090-change-password-in-the-app.md), `src/lib/auth/cognito-password.ts`). The current password is checked by Cognito, which limits repeated tries; the app answers only with a short word such as `changed` or `wrong-current`, and neither password is kept, logged or returned. A pass that cannot be renewed is checked first, so it is never taken for a wrong password. The screen empties the three boxes once the change went through, holds Back and locks the boxes while Cognito answers, and shows a wrong current password under its box.
- **A new password signs the person's other phones out (2026-12-24, issue #555),** after Change password and after Forgot password. Cognito cancels every pass of the person, and this phone signs in again by itself with the new password. Another phone in use is signed out within 15 minutes, a closed one when it is opened again and loads something. When Cognito cannot be reached for this step, the person is told that other phones may still be signed in (`src/lib/auth/only-this-phone.ts`).
- **Deleting the account** (server built 2026-12-20, [decision 0097](./decisions/0097-how-an-account-is-deleted.md)): `DELETE /me` on our API deletes only the signed-in member's own account. The app makes the member type the password again through Cognito, so our server never sees it, and our server refuses (403 `recent_sign_in_required`) unless the pass says the password was typed in the last 5 minutes. The only system admin is refused (409 `last_system_admin`). The data goes in one database step, then the Cognito account and the files. In the app (2026-12-20) the password is checked by a second Cognito connection that keeps its pass only in memory (`src/lib/auth/cognito.ts`, `delete-account.ts`), so the pass on the phone is never replaced, a wrong password changes nothing, and the password is never sent to our API, logged or kept. The system admin deletes a member the same way since 2026-12-24 (`DELETE /members/:id/account`, decision 0117): their own password first, never their own account or another admin's, 3 tries a minute. The extra sign-in the check opens is cancelled right after.
- **Deleting the app also ends the sign-in (2026-12-24, issue #551).** An Android phone empties its locked box with the app; an iPhone does not. So on an iPhone the first start after an install compares two times: when the password was last typed (Cognito writes it in the pass, and renewing the pass never changes it) and when this copy of the app was installed. Password typed **before** the install: the app was deleted and installed again, so the old pass is thrown away and cancelled at Cognito, Face ID goes off, and the password is asked. Password typed **after** it: this is a normal update, so the person stays signed in and Face ID stays on. The answer is written in ordinary storage, which goes with the app, so it is looked at once per install (`src/lib/auth/new-install.ts`).
  - If ordinary storage cannot be read, the two times are compared again, so a failed read signs nobody out. If one of the times is not known, the password is asked. Offline, nothing is decided and nobody gets in; the next try decides.

### Data and the server
- Only our API reaches the database. Every address is closed unless it declares who may use it, and every query is limited to the rows the caller may see ([backend security](../../backend/docs/security.md)). There is no row-level security in the database ([decision 0035](./decisions/0035-aws-only.md)).
- Check every input in the app (to help the person) **and** on the server (to protect the data), using a schema checker.
- Do not trust the server's answers blindly either: an unexpected shape is an error, not a crash.
- Secure connections (HTTPS) only.

### Links and deep links
- Open outside links with `expo-web-browser`.
- Treat anything inside a link that opens the app as untrusted input: check it, and never let it skip sign-in.

### Our API
- The standard for the API is the **OWASP API Security Top 10**. Where we stand on each item: [backend security](../../backend/docs/security.md).
- The API checks the sign-in pass on every request and decides, per person and per item, what is allowed. A missing or wrong pass is always refused.
- Check every input with a schema, set limits on how often one person may call (rate limits), and send back safe errors without technical details.
- Every secret (the database password, signing keys) lives only in AWS secret storage (SSM Parameter Store or Secrets Manager), never in files in the repository and never in an app. **No AWS access key ever ships in an app.**
- Give the API and every AWS part the smallest permissions they need (least privilege, IAM roles, no shared users).
- The database is in a private network: only our API can reach it. Photos and videos sit in a private S3 bucket and are reached only through short-lived signed links.
- **Planned, not built:** a web firewall (AWS WAF, request limits and known attacks) on production. It needs CloudFront in front of the API first and must be done before real traffic ([infra README](../../infra/README.md), "Not built yet"). Cognito open sign-up is off: the system admin invites every account.
- GitHub Actions reaches AWS with OIDC (short-lived access), never with stored keys.
- Log what happened, never passwords, tokens or personal data.
- The API's own packages are audited and updated on the same schedule as the app's ([maintenance.md](./maintenance.md)).

### Face ID and fingerprint
- Biometrics only unlock the sign-in pass stored on that phone. They never replace the server's check.
- The password always works as a fallback, and is asked again for sensitive actions.
- When someone adds a new fingerprint or face to the phone, the saved unlock stops working: the phone throws the protected value away, and the app signs out at once (the pass before the switch, so closing the app midway never leaves it open) and asks for the password (built 2026-12-05, tested in `src/lib/auth/biometric-unlock.test.ts`).
- It is a lock screen in front of the app when it opens, and again when the app returns after 60 seconds or more in the background (2026-12-20, MASVS-AUTH-3). The pass itself stays in secure storage that only this app can read. Signing out turns the unlock off.
- **The app switcher on iPhone (2026-12-24, issue #554).** When a signed-in person leaves the app, a plain cover with the crest goes over everything, so the picture the iPhone keeps for its app switcher shows the brand and not their things. It does not need Face ID to be on. Visitors have no cover: their pages are public.
  - The pages stay as they are underneath, so a video upload goes on and a half-filled form is kept.
  - It also shows behind Control Centre and Notification Centre, because the iPhone tells the app the same thing as when a person leaves. It lifts on return. It does not show behind the prompts the app opens itself (Face ID, the photo picker, the share sheet, the question about notifications).
  - Code: `hidesFromSwitcher` in `src/features/launch/app-lock.ts`, `relock.ts`, `switcher-cover.tsx`. New code that opens one of the phone's own prompts goes through `duringSystemPrompt` (`src/lib/system-prompt.ts`), or the cover shows behind it.
- **The recent-apps screen on Android (2026-12-24, issue #554, [decision 0126](./decisions/0126-android-recent-apps-hide-members-pages.md)).** While someone is signed in, Android shows an empty page there instead of their things, also for the full-screen video. Their own screenshots still work. On Android 12 and older this works when they leave with the Home button, not after every swipe. Visitors see no change. Code: `src/features/launch/recents-cover.ts` and our module `modules/recents-cover/`.
- Honestly, it is a lock for the screen, not a key: a phone that is rooted or jailbroken and infected could still read the pass, because the pass is not behind Face ID (MASVS-AUTH-2, level 2). For a racing community app this is a fair choice. Putting the pass behind Face ID would ask the person at every refresh in the background; it can be added later if the data becomes more sensitive.
- Signing in with the password opens the app without asking for Face ID straight after; the password already proved who it is. Opening offline keeps the lock, so a pass that refreshes later never skips it. When the phone cannot read whether the unlock is on, the app locks (2026-12-24, `src/lib/auth/biometric-switch.test.ts`).
- Signing out empties what the app keeps in memory about members (likes, comments, views, added horses and races), so the next person on the same phone starts clean (`src/lib/session.test.ts`).
- See [decisions/0013-sign-in-and-biometrics.md](./decisions/0013-sign-in-and-biometrics.md).

### Code we depend on
- Add a tool only if needed, prefer Expo's own, and check it is maintained. Explain pros and cons first ([conventions.md](./conventions.md) rule 10).
- Update on schedule: [maintenance.md](./maintenance.md). A new version waits 3 days before npm installs it, and a pull request that brings in a library with a known high or critical hole cannot be merged.
- **Known issues, checked 2026-12-05.** Before this check `npm audit` for the app listed 31 findings, including **1 critical** (`cross-spawn`) and **1 high** (`ws`), all in build and test tools. `npm audit fix` and Expo's own update (`npx expo install --fix`, Expo 58.0 → 58.1) cleared those and every other one they could. **22 moderate remain, none high.** All are the `glob` and `minimatch` helpers inside Jest (tests) and Expo's build fingerprint tool, which never ship inside the app file. Clearing them needs Jest's next major version, which Expo does not support yet, and the automatic fix (`npm audit fix --force`) would downgrade Expo, so we do **not** run it. Recheck at each Expo upgrade. **Update 2026-12-24:** these helpers now use their repaired versions, through `overrides` in `mobile/package.json`; remove an entry there once Expo or Jest asks for that version itself. The website (`client/`) went from 17 findings to 4 moderate, all inside Lighthouse CI, its speed-test tool, which is already on its newest version.

### Notifications
- **Push is built for iPhone, in the Preview app** (2026-12-22, [decision 0110](./decisions/0110-real-push-in-preview-iphone-first.md)). New-win and new-horse pushes reached a real iPhone on 2026-12-25. Android phones are not registered.
- The app asks before the phone's own permission question: a signed-in member after sign-in, a visitor from the bell. Only after a yes does it send the phone's push address, language and this install's own random key to our API (`POST /devices`), which keeps them in its database (the key only as a hash, [decision 0114](./decisions/0114-phone-install-key.md)). A phone with no account is sent with no pass at all (`src/lib/api/visitor-client.ts`).
- Our server gives the address to Amazon SNS, which passes the push to Apple. At sign-out the app first asks our server to forget the phone; deleting the account removes it too.
- A push is one short, general sentence with no names and never a comment's words, because a lock screen can be seen by anyone (`backend/src/push/push-words.ts`).
- A tapped notification carries only a kind and ids; the app builds the page itself (`src/lib/notifications/push-path.ts`, ids escaped) and `in-app-path.ts` checks it is a plain page of this app (never a website), else the Notifications page opens. Members' pages still need sign-in.

### Privacy
- Collect only what a feature truly needs, and say plainly what and why before collecting it.
- No personal data in logs, analytics or error reports. The speed and crash numbers (EAS Observe) are switched off until a person says yes, and are set up never to carry a route's `key`, which can name a member, and to record no network addresses ([decision 0055](./decisions/0055-eas-observe.md)).
- Before launch, Claude checks the Privacy Policy and the Terms ([go-live.md](./go-live.md), step 2). No lawyer is asked (owner, 2026-12-26). This is not legal advice, so a legal mistake is still the company's.

## Where we stand against OWASP MASVS 2.1

| MASVS area | In plain words | State |
|---|---|---|
| STORAGE | Sensitive data kept safely on the phone | Built: the sign-in pass is kept only in this phone's secure storage (Keychain / Keystore), never carried to another phone by a backup, and a damaged pass counts as signed out (rule R12) |
| CRYPTO | Use proven encryption, never invent our own | Rule: use the phone's and provider's, never write our own |
| AUTH | Sign-in is done correctly, server decides | Built in development: Amazon Cognito does sign-in, our API checks the pass on every request and takes the role from our database, never from the pass (since 2026-12-15, [0050](./decisions/0050-api-sign-in-and-permissions.md)), and the optional Face ID or fingerprint unlock is built (rule R11). Also set up for Preview; production has its sign-in pool since 2026-12-26, with no accounts yet ([0035](./decisions/0035-aws-only.md)) |
| NETWORK | Secure connections only | Built: a store build refuses plain http; the Preview server is reached over HTTPS |
| PLATFORM | Safe use of phone features, links and inputs | Partly (link rules written; while signed in, the app switcher shows only the brand on iPhone and an empty page on Android 13 and newer) |
| CODE | Safe, up-to-date code and tools | Built (locked versions, audits, lint) |
| RESILIENCE | Hard to reverse-engineer or tamper with | Not targeted yet. Needs a decision: usually only for apps that hold money or very sensitive data. |
| PRIVACY | Respect people's data | Partly: personal data is listed in [privacy-facts.md](./privacy-facts.md) and the website policy is written; Claude's check of it is still to do ([go-live.md](./go-live.md), step 2) |

## Before any release

- `npm audit` read, no new high findings.
- Search the built app for keys and secrets: none.
- Our API's permission checks reviewed and tested for every route (trainer, owner, admin, signed out). The database user has only the rights it needs.
- Link handling reviewed.
- Privacy answers for the stores match what is really collected.
- See [releasing.md](./releasing.md).
