# 0076 — Community rules accepted after first sign-in

**State:** Accepted (owner's choices, 2026-12-16, issue [#206](https://github.com/scottii333/al-leith-racing/issues/206)). Step 1, our server keeping each member's agreement, step 2, the app's Community rules screen, and step 3, our server refusing comments, races and horses from members who have not agreed, built 2026-12-16.   **Date:** 2026-12-16

**Update 2026-12-23:** The addresses for posting and editing an update now exist and ask for the rules agreement.

**Update 2026-12-26 (2):** Rule 3 now says it as App Review expects: no tolerance for objectionable content or abusive users, as the website's new Terms will say. It forbids the same things, and no member has agreed in production, so `COMMUNITY_RULES_VERSION` stays 1.

**Update 2026-12-26:** The Arabic of rules 2, 3 and 4 and of the line above **I agree** was corrected; the meaning is unchanged and no member has agreed in production, so `COMMUNITY_RULES_VERSION` stays 1.

**In plain words:** every member agrees to the 6 community rules once, right after their first sign-in, before they reach the members' area. Our server remembers when they agreed and to which version of the rules. When the rules change, everyone is asked again.

## Why we need it

Both app stores ask apps with posts and comments to set rules people agree to:

- **Apple, guideline 1.2** ([User-Generated Content](https://developer.apple.com/app-store/review/guidelines/#user-generated-content)): an app with content made by users needs a way to keep objectionable material out, a way to report it, and a way to block abusive users. Clear rules, agreed to up front, are what reports are judged against ([decision 0075](./0075-reports.md)).
- **Google Play** ([User generated content](https://support.google.com/googleplay/android-developer/answer/9876937)): before people can create or upload content, the app must have them accept its terms of use or user policy.

## What we decided

- **Who agrees:** every member: owners, trainers and the system admin. It comes once, after "Set your password" and before the members' area.
- **The words live in the app** (6 rules and an "I agree" button). Our server knows only the version number, `COMMUNITY_RULES_VERSION` in `backend/src/profiles/community-rules.ts`, today `1`. Raising it asks every member again.
- **What is kept:** the time of agreeing and the version, in two columns of the member's own account (`profiles.rules_accepted_at` and `profiles.rules_version`, [database.md](../database.md)). The database keeps both together (never one without the other) and the version above 0. The time comes from the database clock, never from the phone.
- **Telling the app:** `GET /me` now also answers `rulesToAccept`: `true` when the member never agreed or agreed to an older version. The app shows the rules screen while it is `true`.
- **Agreeing:** `POST /me/community-rules` with `{ "version": 1 }` ([backend architecture](../../../backend/docs/architecture.md#the-addresses)).
  - Only the current version is accepted. Any other whole number answers **409** "These are not the current community rules", so nobody agrees to words they did not see (for example an old app after the rules changed). A body that is not a whole number from 1 answers 400.
  - The answer is **200** with the same account as `GET /me`, now with `rulesToAccept: false`.
  - Agreeing again to the same version is harmless: it answers 200 and **keeps the first time**, so the record shows when the person first agreed to these words.
  - Signed out, a removed account or an account without a role answers 401, like every other address. It has the posting limit (20 a minute).

## In the app (built 2026-12-16)

- **Where it shows:** the members' area itself shows the Community rules screen instead of its menu and tabs while `GET /me` says `rulesToAccept` (`src/app/members/_layout.tsx`). So it comes after Sign in or Set your password and before Updates, for every role, and nothing of the members' area loads before the person agrees. A link or a notification into the area waits behind it too. Coming back to the app asks `GET /me` again, so new rules show at the next open.
- **The screen** (design A on the canvas page "Community rules", with the button at the end): the crest and **Sign out** at the top (Sign out asks first, as in Settings), the title, the 6 numbered rules, the line "By tapping I agree, you accept these rules." and **I agree**, all in one scroll. No Back, no Close, no lock and no tick box; Android's Back closes the app. With large text, I agree is reached by scrolling.
- **The words and the version** live together: the rules in `src/messages/en.json` and `ar.json` (`communityRules.*`), the version in `src/features/community-rules/community-rules.ts` (`COMMUNITY_RULES_VERSION = 1`), which must match the server's.
- **A late answer never undoes I agree:** each `GET /me` is numbered when it is sent, and the account from I agree is numbered when it arrives. An answer sent before it (for example when the app came back to the front just then) is dropped, so the rules do not come back.
- **I agree** sends `POST /me/community-rules` with that version (`agreeToCommunityRules` in `src/lib/auth/index.ts`). It shows a spinner and ignores more taps while it waits. The account our server sends back replaces the one on the phone, so the members' area opens at once and the rules do not flash again.
- **When it does not go through,** the reason shows above I agree and is read aloud, and the screen stays: no connection, our server busy, or the sign-in ended (the same words as other saves). A failure is never a toast ([decision 0071](./0071-saved-toast.md)). A 409 asks `GET /me` again: if the person already agreed (on another phone), the area opens; if our server still asks, this app has older rules, and "Update the app to see the new rules." shows. If that second `GET /me` finds the account removed, the person is signed out; a 401 on I agree itself shows the usual "Your sign-in has ended" words.

## When our server refuses a post (built 2026-12-18, issue [#318](https://github.com/scottii333/al-leith-racing/issues/318))

This is rare: the rules screen already comes first. It happens when the rules version goes up while the app is open, or when an older app is in use.

- **What the app does:** the call that gets the 403 with `community_rules_not_agreed` asks `GET /me` again, the same read the app does when it comes back to the front. `rulesToAccept` is then `true`, so the members' area swaps itself for the Community rules screen. After **I agree**, the person tries the post again. Nothing is repeated for them.
- **Where it lives:** the API client (`src/lib/api/client.ts`, `rules-refusal.ts`) recognises the code and waits for the answer; the sign-in code (`src/lib/auth/index.ts`) does the `GET /me` and updates the session. No screen handles it.
- **The screen that made the call:** it keeps its spinner until the account is read, and then the rules screen replaces the whole members' area, so the usual refusal words are never seen. The call itself still says "refused" to its caller, as before.
- **If the rules screen does not come:** when `GET /me` says no rules are to accept (the person agreed on another phone meanwhile), or cannot be read (no connection), the screen shows the usual refusal words and the person can try again. A removed account is signed out, as when the app opens.
- **No loop:** two calls refused together ask `GET /me` once. Asking `GET /me` never starts another ask, and the refused post is never sent again by the app. A later refusal asks again.

## Our server refuses posting before agreeing (built 2026-12-16)

The app already shows the rules first, but the app is never trusted, so our server checks again on every address where a member writes text that other members read (`@RulesAgreed()`, `backend/src/profiles/rules-agreed.guard.ts`).

- **Who:** every role, the system admin too: everyone agrees once.
- **When it refuses:** the member never agreed, or agreed to an older version (the same test as `rulesToAccept`). Agreeing to the current rules opens posting at once.
- **The answer** is **403** with a fixed body the app can recognise by its `errorCode`:

  ```json
  { "statusCode": 403, "error": "Forbidden", "message": "Agree to the community rules first", "errorCode": "community_rules_not_agreed" }
  ```

  The app recognises this code (see "When our server refuses a post" below). Nothing is saved. Sign-in is checked first (no sign-in is still 401), and the check comes before the body is read.
- **Refused before agreeing:**
  - `POST /updates/:id/comments` (commenting);
  - `PATCH /updates/:id/comments/:commentId` (editing a comment);
  - `POST /race-entries` and `PATCH /race-entries/:id` (adding or editing a race: its name, racecourse and class are read by owners);
  - `POST /horses` and `PATCH /horses/:id` (adding or editing a horse: its name is read by every member);
  - posting a new update and editing an update: these addresses do not exist yet (posting waits for the file storage, S3). They must carry `@RulesAgreed()` when built, and a unit test fails if any controller gets a new adding or editing address without it, unless it is on the test's short allow list.
- **Never refused, agreed or not:**
  - removing your own comment, update or race (`DELETE`): taking content down must always work;
  - the system admin bringing back a hidden item (`POST …/restore`): it adds no new words;
  - `POST /reports`: reporting bad content must always be possible, and it adds nothing others read;
  - likes, "seen" and views, reading the feed, updates and comments;
  - `GET /me`, `POST /me/community-rules` itself, and the account and settings addresses;
  - wins and race days: only the system admin adds them, as the club's public facts.
- **Cost:** none. Sign-in already loads the member from the database on every request; it now also reads the agreed version in that same query, and the check only compares two numbers.
- **Development data:** the development test updates (`npm run db:seed:dev`) are written straight into the database, not through the API, so they keep working. The test members in the server tests agree to the current rules when they are made, as every real member does before posting.

## Pros

- Meets Google's "accept before posting" and gives reports a clear basis.
- One small number on the server: the words can be edited and translated in the app without touching the database.
- Changing the rules asks everyone again by changing one number.
- The database refuses half an agreement, so the record is always complete.

## Cons and risks

- The words and the number live in two places: whoever changes what the rules mean must raise the number on the server in the same release, or members are not asked again.
- An app that is too old to show the new rules gets 409 and must be updated first.
- An app that skips the rules screen (a changed or broken app) gets 403 on every comment, race and horse until the member agrees.

## Other options we turned down, and why

- **Keeping the rules' words on the server:** more to store and translate, and the owner chose to keep the words in the app.
- **A table of every agreement ever made:** a history nobody asked for; the latest agreement and its time are enough today.
- **Asking at every sign-in:** tiresome, and adds nothing once the person has agreed to the current rules.
- **Moving the time forward on every agreement:** loses the moment the person first agreed.

## Reconsider when

The rules need a full history (for example a legal request), or the words must change without an app release.
