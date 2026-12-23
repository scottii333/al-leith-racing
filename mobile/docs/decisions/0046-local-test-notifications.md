# 0046 — Test notifications on the phone now, real push later

**Update 2026-12-22:** `enableRemoteNotifications` is `true` again (decision [0110](./0110-real-push-in-preview-iphone-first.md), step 4), since the paid Apple account exists.

**Update 2026-12-20:** the Test notifications page was removed at the owner's request, before real push exists; see [0102](./0102-real-push-notifications-iphone-first.md). What follows is what was true until then.

**State:** Replaced by [0102](./0102-real-push-notifications-iphone-first.md) (2026-12-20). First accepted (owner, 2026-11-14)   **Date:** 2026-11-14   **Related:** [0008](./0008-realtime.md), [0035](./0035-aws-only.md)

**In plain words:** the owner wants to see, on his own iPhone, what each kind of notification will look like on the lock screen and as a banner. Real notifications need our server and a paid Apple developer account, which we do not have yet. So the app now makes **local notifications**: the phone shows them to itself, nothing is sent over the internet. A "Test notifications" page, in development builds only, shows one of each kind with the same words the real ones will use.

## What we decided
- **Add `expo-notifications`** (Expo's own notifications library). It can show notifications made on the phone now, and receive real ones later, so it is not thrown away.
- **No remote push yet.** In `app.json` its setting `enableRemoteNotifications` is `false`, so the app does not ask Apple for the push permission ("aps-environment"). A free Apple account (Personal Team) cannot sign an app that asks for it, and the build would fail on the owner's iPhone. No push token is created or collected.
- **A test page for development builds only** (Settings › For testing › Test notifications). It is hidden in a store build (`__DEV__`), and its address sends a store build back to Settings. One row per kind (a new win, a race day added, a trainer's new update, a horse added, a like on your update, a new comment) plus "Send all" (5 seconds apart), so the owner can lock the phone and watch them arrive.
- **The same words as the Notifications list.** The title is who it is from ("Al Leith Racing", or the trainer's full name), the body is the list's sentence with a capital letter, in the app's language (`noticeWords` in `src/features/notifications/notifications.ts`, with tests). Likes and comments got their two sentences now, ready for the server.
- **A tap opens the same page** as the list's row. The page is checked first (`src/lib/notifications/in-app-path.ts`, with tests): only a plain page of this app is opened, never a website, because a notification from a server will be untrusted input. Members' pages still need sign-in.
- **The library is used only inside `src/lib/notifications`**, like other outside services, and ESLint enforces it.

## Pros (what we gain)
- The owner sees the real look on his own iPhone today, in English and Arabic, with no server and no paid account.
- The words, the tap and the page check are written and tested once, and real push reuses them.
- Nothing personal leaves the phone.

## Cons and risks (what it costs)
- One more library with native code: the development build must be **rebuilt and reinstalled** on every phone after this change.
- Local notifications are not real delivery: they do not prove the server, Apple's push service or Android's push service work.
- When real push comes, `enableRemoteNotifications` must be turned back on, which needs the paid Apple account.

## Other options we turned down, and why
- **Real push now (Amazon SNS with Apple's and Google's push services):** needs our server (not built), a paid Apple account and push keys. Too early.
- **Expo's own push service:** a second provider next to AWS, against [decision 0035](./0035-aws-only.md).
- **Pictures of notifications on a page:** not what the phone really shows; the owner asked to see it on the phone.

## Reconsider when
Our server sends notifications (Amazon SNS to Apple and Google) and the company's paid Apple developer account is ready. Then: turn on remote notifications, register each phone's push token with our API after sign-in (stored on the server, removed on sign-out), and decide whether the test page stays.
