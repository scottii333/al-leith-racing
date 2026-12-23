# 0057 — The app signs in to Cognito with amazon-cognito-identity-js version 10

**State:** Accepted (owner's choice, 2026-12-14). Installed and proven on both phones on 2026-12-14; the app's sign-in was switched on 2026-12-15 (issue #128). Corrected the same day: it first chose AWS Amplify, before we saw that AWS had released a version 10 rewrite of this library on 2026-12-10.   **Date:** 2026-12-14

**Update 2026-12-23:** `mobile/package.json` now pins version 10.0.3 (a Dependabot update, 2026-12-21), not 10.0.2.

**In plain words:** Cognito is the AWS service that keeps the members' accounts. The app needs a ready-made piece of code (a library) to talk to it: it checks the password without sending it, handles "set a new password" after an invite and "forgot password", and renews the sign-in pass (every 15 minutes since 2026-12-15). We use AWS's own `amazon-cognito-identity-js`, version 10. It is free and open source, and it lives only inside `src/lib/auth`, so no screen knows about it.

## What we decided
- **Library:** `amazon-cognito-identity-js` **10.0.2** (latest on npm, released 2026-12-11; checked 2026-12-14), pinned to that exact version because it is new. It is plain JavaScript with no native code. Repository: `aws/amazon-cognito-identity-js`, Apache 2.0.
- **Secure random numbers:** the library needs `crypto.getRandomValues`. We use `react-native-get-random-values`, the helper its README names (installed with it in pull request #171). It is imported once, before the library.
- **Sign-in method:** SRP, the library's default and the only method the app client allows ([aws-setup.md](../aws-setup.md)). The password itself never leaves the phone.
- **Where the pass is kept:** in `expo-secure-store` (the phone's Keychain or Keystore), through the library's three-method storage adapter (`getItem`, `setItem`, `removeItem`). Never in AsyncStorage, which is not encrypted. A test checks it.
- **Boundaries:** only `src/lib/auth` imports the library (the layer rule in [architecture.md](../architecture.md)). Screens keep calling our own `signIn`, `signOut` and `restoreSignIn`.
- **New screens:** "Set a new password" (after an invite) and "Forgot password". This updates [0035](./0035-aws-only.md), switch step 4.
- **Not used:** the AWS login page, passkeys (not offered on React Native), and the library's server part (our API's pass check is decided separately, [0050](./0050-api-sign-in-and-permissions.md)).

## Proven on our phones before any screen is built
AWS tests version 10 in Node, in a browser and in web sample apps, but has no React Native sample app (its repository, checked 2026-12-14). So working on the web is not proof for us. Right after installing, a small sign-in check runs in the development build on the iPhone simulator and the Android emulator, against our development pool, and must show:
1. Secure random numbers work (no `MissingPolyfill` error) on both phones.
2. SRP sign-in with a test account succeeds against the real pool, and a wrong password gives the same message as an unknown email.
3. The pass is written to and read back from `expo-secure-store`, and survives closing and reopening the app.
4. The pass renews by itself (tested with a forced refresh), and signing out clears it.
5. The "set a new password" step after an invite works.

If any of these fails and cannot be fixed in our code, we switch to Amplify (see "Reconsider when").

### Result (2026-12-14): all passed on both phones
A throwaway check screen (never merged) ran against the development pool with the system admin account, on the iPhone 17 Pro Max simulator and the Android emulator (Pixel 8). The owner typed every password; no password was shared or stored anywhere else.

| Check | iPhone | Android |
|---|---|---|
| 1. Secure random numbers | Passed | Passed |
| 2. SRP sign-in; wrong password and unknown email both say "Incorrect username or password." | Passed | Passed |
| 3. Pass kept in secure storage, still there after closing and reopening the app | Passed | Passed |
| 4. Forced renewal gives a new pass; sign-out empties secure storage | Passed | Passed |
| 5. "Set a new password" after the invite (Cognito then shows the account as confirmed) | Passed | Not repeated: it happens once per account, and the code is the same |
| Extra: "Forgot password" (code by email, then a new password) | Passed | Not repeated: same code; Android then signed in with that new password |

What the real screens must handle, learned from the check:
- **Sign-in and "set a new password" must happen in one run of the app.** The waiting step is kept in memory only, so a reload loses it, and Cognito waits only about 3 minutes. The screen offers to sign in again when that happens.
- **The refresh pass is about 1,850 characters**, longer than one 1,800-character piece of our secure storage (some iPhones refuse values above about 2,048 bytes). So the existing split-into-pieces storage (`src/lib/auth/secure-storage.ts`) is needed, and it is reused.
- **Sign-out takes a few seconds**, because it also cancels the pass at Cognito. The button shows that it is working.
- **After several wrong passwords in a row, Cognito blocks the account for a while** (from 1 second, doubling up to about 15 minutes). The message must say to wait, without saying whether the email exists.
- **Forms move up when the keyboard opens**, so no field or button is hidden ([responsive.md](../responsive.md)).

## Pros (what we gain)
- Made by AWS. Version 10 uses the same function names as Amplify (`signIn`, `confirmSignIn`, `resetPassword`, `fetchAuthSession`), so the code reads like AWS's own examples.
- Only two new packages (this one and the random-numbers helper), against five for Amplify.
- The pass goes straight into secure storage through a tiny adapter.
- SRP, new password, forgot password, pass renewal and sign-out (which also revokes the refresh token) come ready, so we write less security code.
- Free. Cognito itself is free up to 10,000 active people a month on the Essentials plan.

## Cons and risks (what it costs)
- **Very new:** version 10.0.0 came out on 2026-12-10, with three releases in two days. Early bugs are likely. So: the exact version is pinned (no automatic updates), the sign-in is tested on the simulator before any screen work, and each update is read (release notes) before it is taken.
- If version 10 fails us, moving to Amplify is small: the function names match, and only `src/lib/auth` changes.
- The random-numbers helper may have native code, so the development build is rebuilt after install.
- A signed-out phone's pass still works on our API until it expires (15 minutes since 2026-12-15, [aws-setup.md](../aws-setup.md)): it is a signed token. Short pass lifetimes keep this small.

## Other options we turned down, and why
- **AWS Amplify (`aws-amplify` 6.22.2, released 2026-10-13):** mature and also by AWS, but five packages, its default storage is not encrypted, and it is much more than we need. Kept as the fallback.
- **Our own code with the AWS SDK and our own SRP maths:** writing security maths ourselves is easy to get subtly wrong (OWASP MASVS: use proven libraries for crypto).
- **The AWS login page in a browser (hosted UI):** the owner wants the app's own sign-in screen ([aws-setup.md](../aws-setup.md)).

## Update 2026-12-15

In use: Sign in, Set your password and Forgot password all go through this library, then ask our API `GET /me` who the person is (`src/lib/auth/index.ts`). Each sign-out and new sign-in starts a new "round", so an answer from our API still on its way after a sign-out is thrown away and cannot sign the person back in.

## Reconsider when
- Version 10 shows a bug we cannot work around, or stops getting releases: move to Amplify.
- AWS names a different library for React Native apps.

Sources (read 2026-12-14): [amazon-cognito-identity-js on npm](https://npmjs.com/package/amazon-cognito-identity-js) (version 10 README: React Native, Storage, Signing out), [its repository](https://github.com/aws/amazon-cognito-identity-js), [Amplify React Native setup](https://docs.amplify.aws/react-native/start/getting-started/setup).
