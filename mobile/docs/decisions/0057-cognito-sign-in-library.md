# 0057 — The app signs in to Cognito with AWS Amplify (sign-in part only)

**State:** Accepted (owner's choice, 2026-12-14). Not built yet (issue #128).   **Date:** 2026-12-14

**In plain words:** the app needs a ready-made piece of code (a library) that talks to Amazon Cognito: it checks the password without sending it, handles "set a new password" after an invite and "forgot password", and renews the sign-in pass every hour. We use AWS's own library, Amplify, and only its sign-in part. It is free and open source. It lives only inside `src/lib/auth`, so no screen knows about it.

## What we decided
- **Library:** `aws-amplify` (version 6), only its sign-in part (`aws-amplify/auth`), with `@aws-amplify/react-native` and the small helpers it needs (`@react-native-community/netinfo`, `@react-native-async-storage/async-storage`, `react-native-get-random-values`). Installed with `npx expo install`, in its own step, asked first.
- **Sign-in method:** SRP only, the method the app client allows ([aws-setup.md](../aws-setup.md)). The password itself never leaves the phone.
- **Where the pass is kept:** in `expo-secure-store` (the phone's Keychain or Keystore), never in Amplify's default storage, which is not encrypted. Amplify lets us plug in our own storage; a test checks that the pass goes there.
- **Boundaries:** only `src/lib/auth` imports Amplify (the layer rule in [architecture.md](../architecture.md)). Screens keep calling our own `signIn`, `signOut` and `restoreSignIn`.
- **New screens:** "Set a new password" (after an invite) and "Forgot password". This updates [0035](./0035-aws-only.md), switch step 4, which said screens would not change.
- **Not used:** the AWS login page, Amplify's ready-made screens, Amplify Hosting or any paid Amplify service.

## Pros (what we gain)
- Made and kept up to date by AWS, and the library AWS points to today.
- SRP, new password, forgot password and pass renewal come ready and tested, so we write and maintain less security code.
- Hidden behind `src/lib/auth`, so it can be swapped later without touching screens.
- Free (Apache 2.0 licence). Cognito itself is free up to 10,000 active people a month on the Essentials plan.

## Cons and risks (what it costs)
- Five new packages, some with native code: the development build must be rebuilt (`npx expo run:ios`, then Android) after install.
- A bigger app than a tiny library would make. Only the sign-in part is imported, to keep it small.
- Amplify releases often: watch Dependabot, and check a new major version on both phones before merging.
- No guide covers Expo SDK 58 directly, so the first step after installing is a sign-in test on the simulator before any screen work.
- Very long values can be refused by secure storage on some phones; the pass is stored in small pieces (one item per token), and the test covers it.

## Other options we turned down, and why
- **`amazon-cognito-identity-js`:** smaller, but AWS's own npm page tells users to move to Amplify version 6, so it is on its way out.
- **Our own code with the AWS SDK and our own SRP maths:** fewest packages, but writing security maths ourselves is easy to get subtly wrong (OWASP MASVS: use proven libraries for crypto).
- **The AWS login page in a browser (hosted UI):** turned down earlier; the owner wants the app's own sign-in screen ([aws-setup.md](../aws-setup.md)).

## Reconsider when
- Amplify stops supporting React Native or Expo, or AWS names a different library for apps.
- The app needs only a small part of it and a lighter official option appears.

Sources: [Amplify React Native setup](https://docs.amplify.aws/react-native/start/getting-started/setup), [Amplify: move from version 5 to 6](https://docs.amplify.aws/react-native/build-a-backend/troubleshooting/migrate-from-javascript-v5-to-v6/), [amazon-cognito-identity-js on npm](https://npmjs.com/package/amazon-cognito-identity-js). Read 2026-12-14.
