# Push messages to phones

**In plain words:** when something happens that makes a notification (a comment, a like, a win...), the server can also nudge the person's iPhone, so they see it on the lock screen. The notification saved in the database is always the true record; the push is only a courtesy and can fail without hurting anything. Why and the five steps: [decision 0110](../../mobile/docs/decisions/0110-real-push-in-preview-iphone-first.md).

**State (2026-12-22):** step 3a is built: the sender, and nothing uses it yet. Step 3b (the list of pushes still to send, and the trigger) comes next.

## The sender (`src/push/`)

| File | Job |
|---|---|
| `push-sender.ts` | The door `PushSender` (what the rest of the server may ask for), its fixed error words and `NoPushSender`, used when push is not set up |
| `sns-push-sender.ts` | The Amazon SNS copy: makes the address SNS uses for one phone, sends the words in the shape Apple reads, forgets an address |
| `push.module.ts` | Picks the copy: SNS when `PUSH_APNS_APPLICATION_ARN` is set, otherwise the one that does nothing |

- **Setting:** `PUSH_APNS_APPLICATION_ARN`, a public address (not a secret) of the Apple push application made by hand in SNS. SNS keeps Apple's key inside itself, so this code never sees it. It is set on the deployed preview server by the infra deploy (`infra/README.md`); on this computer it stays unset and nothing is sent.
- **Sending never breaks the request:** `send` answers `sent`, `dead` (SNS says the phone is gone: the app was removed) or `failed` (try again later), and never throws for a failed delivery. A push over Apple's 4096-byte limit is refused before it is sent.
- **What leaves the server:** a short title and body, and a few small facts (the kind and the id of the page to open). Never a person's comment text, and the phone's address is never put in a log or an error.
- **Phone address:** SNS gives one address per phone; asking again for the same phone gives the same one. It is made from the phone's own address and nothing about the person.
- **Tests:** `sns-push-sender.spec.ts` (with a pretend SNS: the exact commands, the shape of the push, dead and failed answers, the size limit, no token in an error), `push.module.spec.ts` (which copy is picked), and the setting's own checks in `src/config/env.spec.ts`.
- **Only iPhone for now.** Android needs Google's Firebase and its own application ([decision 0102](../../mobile/docs/decisions/0102-real-push-notifications-iphone-first.md)).
