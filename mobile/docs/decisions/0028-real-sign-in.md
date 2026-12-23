# 0028 — Real sign-in, with the role inside the sign-in pass

**State:** Accepted (approved by the owner, 2026-11-09). **The Supabase sign-in is replaced by Amazon Cognito ([0035](./0035-aws-only.md))**; the rules here (role in the pass, secure storage, one message for wrong details, no role choice) stay. Supabase stays only on this computer until the switch.   **Date:** 2026-11-09

**Update 2026-12-23:** Sign-in moved to Cognito on 2026-12-15, and Supabase was removed on 2026-12-16.

**In plain words:** Sign in now really checks the email and password, against the practice database on this computer. The database writes the person's role (trainer, owner or system admin), which trainer they are, and their name into the sign-in "pass". The app reads the role from that pass and opens the right view. Nobody chooses their own role: the system admin invites each person and gives the role.

## What we decided

- **Packages:** `@supabase/supabase-js` (pinned to an exact version) to sign in, sign out and keep the pass fresh, and `expo-secure-store` to keep the pass on the phone. Nothing else in the app talks to Supabase; data will go through our API ([0012](./0012-nestjs-api-on-aws.md)).
- **The role is in the pass:** a database function (`custom_access_token_hook`, migration `20261109095406`) adds `app_role`, `trainer_key` and `full_name` to the pass each time it is made. Only Supabase's sign-in service can run it. Two new columns on `profiles`: `full_name` and `trainer_key` (one account per trainer; only trainers have one).
- **The app checks the pass** with `getClaims()` before trusting it, then fills the session (`src/lib/auth`). A role it does not know, a trainer who is not on the team, or the role `user` means no access: the app signs out and says "This account does not have access yet".
- **The pass is kept in the phone's Keychain or Keystore**, split into small pieces, because some iPhone versions refuse values above about 2048 bytes. Supabase's own example instead encrypts the pass into plain app storage, which needs three more packages; ours keeps everything in secure storage with none.
- **One message for wrong details:** "The email or password is not right" for both, so nobody can test which emails have an account (OWASP MASVS-AUTH).
- **Staying signed in:** the app signs the person back in from the pass when it opens, and refreshes the pass only while the app is on screen.
- **Settings:** `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (public values only) come from `.env.development.local` on this computer, which is not saved to the repository. `.env.example` lists the names. A build without them says "Sign-in is not available in this version of the app yet".
- **The development shortcut is gone:** Sign in no longer opens the members' area with empty boxes.

## Pros (what we gain)

- Each person sees the right view straight after signing in, with nothing to choose.
- The role cannot be changed from the phone: it is written by the database and checked again by our API later.
- The whole sign-in can be tried on this computer with the practice accounts, with no internet.

## Cons and risks (what it costs)

- A role change reaches the phone only when the pass is next refreshed (within the hour) or the person signs in again. Our API will read the role from the database on every request, so access is still checked right away there.
- The development build had to be rebuilt once for `expo-secure-store`.
- Likes, comments, notifications and new posts used the sample trainer (Karl Burke) as "me" at first. Since 2026-11-12 they use whoever is signed in (`src/lib/person.ts`).

## Other options we turned down, and why

- **The app reads `profiles` after sign-in:** simple, but it means the app reads the database directly, which our rules forbid.
- **Supabase's encrypted large store:** works, but three more packages and the pass leaves secure storage.
- **Waiting for the API to say the role:** the API is not built yet, and the pass approach is what the API will check anyway.

## Reconsider when

The API is built (it checks the pass and the role on every request), Face ID or fingerprint unlock is added ([0013](./0013-sign-in-and-biometrics.md)), or the online preview and live projects are created (each gets its own settings).

## Update 2026-12-15

The app now signs in with Amazon Cognito ([decision 0057](./0057-cognito-sign-in-library.md)) and takes the role from our API's `GET /me`, not from the pass ([decision 0050](./0050-api-sign-in-and-permissions.md)). The Supabase settings and the role read from the pass (`claims.ts`) are gone from the app. A server that is down now says "Sign-in is not available right now. Try again in a few minutes."
