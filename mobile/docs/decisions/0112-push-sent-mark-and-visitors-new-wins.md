# 0112 — A push is sent once, tracked by a mark on the row; visitors hear about new wins

**State:** Accepted (owner, 2026-12-22)   **Date:** 2026-12-22   **Updates:** [0110](./0110-real-push-in-preview-iphone-first.md) (step 3b)

**In plain words:** when the server saves a notification, a second step sends it to the person's iPhone. To make sure each notification is sent once, and never lost if the server restarts, every notification has a "push sent" time. The server takes the unsent ones, marks them, and sends them. The same mark exists on public wins, so phones with no account are told about a new win exactly once.

## What we decided

- `app.notifications.push_sent_at` and `content.wins.visitors_pushed_at`: empty means "not sent yet". The server claims rows with one statement that marks them and skips rows another copy of the server holds, so two servers never send the same push.
- After every successful save (POST, PUT, PATCH, DELETE) the server looks for unsent rows, in the background. A failed push never fails the request.
- All nine kinds of notification are pushed (owner's choice, 2026-12-22), to the iPhones of the person they are for, in the language of that phone. Words are short and general: no names and never a comment's text, because a lock screen can be seen by anyone.
- Phones with no account get a push **only for a new public win** (rule R10). A win the admin hid before it was pushed is never pushed.
- News older than 10 minutes is not pushed (late news on a lock screen is worse than none; the bell still has it). If every send to a person failed, the mark is removed and the next round tries again, inside the 10 minutes.
- A phone SNS says is gone is deleted, with its SNS address.
- Existing notifications and wins are marked as sent by the migration, and seeded wins are inserted already marked, so switching push on never sends old news.
- Marking a win as pushed does not move its `version` (the database trigger skips that one change), so an admin who is editing never gets a false conflict.

**Update 2026-12-25:** at most one copy of a push matters more than a sure delivery. A push is put back only when SNS certainly did not take it (no connection, throttled, an error answer), and at most three tries are made; the SDK does not repeat a publish, and one that may have arrived (no answer in time, a dropped connection) is not sent again. A put-back push is tried at the next save or a minute later, and the same one-minute timer follows a database error. The good: nobody's phone buzzes again and again, no save is needed, and nothing polls while all is well. The bad: a push whose answer is lost may never arrive (the bell has it); a duplicate is still possible if SNS takes a push and answers with an error; the timer and the count are forgotten on a restart, and each server counts its own.

**Update 2026-12-26:** a new win is news only when its race was run today or in the 14 days before, on the UAE calendar (rule R40 in [spec.md](../spec.md)), so past wins can be typed in without buzzing any phone. An older win gets no member notification and is saved with `visitors_pushed_at` already set, as a seeded win is. The good: one decision, made when the win is added, covers members and visitors, with no database change. The bad: a recent win typed with a wrong old day is never announced, even after the day is corrected. To catch that before saving, the app's question before Add says whether a notification will be sent; the app keeps its own copy of the 14 days for those words, so a change to the number is made in both places. The visitors' bell in the app follows the same 14 days after a phone's first visit, so a past win typed in later shows in the list without a red number (a win the visitor did not see for more than 14 days also shows without one).

## Pros

- Nothing is sent twice, and a restart cannot lose a push inside the 10 minutes.
- No new package and no new tables; the check is one column on rows that already exist.
- Fast: the push starts right after the save, with no waiting loop.

## Cons and risks

- If the server stops right after marking and before sending, that push is lost (it is still in the bell). Accepted: a push is a courtesy.
- A push is "at most once": if a send is accepted but the phone is off, Apple holds it for a while; we do not retry that.
- One more `UPDATE` on each notification and each new win.
- Arabic words must be checked by a native speaker before the store release. Changed 2026-12-26: Claude checks them, and no reader is hired ([go-live.md](../go-live.md), step 2).

## Other options we turned down, and why

- **NestJS `@nestjs/outbox` (1.0.0, 2026-12-04):** a new package, its own schema, a one-second polling loop and seven call sites to change. More moving parts than one column for the same result. Reconsider if we later send to many more kinds of target (email, live updates) from the same events.
- **Sending inside the same database transaction as the save:** a slow or failed push would slow or break the comment, like or win.
- **A separate queue (SQS):** more AWS parts to pay for and run before there is any need.

## Reconsider when

Push goes to Android, email or live updates too, or the stable grows so much that one server cannot send all pushes in the background.
