# 0102 — Real push notifications, iPhone first, tried in development; the Test notifications page was deleted first

**State:** Accepted (owner, 2026-12-20). The first try moved to Preview ([0110](./0110-real-push-in-preview-iphone-first.md)); built, the iPhone check is still open   **Date:** 2026-12-20   **Replaces:** [0046](./0046-local-test-notifications.md)   **Related:** [0008](./0008-realtime.md), [0035](./0035-aws-only.md), [0100](./0100-sample-data-only-in-preview.md)

**Update 2026-12-23:** "Built in: nothing yet" below was true on 2026-12-20. The server sender, its database change and the app's registration are now merged (see [0110](./0110-real-push-in-preview-iphone-first.md) and [0112](./0112-push-sent-mark-and-visitors-new-wins.md)); no push has yet been confirmed on the owner's iPhone. **2026-12-25:** new-win and new-horse pushes arrived on it (a tap opening its page is not tried yet).

**Updated 2026-12-21:** the first try moves from development to Preview, with the steps in [decision 0110](./0110-real-push-in-preview-iphone-first.md).

**Built in:** nothing yet. This page is the plan; each step below is its own small pull request.

**In plain words:** until now the app could only show notifications that the phone made for itself, from a Test notifications page in Settings. The owner now has paid Apple and Google developer accounts, so we make **real** notifications: when someone likes or comments, or a win is added, our server tells Amazon (SNS), Amazon tells Apple, and Apple wakes the owner's iPhone. We try it in development, on the owner's own iPhone, before preview and production exist. When it works, the Test notifications page is no longer needed and is deleted from the app, the docs and the design canvas.

## What we decided

- **iPhone first.** Android (Google's FCM, which needs a Firebase project) comes in a later step, after the iPhone works. Nothing is built for Android now.
- **Apple's own push address, no middle service.** The app asks Apple for the phone's push address (the APNs token) and registers it with our API at `POST /devices`, which already exists and already checks the shape of an Apple address. Expo's push service is not used ([0035](./0035-aws-only.md)).
- **Amazon SNS sends.** The server makes one SNS "endpoint" per registered iPhone and sends a message to it when a notification is saved (the places that write notifications already exist, rules R10). A failed send never fails the like, comment or win: the notification stays saved in the list.
- **Development tries it first**, in the development AWS account (Stockholm, `eu-north-1`, which AWS lists as supported for mobile push). The development build is signed for Apple's test push service, so the SNS setup for development uses Apple's test ("sandbox") side. Preview and production get their own setup, written as code, when those places exist.
- **The owner makes every AWS click and every Apple step** ([root `CLAUDE.md`](../../../CLAUDE.md)). The Apple push key (a `.p8` file) goes only into SNS and the company password manager, never into the repository or a chat.
- **The app asks for the push permission** after the first sign-in, not before, and forgets the phone when the member signs out (`POST /devices/unregister`, already built).
- **Order of work, small steps:** (1) this decision; (2) owner makes the Apple push key; (3) owner makes the SNS setup in the development account, Claude checks it read-only; (4) server sends through SNS, with tests; (5) app turns remote notifications on, registers the phone, with tests; (6) owner's iPhone check with a rebuilt development build. **Changed 2026-12-20 (owner):** the Test notifications page, its words, its Settings group and its docs are deleted at once, not last; its canvas boards go with the next canvas pass.

## What was removed and what stays (2026-12-20)

- **Stays** (real push reuses it): the tap handling that opens a page, the page check (`in-app-path`, only pages of this app are opened) and the words of each notification kind.
- **Removed:** the Test notifications page and its route, the code that made local notifications (and the permission code, which step 5 writes again for real push), the "For testing" group in Settings, the words `testNotifications.*` and `settings.testNotifications`, and their lines in the docs. The Test notifications boards in the iPhone canvas are still to remove.
- **Cost:** until real push works, nobody can preview what a notification looks like on the lock screen. The owner chose this.

## Pros (what we gain)
- The whole path is proven on a real phone before any store build: save, send, deliver, tap, open the right page.
- Real push needs no third party beyond Apple (and later Google) and AWS, as already decided.
- Problems with keys, permissions and the Apple setup show up now, in development, not on release day.

## Cons and risks (what it costs)
- Needs a rebuilt development build on the owner's iPhone (remote notifications change the app's native settings).
- The development server runs on the owner's computer, so a push is sent only while it runs.
- A small SNS cost, taken from the free credits; we have not found the price of mobile push on AWS's pricing page, so no number is promised here. A budget alarm already exists.
- Push says what happened but is not guaranteed: Apple may delay or drop it. The Notifications list stays the true record.
- Whether push is part of version 1 is still an open question in the deploy plan (D1 to D5). If it is, the stores' privacy answers must say the app uses a push address.

## Checked and not yet checked
- **Checked in AWS's own pages (2026-12-20):** SNS mobile push is offered in Stockholm; Apple push through a `.p8` key (token-based) is supported.
- **Not yet checked, to do before the step that needs it:** that SNS offers a separate test ("sandbox") side for Apple with the `.p8` key; the price of mobile push; and, for the later Android step, that SNS accepts Google's current FCM key type (the page read still names the old "server key").

## Other options we turned down, and why
- **Expo's push service:** a second provider next to AWS, against [0035](./0035-aws-only.md).
- **Keeping only local test notifications:** shows the look, but proves nothing about the server, Apple or the tap.
- **Android in the same step:** doubles the setup (Firebase project, a second key, a second build file) before the first path is proven.
- **Waiting for preview:** the setup there is the same work, only later and with more moving parts at once.

## Reconsider when
Version 1 is decided without push (then steps 4 to 6 wait), or SNS turns out not to offer what step 3 needs.
