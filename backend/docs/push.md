# Push messages to phones

**In plain words:** when something happens that makes a notification (a comment, a like, a win...), the server can also nudge the person's iPhone, so they see it on the lock screen. The notification saved in the database is always the true record; the push is only a courtesy and can fail without hurting anything. Why and the five steps: [decision 0110](../../mobile/docs/decisions/0110-real-push-in-preview-iphone-first.md).

**State (2026-12-23):** the sender and the part that sends each saved notification once are built ([decision 0112](../../mobile/docs/decisions/0112-push-sent-mark-and-visitors-new-wins.md)), and the app now registers phones (`mobile/src/lib/notifications/push-registration.ts`; what went wrong in the first try is in [decision 0110](../../mobile/docs/decisions/0110-real-push-in-preview-iphone-first.md)). On 2026-12-25 a test sent by hand from the SNS console reached the owner's iPhone, but the server's own push failed; the cause is not confirmed yet (see [When a push fails](#when-a-push-fails)).

## The sender (`src/push-sender/` and `src/push/`)

| File | Job |
|---|---|
| `push-sender/push-sender.ts` | The door `PushSender` (what the rest of the server may ask for), its fixed error words and `NoPushSender`, used when push is not set up |
| `push-sender/sns-push-sender.ts` | The Amazon SNS copy: makes the address SNS uses for one phone, sends the words in the shape Apple reads, forgets an address |
| `push-sender/push-sender.module.ts` | Picks the copy: SNS when `PUSH_APNS_APPLICATION_ARN` is set, otherwise the one that does nothing |
| `push.module.ts` | Wires the parts below |
| `push-words.ts` | The words of each of the nine kinds, English and Arabic: always the title "Al Leith Racing" and one general sentence, never a name or a comment's text |
| `push.repository.ts` | The only queries: claim unsent notifications and new wins (one statement that marks them, skipping rows another server holds), put them back, find the iPhones of people and of visitors, save or delete a phone |
| `push.service.ts` | `flush()`: claims, sends (10 at a time), removes dead phones, puts back what failed everywhere and asks again a minute later; several calls at once run one after another, never in parallel |
| `push-after-write.interceptor.ts` | After every saved change (POST, PUT, PATCH, DELETE) it calls `flush()` in the background; a failed push never fails the request |

- **Setting:** `PUSH_APNS_APPLICATION_ARN`, a public address (not a secret) of the Apple push application made by hand in SNS. SNS keeps Apple's key inside itself, so this code never sees it. It is set on the deployed preview server by the infra deploy (`infra/README.md`); on this computer it stays unset and nothing is sent.
- **Sending never breaks the request:** `send` answers `sent`, `dead` (SNS says the phone is gone: the app was removed) or `failed` (try again later), and never throws for a failed delivery. A push over Apple's 4096-byte limit is refused before it is sent. A try SNS does not answer within 5 seconds is given up (two tries in all), so one silent call cannot hold back the pushes behind it. When SNS refuses a send, a phone address or a deletion, the server's log says why (the error's name and the first line of its words); tokens and account numbers are cut out, and of an address only `app/…` or `endpoint/…` is left (the deletion line also names the address to delete by hand).
- **What leaves the server:** a short title and body, and a few small facts (the kind and the id of the page to open). Never a person's comment text, and the phone's own token is never put in a log or an error.
- **Phone address:** SNS gives one address per phone; asking again for the same phone gives the same one. It is made from the phone's own address and nothing about the person.
- **Tests:** `sns-push-sender.spec.ts` (with a pretend SNS: the exact commands, the shape of the push, dead and failed answers, the size limit, no token in an error), `push-sender.module.spec.ts` (which copy is picked), and the setting's own checks in `src/config/env.spec.ts`.
- **What a tap needs:** each push carries the kind and the ids of the page (`updateId`, `horseId`, `winId`, `raceDayId`, `raceEntryId`, `reportId`), and for a win also its link name `slug`, for members and for phones with no account. The app turns these into a page; the server knows no app route.
- **Who gets what:** each notification goes to the iPhones of the person it is for, in that phone's language. Phones with no account get a push only for a new public win (rule R10); a win hidden before it was pushed is never pushed.
- **Sent once:** `notifications.push_sent_at` and `wins.visitors_pushed_at` are set when a row is claimed. If every send for a row failed, the mark is removed and the next round tries again; news older than 10 minutes is never pushed. A round starts after a saved change, and one minute after something was put back, so a failed push does not wait for someone to save something. A server restart forgets that wait, and the next saved change then picks the line up. A round where nothing got through does not take the next batch at once. The migration marks everything that exists as sent, so turning push on sends no old news.
- **Phone addresses:** the SNS address is made the first time a push goes to a phone and kept in `devices.sns_endpoint`. A phone SNS says is gone is deleted.
- **Forgetting a phone:** SNS keeps the phone's push address inside the one it made, so both go together: when an account is deleted, when access is removed, and when a member turns push off or signs out. It happens after our database has saved the change and never fails it. If SNS cannot be reached, the server's log names the address to delete by hand.
- **Tests:** `push.service.spec.ts` (the retry, one phone or a failed lookup not stopping the rest, at most 10 phones at a time), `push-words.spec.ts` (nine kinds, both languages) and `test/push.e2e-spec.ts` (with a pretend sender: once only, language, own action never, Android none, dead phone removed, failed then retried, older than 10 minutes not sent, parallel flushes, new win to members and visitors, hidden win not pushed, no push when not set up, a win's version stays 1).
- **Only iPhone for now.** Android needs Google's Firebase and its own application ([decision 0102](../../mobile/docs/decisions/0102-real-push-notifications-iphone-first.md)).

## When a push fails

Read the server's log. `Push round: …` counts what happened, and the line `SNS did not send a push. …` or `SNS made no phone address. …` gives the reason.

- `AuthorizationErrorException` means the server's role is not allowed to do that step. A test from the SNS console does not show this, because it uses the owner's own login. AWS documents only topics as something a permission can name ([Amazon SNS resource ARN format](https://docs.aws.amazon.com/sns/latest/dg/sns-using-identity-based-policies.html)), so which address SNS checks for a phone is not written down: read `app/…` or `endpoint/…` in the log line. Changing the permission needs the owner's yes ([decision 0110](../../mobile/docs/decisions/0110-real-push-in-preview-iphone-first.md), step 2).
- `TimeoutError` means SNS did not answer in time; the line is tried again.

