# 0013 — Sign in with email and password, then optional Face ID or fingerprint

**State:** Accepted (approved by the project owner, 2026-11-05)   **Date:** 2026-11-05

**In plain words:** people sign in once with email and password. After that, they can choose to open the app with Face ID or their fingerprint instead of typing the password again. The fingerprint or face only unlocks the sign-in pass stored safely on the phone. The server still decides everything.

## What we decided
- First release: **email and password only.** No Apple, Google or other social sign-in yet.
- **Biometric unlock is optional** and off until the person turns it on. It uses `expo-local-authentication` and `expo-secure-store` (to be installed when built).
- Biometrics unlock the stored session on that phone. They never replace the server's check.
- The password is always available as a fallback, and is asked again for sensitive actions.
- The web and the app may differ in what they offer. The owner will say how.

## Pros
- Fewer passwords typed on small keyboards, and fewer mistakes.
- Safe: the pass stays in secure storage, and only the phone owner can unlock it.
- Fast to build on top of normal sign-in.

## Cons and risks
- Works only on phones with biometrics set up, so the password path must always work.
- When someone adds a new fingerprint or face to the phone, the saved unlock should stop working. **To configure and verify when built.**
- Face ID likely does not work in Expo Go and needs a development build, plus a usage message in the app settings. **To verify in the docs.** See [0011](./0011-expo-go-until-needed.md).
- If we later add Google or another social sign-in, Apple's App Store rules also require Sign in with Apple.

## Other options we turned down
- **Apple and Google sign-in now:** easier for people, but more setup, more rules, and not needed yet.
- **Passkeys:** the modern replacement for passwords. Promising, not needed for the first release.
- **Magic links by email:** simple, but depends on email delivery and is awkward on phones.

## Reconsider when
People ask for social sign-in, or we want to move to passkeys.
