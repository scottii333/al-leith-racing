# 0110 — Real push in Preview: iPhone first, in small steps, from the code that already saves the notifications

**State:** Accepted (the owner said yes on 2026-12-21 to building it in Preview). Steps 1 to 4 built 2026-12-22; step 5, the check on the owner's iPhone, is still open   **Date:** 2026-12-21   **Updates:** [0102](./0102-real-push-notifications-iphone-first.md) (the first try moves from development to Preview)   **Related:** [0008](./0008-realtime.md), [0035](./0035-aws-only.md), [0104](./0104-preview-in-stockholm-on-the-credits.md), [0108](./0108-preview-has-no-sample-data.md)

**Update 2026-12-23:** The sections "What already exists" and "What is missing" describe 2026-12-21, before the steps were built. Real push is not proven until step 5 passes. On 2026-12-25 new-win and new-horse pushes arrived; the tap that opens a page is not tried yet.

**In plain words:** when someone comments, replies, or a win is added, the person's phone should light up on the lock screen, even with the app closed. The Preview app is a copy of the live one, so we build and try it there, on the owner's own iPhone, with the two test accounts (a trainer posts, the owner's phone buzzes). Android comes after the iPhone works.

## What already exists (checked in the code, 2026-12-21)

- **The server already saves a notification** for the events in rule R10 (updates, comments and replies, race entries, wins, race days, horses, reports). The Notifications screen in the app reads that list.
- **The server already has `POST /devices` and `POST /devices/unregister`**, which check the shape of an Apple or Google phone address and keep it with the person's language.
- **The app already opens the right page when a notification is tapped** (`src/lib/notifications`).

## What is missing

- Nothing sends. The infrastructure has no push setup (only the alarm topic).
- The app never asks the phone for a push address, so `POST /devices` is never called.
- The Preview App ID `com.alleithracing.app.preview` has Push Notifications turned off, and its build has no push entitlement.

## What we decided: five steps, each its own small pull request

1. **Apple (the owner).** Turn on Push Notifications for the Preview App ID, and make an Apple push key (`.p8`). Update 2026-12-21: this decision first said to use an existing key shared with Midline Hub, but none existed (the team's Keys list was empty and the Hub notes say "not made yet"), so the owner made one, "Midline Push", and turned Push on for the Preview App ID the same day. Apple keeps at most two push keys per team and lets the file be downloaded once: never revoke this key, and the owner decides where the file is kept.
2. **Infrastructure (code in `infra/`, the owner reviews and applies the usual way).** Update 2026-12-22: the owner made the platform application `alr-preview-ios` in the console (Apple iOS production, token key, enabled); the code only gives the server its SNS permissions (five at first, three since 2026-12-25), switched on by `-c pushApnsApplicationArn=...` (since 2026-12-25 a deploy without this value stops; `none` leaves push out) so the account number stays out of the repository. SNS keeps Apple's key inside itself and cannot give it back, which is the "AWS secret storage" this step asks for. AWS's own list of allowed actions shows no resource type for endpoint actions, so the narrow addresses are tried first and widened only with the owner's yes if AWS refuses them. One SNS "platform application" for Apple in the Preview account (Stockholm), the key value kept only in AWS secret storage, and the API's role allowed to create endpoints and publish, nothing wider. Claude checks it read-only.
3. **Server.** Update 2026-12-22 (owner: every kind of notification sends a push; members only at first, visitors' new wins later): built in two small pull requests, 3a the sender (`backend/src/push/`: the door `PushSender`, the SNS copy, the setting `PUSH_APNS_APPLICATION_ARN`) and 3b the outbox that sends. Registering a phone makes its SNS endpoint; saving a notification sends a push to that person's phones, in the person's language, short and plain. Update 2026-12-22: built as [decision 0112](./0112-push-sent-mark-and-visitors-new-wins.md) (all nine kinds; phones with no account get new wins). A failed send never fails the comment, like or win: the saved notification stays the true record. A dead address is removed. Tests with a fake sender.
4. **App.** After the first sign-in (not before) the app asks for the push permission, sends the phone's address to `POST /devices`, and removes it on sign out. Words in both languages. A new **native** setting, so it needs a new Preview build. Update 2026-12-22: built in six small pull requests (#603 the win's link name in the push, #604 telling the server about the phone, #605 the question and sign out, #606 the visitors' card in the bell, #607 the tap, and this one, `enableRemoteNotifications: true` and the foreground banner). Expo's docs say the plugin writes the `development` entitlement and Xcode makes it `production` in a release archive, so a TestFlight build should use Apple's production side, which is what `alr-preview-ios` expects; step 5 proves it on the owner's iPhone.
5. **Owner's iPhone check.** New Preview build on TestFlight; the trainer posts or comments, the owner's lock screen shows it, a tap opens the right page. Then the docs: Privacy Policy (English and Arabic), `privacy-facts.md` and the store privacy forms say the app keeps a push address, and `releasing.md` is updated.

## Pros

- The whole path (save, send, deliver, tap, open) is proven on a real phone before any store build.
- No third party besides Apple and AWS, as in [0035](./0035-aws-only.md).
- Preview is built like live, so the same code and setup go live later.

## Cons and risks

- A new Preview build is needed (one of the 15 iPhone builds a month on the free Expo plan, shared with Midline Hub).
- Push says what happened but is not guaranteed: Apple may delay or drop it. The Notifications list stays the record.
- A small SNS cost from the free credits; the price is **not yet checked** (see below).
- The Privacy Policy and store forms must change before any store review.

## Not yet checked (to do from the maker's own pages before the step that needs it)

- Which side of Apple's push service a TestFlight build uses with SNS (production or test), and that SNS takes the `.p8` key for it. Answered 2026-12-25: the production side, with the `.p8` key (a push arrived on the owner's iPhone).
- The price of mobile push on AWS.
- For the later Android step: that SNS accepts Google's current FCM key type.

## What went wrong in build 5 (2026-12-22), and the fix

On the first real iPhone, build 5 crashed about 30 seconds after opening, once push was allowed. Cause: when Apple gave the phone its address, our code asked Apple for the address again, which made Apple announce it again, which made our code ask again, without end. The Preview gateway counted about 21,000 `POST /devices` in one minute from that one phone (most answered "too many requests"), and the phone ran out of memory. Expo's own docs warn about this. The fix: the app never asks Apple again from that announcement, remembers the last thing it sent (address, person, language) and does not send the same twice, sends one at a time, and after sign-out ignores Apple's late announcements (`createPhoneRegistrar` in `src/lib/notifications/push-registration.ts`). The tests use a phone that answers every ask with an announcement, which the old tests did not. Lesson: a step that touches the real phone is not proven by the simulator.

## Update 2026-12-25: AWS refused the narrow addresses, and the permission was widened

In Preview no push arrived. The server's log said SNS refused `sns:Publish` on the **application's** address, although the server was publishing to one phone. The server's role (and the nightly clean-up's, for deleting) now names the application's address beside the phones' addresses, with the owner's yes, as step 2 says. It is still this one application and nothing else. The log showed this for publishing; that deleting is checked the same way is our reading of one failed deletion, not yet proven. The two "endpoint attributes" actions from step 2 are gone, because the code never calls them. The same day, after the owner deployed this, new-win and new-horse pushes reached the owner's iPhone, and the sign-outs that followed logged no failed deletion.

## Questions for the owner

1. ~~Does the owner have the Midline Hub push key file (`.p8`)?~~ Answered 2026-12-21: no such key existed, so a new one was made (step 1).
2. Which events should send a push at first: every event that already makes a notification, or only comments and replies, and new wins?

## Other options we turned down, and why

- **Expo's push service:** a second provider next to AWS, against [0035](./0035-aws-only.md).
- **Android in the same step:** doubles the setup before the first path is proven.
- **Trying it in development first (decision 0102 as written):** the development server runs only on the owner's computer; Preview is a copy of live and is where testers will use it.

## Reconsider when

Apple's key or the Hub's key cannot be found, or SNS turns out not to take what step 2 needs.
