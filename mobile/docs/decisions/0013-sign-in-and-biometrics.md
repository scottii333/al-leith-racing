# 0013 — Sign in with email and password, then optional Face ID or fingerprint

**State:** Accepted (approved by the project owner, 2026-11-05). Face ID and fingerprint unlock built 2026-12-05   **Date:** 2026-11-05

**Update 2026-12-23:** The unlock question now appears only after a tap: see [0109](./0109-unlock-asks-only-on-tap.md).

**In plain words:** people sign in once with email and password. After that, they can choose to open the app with Face ID or their fingerprint instead of typing the password again. The fingerprint or face only unlocks the sign-in pass stored safely on the phone. The server still decides everything.

## What we decided
- First release: **email and password only.** No Apple, Google or other social sign-in yet.
- **Biometric unlock is optional** and off until the person turns it on. It uses `expo-local-authentication` and `expo-secure-store` (to be installed when built).
- Biometrics unlock the stored session on that phone. They never replace the server's check.
- The password is always available as a fallback, and is asked again for sensitive actions.
- The web and the app may differ in what they offer. The owner will say how.

## How it was built (2026-12-05)
- **One package, already installed:** `expo-secure-store`. It can keep a small value that the phone only gives back after Face ID or a fingerprint (`requireAuthentication`). `expo-local-authentication` was not needed for the unlock itself; since 2026-12-20 it only names the phone's own way ([0107](./0107-biometric-name-from-the-phone.md)).
- **Turning it on** (Settings) saves that value and reads it back once, so the person proves Face ID works before the switch shows on. A phone with no Face ID or fingerprint set up says so and stays off.
- **Opening the app** with it on shows an unlock screen (the latest win's photo, as on Sign in) and asks when the person presses the button (asked at once until 2026-12-21, [decision 0109](./0109-unlock-asks-only-on-tap.md)). "Use another account" (called "Use password instead" until 2026-12-19, as on the flow canvas) signs out on this phone and opens Sign in.
- **A new face or fingerprint** makes the phone throw the value away. The app signs the person out at once (before showing any message), turns the unlock off and asks for the password. The pass is removed before the switch, so closing the app midway can never open it unlocked (found in the security review, 2026-12-05). This answers the risk below.
- **Signing out** turns it off, and so does deleting the app: installed again, the app starts signed out with Face ID off (2026-12-24, [security.md](../security.md)).
- **What it is, honestly:** a lock screen in front of the app. The sign-in pass itself stays where it was, in the phone's secure storage that only this app can read. Putting the pass itself behind Face ID would make the phone ask every time the pass is refreshed in the background.
- **Coming back (added 2026-12-20, security audit):** it also asks when the app returns from the background after 60 seconds or more away, with a cover over the app so the person's place and drafts are kept. 60 seconds lets a quick look at a message pass without a prompt; the number is `RELOCK_AFTER_MS` in `src/features/launch/relock.ts`.
- **Leaving (added 2026-12-24):** while someone is signed in, the iPhone's app switcher shows a plain cover with the crest instead of their pages, also when Face ID is off ([security.md](../security.md)). Android shows an empty page ([0126](./0126-android-recent-apps-hide-members-pages.md)).
- **Testing:** the iPhone simulator does not ask for a face when the protected value is read, so the prompt, a cancel and a new face can only be checked on a real phone, before the first release.
- Code: `src/lib/auth/biometric-unlock.ts` (tests next to it), `src/features/launch/app-lock.ts`, `src/features/launch/unlock-screen.tsx`, `src/features/settings/use-face-id-switch.ts`. The iPhone's Face ID message is set in `app.json` (the `expo-secure-store` plugin).

## Pros
- Fewer passwords typed on small keyboards, and fewer mistakes.
- Safe: the pass stays in secure storage, and only the phone owner can unlock it.
- Fast to build on top of normal sign-in.

## Cons and risks
- Works only on phones with biometrics set up, so the password path must always work.
- When someone adds a new fingerprint or face to the phone, the saved unlock must stop working. **Built:** the phone throws the protected value away, and the app asks for the password.
- Face ID needs our development build (not Expo Go) and a message in the app's settings saying why it is used. **Done** in `app.json`. See [0011](./0011-expo-go-until-needed.md).
- If we later add Google or another social sign-in, Apple's App Store rules also require Sign in with Apple.

## Other options we turned down
- **Apple and Google sign-in now:** easier for people, but more setup, more rules, and not needed yet.
- **Passkeys:** the modern replacement for passwords. Promising, not needed for the first release.
- **Magic links by email:** simple, but depends on email delivery and is awkward on phones.

## Reconsider when
People ask for social sign-in, or we want to move to passkeys.
