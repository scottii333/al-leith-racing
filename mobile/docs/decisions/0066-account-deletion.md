# 0066 — Account deletion: a member deletes their own account, right away

**State:** Accepted (owner's choice, 2026-12-15), server and app built 2026-12-20; the website request page built 2026-12-24, the system admin's Delete button is not (issue [#205](https://github.com/scottii333/al-leith-racing/issues/205)). Must be built before the first store release. Updated the same day by the owner: a trainer's horses and race entries are deleted too; then, how the server does it (an empty profile stays, the admin record copies no names or emails, and the server step waits for [#221](https://github.com/scottii333/al-leith-racing/issues/221)). **The server and the app's screen are built (2026-12-20, [decision 0097](./0097-how-an-account-is-deleted.md)); the website request page is built (2026-12-24, [what it does](../../../client/docs/delete-account-page.md)); still to build: the system admin's Delete button, without which a request from the website cannot be carried out in the app. Still to decide: how long a request may take, so the page gives no number yet.** **One part is built (2026-12-18, [#288](https://github.com/scottii333/al-leith-racing/issues/288)):** the admin record no longer copies names or emails.   **Date:** 2026-12-15

**In plain words:** a member can delete their own account in Settings. After they type their password, our server deletes it at once: their sign-in, their details, everything they posted, and a trainer's horses and race entries. The stable's public records (wins, results, the Team page) stay. A deleted account cannot be brought back; the system admin can invite the person again as a new account.

## Why

- **Apple:** "Apps submitted to the App Store that support account creation must also let people initiate deletion of their account within the app." Our accounts are invited by the system admin, which Apple's page does not cover, so we offer it anyway: it removes a reason to reject the app and gives people control of their data ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/)).
- **Apple, no support flow:** "Apps not operating in highly regulated industries should not require people to make a phone call, send an email, use a chat support flow, or go through other support flows."
- **Apple, disabling is not enough:** "only offering to temporarily deactivate or disable an account is insufficient."
- **Apple, posts go too:** content "that's shared with others, such as photos, videos, text posts, and reviews" is deleted with the account.
- **Google:** an in-app path and a web page where people can ask for deletion. Data kept "for legitimate reasons such as security, fraud prevention or regulatory compliance" must be explained, for example in the privacy policy ([Google](https://support.google.com/googleplay/android-developer/answer/13327111)).

## What we decided

### Three ways to delete

| Who | How |
|---|---|
| **The member, in the app** | Settings, "Delete account", at the bottom. The screen lists what will be deleted and what stays, and the member types their password to confirm. Our server deletes the account right away, signs it out on every phone and emails a confirmation. The system admin gets a notice; no approval is needed. |
| **Someone without the app, on the website** | A request form on the website. It reaches the system admin, who checks it is really that person (a code sent to the account's email), deletes the account in the admin tools and emails a confirmation. The page says how long it takes. |
| **The system admin** | Two different actions. **Block** stops the person from getting in and keeps their data, and can be undone: for an abusive member ([#195](https://github.com/scottii333/al-leith-racing/issues/195), [#206](https://github.com/scottii333/al-leith-racing/issues/206)). **Delete** is permanent: for a request from the website (server built 2026-12-24, [0117](./0117-the-admin-deletes-an-account.md)). |

The last system admin cannot delete their own account: they hand over to another system admin first, so the stable is never locked out.

### What is deleted and what stays

| Deleted | Stays |
|---|---|
| The sign-in (Cognito) | Everything in public content (decision [0063](./0063-public-content-and-app-accounts-apart.md)): wins, race results, race days, the Team page and the public horses |
| The profile's personal details: full name, email, profile photo. An empty record stays, with only its number and the word "deleted" (see "How the server does it") | The admin record's entries. They hold no name or email, only which account, so the screen shows "Deleted account" |
| The updates they posted, with their video and photo files in storage (not only the database rows), and everyone's likes, comments and views on them | A short record that an account was deleted, and when, with no name or email (security) |
| Their own comments, likes and views on other people's updates | Database backups, only until they expire. They are never restored for one person |
| A trainer's horses and race entries: they belong to the trainer's account (decision 0063). A new trainer adds their own, also the same horses, because the names are free again | |
| Their notifications, other people's notifications about what is deleted (so no link leads nowhere), and the push token (the phone's code for receiving notifications) | |

### How the server does it

- **The admin record can never be changed or erased.** A lock in the database keeps it honest: nobody can hide what they did. So the profile is not removed. It becomes an empty record (marked "deleted", with no name, email or photo), and the admin record's entries keep pointing at it.
- **The admin record stops copying names and emails.** It used to copy the email at an invite, the old and new name at a name correction, and the full name at a removal, so a deleted person's details would stay in it forever. **Built 2026-12-18 ([#288](https://github.com/scottii333/al-leith-racing/issues/288)):** it keeps only which account, plus the role an invite gave (not personal data). The screen shows the current name, or "Deleted account". Entries written before this day cannot be rewritten (the lock above) and are only in the development database, with test accounts. Our server never sends them: it sends only the role, report and race day facts of an entry, and reads each account's current name and email live (built the same day, #288).
- **All or nothing.** The server deletes everything else in one database step (a transaction), so a failure never leaves a half-deleted account.
- **Order.** Today each public win points at a trainer's horse in the app, so the database would refuse to delete that horse. The server step waits for [#221](https://github.com/scottii333/al-leith-racing/issues/221): public wins get their own horses (decision 0063).

### Getting a deleted account back

Not possible: deleting is final. If the person comes back, the system admin invites them again as a new, empty account, and they add their horses and race entries again. Their old updates, comments and likes do not come back. Backups are not a way back: restoring one would roll back everyone's data and bring back data the person asked us to delete.

### The privacy policy says

What is deleted, what stays and why, how long backups are kept, and how to ask for deletion on the website.

## Pros (what we gain)

- Meets Apple's and Google's rules before the first review.
- No work for the system admin in the usual case, and no waiting for the member.
- One clear meaning: Block can be undone, Delete cannot.
- The stable keeps its public records (wins, results, the Team page), because they never belonged to the account.
- Nothing is left without a trainer, so the system admin has nothing to reassign, and a new trainer can add the same horses.

## Cons and risks (what it costs)

- An accidental delete cannot be undone. The screen lists what will be lost and asks for the password, so it takes a clear decision.
- A trainer's videos disappear when they delete their account. Official records belong in public content, which the system admin manages ([#198](https://github.com/scottii333/al-leith-racing/issues/198)).
- Comments in other people's updates disappear with the person who wrote them.
- An empty profile record stays in the database for good, with no personal data, only so the admin record keeps pointing at something.
- When a trainer deletes their account, the owners no longer see that trainer's horses and upcoming race entries until a new trainer adds them.
- Work: the server, the Settings screen in English and Arabic, the admin's Delete action, the website form, the privacy policy words, and their tests. It touches sign-in and data, so it gets a security review before it is merged.

## Other options we turned down, and why

- **The system admin approves each deletion:** Apple says people should not have to go through a support flow, and it is slower for everyone.
- **Only disabling the account:** Apple says that is not enough.
- **A waiting period (for example 30 days to change one's mind):** a safety net, but the data stays after the person asked us to delete it, and every screen must handle a half-deleted account. The owner chose right away.
- **Unlocking the admin record to rewrite or blank old entries:** it weakens the lock that keeps the record honest, and would need its own security review.
- **Keeping a trainer's videos for the stable:** Apple says shared videos are deleted with the account.
- **Keeping a trainer's horses and race entries for the stable** (chosen first, changed by the owner the same day): they belong to the trainer's account (decision 0063), they would sit with no trainer until the system admin reassigned them, and a new trainer could not add the same horse while its name was taken.

## Reconsider when

- Members delete their accounts by accident: then add a waiting period.
- A law in a country where the app is offered asks to keep some data longer.
- The stable's content system ([#198](https://github.com/scottii333/al-leith-racing/issues/198)) holds official videos.
