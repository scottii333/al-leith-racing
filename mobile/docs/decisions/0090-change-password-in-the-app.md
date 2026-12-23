# 0090 — A signed-in member changes their password by calling Cognito from the app

**State:** Accepted (owner's go, 2026-12-19: add the call step by step; this is step 1, the call only, no screen change). Step 2, the screen, is built too   **Date:** 2026-12-19

**Update 2026-12-23:** `mobile/package.json` now pins `amazon-cognito-identity-js` 10.0.3, not 10.0.2.

**In plain words:** Settings has a Change password screen, and Save used to say only "Not saved". To make it work (step 1 the call, step 2 the screen), the app sends the current password and the new one to Amazon Cognito, the service that keeps every member's password. Cognito checks the current password and saves the new one. Our own server never sees either password. This adds one thing to the short list of what the app may ask Cognito directly: until now it was only sign in, sign out, choose or reset a password with an emailed code, and renew the pass. Now it is also "change my password while signed in".

## What we decided

- **One new call in `src/lib/auth`:** `changePassword(current, next)` (the Cognito part is in `cognito-password.ts`). It uses `updatePassword` of `amazon-cognito-identity-js` 10.0.2, the library we already use ([0057](./0057-cognito-sign-in-library.md)). In that version the old `CognitoUser.changePassword` no longer exists; the library's own migration table says `updatePassword({ oldPassword, newPassword })` replaces it. Cognito's own "change password" action is what runs underneath.
- **It never throws.** It answers with one word: `changed`, `wrong-current`, `weak`, `refused`, `too-many`, `network`, `unavailable` or `signed-out`.
- **Where each Cognito answer goes:**

| Cognito says | The call answers |
|---|---|
| Password changed | `changed` |
| `NotAuthorizedException` (Incorrect username or password) | `wrong-current` |
| `NotAuthorizedException` with "Password attempts exceeded" | `too-many` |
| `NotAuthorizedException` with "Access Token ..." (the pass ran out or was cancelled) | `signed-out` |
| `InvalidPasswordException` | `weak` ("at least 12 characters") |
| `PasswordHistoryPolicyViolationException`, `InvalidParameterException` | `refused` ("This password was not accepted.", changed 2026-12-19: these do not say the password is too short) |
| `LimitExceededException`, `TooManyRequestsException`, `TooManyFailedAttemptsException` | `too-many` |
| The phone cannot reach Cognito (`NetworkError`, `RequestTimeoutError`) | `network` |
| No pass on the phone, a pass Cognito will not renew, or the account is gone | `signed-out` |
| Anything else, a fault inside the app, or a build without Cognito settings | `unavailable` |

- **The pass is checked first.** Cognito answers a pass that cannot be renewed with the same error name as a wrong password. So the call asks for the pass before sending any password, and a refusal there means `signed-out`, never `wrong-current`.
- **The member stays signed in.** Cognito's change-password action does not cancel the pass, and the pass kept on the phone is renewed by the library when needed, so nothing is signed out or signed in again. The call does not touch the session or Face ID.
- **Passwords are never stored, logged or returned.** They live in two function arguments for the length of the call. No `console` call, no storage, no error text copied out.
- **The rules check stays in the screen.** The 12-character rule and "must differ from the current password" already exist in `src/features/settings/password-check.ts`. `src/lib` is the lowest layer and may not import from `src/features`, so the screen runs `checkPasswordChange` first (as it does today) and only then calls `changePassword`. Cognito checks again and says `weak`.

## Pros (what we gain)

- Real change-password with no new package and no new server code.
- The current password is checked by the same service that holds it, with its own brute-force limits.
- Our server never receives a password, so it cannot log or leak one.
- Same pattern as Set your password and Forgot password, so the code, tests and words are familiar.

## Cons and risks (what it costs)

- It widens the rule "the app talks to Cognito only to sign in, sign out and renew the pass" by one call. The docs and the root rules are updated for it.
- Someone holding a stolen, still-valid pass could try to guess the current password through this call. Cognito limits repeated tries (`too-many`), and the person needs the pass first (so the app must already be signed in on that phone). Whether failed tries here count toward Cognito's temporary lock-out is checked on the development account before the screen is finished.
- Other phones signed in as the same person stay signed in until their pass is cancelled. A "sign out everywhere" choice can be added later.
- The exact words of Cognito's errors (`Incorrect username or password`, `Password attempts exceeded`, `Access Token`) are matched to tell three cases apart that share one error name. If Cognito changes the words, a wrong password could show as "unavailable"; the tests list the words so a change is easy to find.

## Other options we turned down, and why

- **Through our own API (`POST /me/password`):** our server would have to receive both passwords and then call Cognito with an AWS key. That puts passwords through one more place and gives the server a powerful Cognito permission for no gain. The app can already prove who it is to Cognito with its own pass.
- **Send a reset code by email, as Forgot password does:** works without the current password, but it makes a signed-in person wait for an email to do a simple change, and it proves less than knowing the current password.
- **Open Cognito's hosted page in the browser:** a different look, a second sign-in, and the app's design could not be kept. It also needs a domain we have not set up.
- **Copy the 12-character rule into `src/lib`:** two copies would drift apart.

## Reconsider when

We want "sign out everywhere" after a change, or Cognito's lock-out turns out to count failed tries here too and members get locked out by mistake.
