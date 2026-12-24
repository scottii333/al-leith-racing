# 0090 — A signed-in member changes their password by calling Cognito from the app

**State:** Accepted (owner's go, 2026-12-19: add the call step by step; this is step 1, the call only, no screen change). Step 2, the screen, is built too   **Date:** 2026-12-19

**Update 2026-12-24 (issue #555):** a new password now signs the person's other phones out, see "Only this phone stays signed in" below.

**Update 2026-12-23:** `mobile/package.json` now pins `amazon-cognito-identity-js` 10.0.3, not 10.0.2.

**In plain words:** Settings has a Change password screen, and Save used to say only "Not saved". To make it work (step 1 the call, step 2 the screen), the app sends the current password and the new one to Amazon Cognito, the service that keeps every member's password. Cognito checks the current password and saves the new one. Our own server never sees either password. This adds one thing to the short list of what the app may ask Cognito directly: until now it was only sign in, sign out, choose or reset a password with an emailed code, and renew the pass. Now it is also "change my password while signed in".

## What we decided

- **One new call in `src/lib/auth`:** `changePassword(current, next)` (the Cognito part is in `cognito-password.ts`). It uses `updatePassword` of `amazon-cognito-identity-js` 10.0.2, the library we already use ([0057](./0057-cognito-sign-in-library.md)). In that version the old `CognitoUser.changePassword` no longer exists; the library's own migration table says `updatePassword({ oldPassword, newPassword })` replaces it. Cognito's own "change password" action is what runs underneath.
- **It never throws.** It answers with one word: `changed`, `others-stay`, `sign-in-again`, `wrong-current`, `weak`, `refused`, `too-many`, `network`, `unavailable` or `signed-out`.
- **Where each Cognito answer goes:**

| Cognito says | The call answers |
|---|---|
| Password changed, other phones signed out, this one signed in again | `changed` |
| Password changed, but the other phones could not be signed out | `others-stay` |
| Password changed, but this phone could not sign in again | `sign-in-again` |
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
- **Only this phone stays signed in (2026-12-24, `src/lib/auth/only-this-phone.ts`).** Cognito's change-password action cancels no pass, so the app then asks Cognito to cancel every pass of this person (`GlobalSignOut`, asked with the person's own pass, so our server and AWS permissions do not change). That includes this phone's pass, so the app signs in again by itself with the new password. The session on the screen and Face ID are not touched. Forgot password does the same.
  - **It waits 1.1 seconds in between,** because Cognito also cancels a pass made in the same second. Amazon's documents do not say this; we measured it on the development account on 2026-12-24: without a wait 1 of 5 new passes was dead, with 1.1 seconds all 10 worked. The app also renews the new pass once to be sure, and signs in one more time if it does not work.
  - **When Cognito's answer gets lost on the way,** the app cannot know whether the passes were cancelled. So it tries this phone's own pass: if that is gone, it signs in again.
  - **Another phone** is signed out when it next renews its pass: at most 15 minutes later while the app is in use, and otherwise at the first thing it loads when it is opened again. It is then signed out at once and shows the public Home (`src/lib/api/lost-pass.ts`). Until then the short pass it already has still works, because it is a signed ticket.
  - **If Cognito cannot be reached for it,** nothing changes on this phone and the person is told that other phones may still be signed in. Changing the password once more tries again.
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
- Saving takes about 2 seconds longer, because the phone signs in again.
- The exact words of Cognito's errors (`Incorrect username or password`, `Password attempts exceeded`, `Access Token`) are matched to tell three cases apart that share one error name. If Cognito changes the words, a wrong password could show as "unavailable"; the tests list the words so a change is easy to find.

## Other options we turned down, and why

- **Through our own API (`POST /me/password`):** our server would have to receive both passwords and then call Cognito with an AWS key. That puts passwords through one more place and gives the server a powerful Cognito permission for no gain. The app can already prove who it is to Cognito with its own pass.
- **Send a reset code by email, as Forgot password does:** works without the current password, but it makes a signed-in person wait for an email to do a simple change, and it proves less than knowing the current password.
- **Open Cognito's hosted page in the browser:** a different look, a second sign-in, and the app's design could not be kept. It also needs a domain we have not set up.
- **Copy the 12-character rule into `src/lib`:** two copies would drift apart.

## Reconsider when

We turn on Cognito's session list (`RevokeUserSession`, new in November 2026: it can end the other phones and leave this one, but it must be switched on in AWS and our sign-in library does not have it yet), or Cognito's lock-out turns out to count failed tries here too and members get locked out by mistake.
