# 0066 — Account deletion: a member deletes their own account, right away

**State:** Accepted (owner's choice, 2026-12-15), not built (issue [#205](https://github.com/scottii333/al-leith-racing/issues/205)). Must be built before the first store release.   **Date:** 2026-12-15

**In plain words:** a member can delete their own account in Settings. After they type their password, our server deletes it at once: their sign-in, their details and everything they posted. The stable's records stay. A deleted account cannot be brought back; the system admin can invite the person again as a new account.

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
| **The member, in the app** | Settings, "Delete my account", at the bottom. The screen lists what will be deleted and what stays, and the member types their password to confirm. Our server deletes the account right away, signs it out on every phone and emails a confirmation. The system admin gets a notice; no approval is needed. |
| **Someone without the app, on the website** | A request form on the website. It reaches the system admin, who checks it is really that person (a code sent to the account's email), deletes the account in the admin tools and emails a confirmation. The page says how long it takes. |
| **The system admin** | Two different actions. **Block** stops the person from getting in and keeps their data, and can be undone: for an abusive member ([#195](https://github.com/scottii333/al-leith-racing/issues/195), [#206](https://github.com/scottii333/al-leith-racing/issues/206)). **Delete** is permanent: for a request from the website. |

The last system admin cannot delete their own account: they hand over to another system admin first, so the stable is never locked out.

### What is deleted and what stays

| Deleted | Stays |
|---|---|
| The sign-in (Cognito) | Everything in public content (decision [0063](./0063-public-content-and-app-accounts-apart.md)): wins, race results, race days, the Team page and the public horses |
| The profile: full name, email, role, profile photo | The horses and race entries a trainer added in the app. They are the stable's records, not personal data: they show no trainer until the system admin assigns another one |
| The updates they posted, with their video and photo files in storage, not only the database rows | The admin record's entries, with the person's name and email replaced by "Deleted account" |
| Their comments, likes and views ("Seen by"), also on other people's updates | A short record that an account was deleted, and when, with no name or email (security) |
| Their notifications and the push token (the phone's code for receiving notifications) | Database backups, only until they expire. They are never restored for one person |

### Getting a deleted account back

Not possible: deleting is final. If the person comes back, the system admin invites them again as a new, empty account and can assign the stable's horses to them again. Their old updates, comments and likes do not come back. Backups are not a way back: restoring one would roll back everyone's data and bring back data the person asked us to delete.

### The privacy policy says

What is deleted, what stays and why, how long backups are kept, and how to ask for deletion on the website.

## Pros (what we gain)

- Meets Apple's and Google's rules before the first review.
- No work for the system admin in the usual case, and no waiting for the member.
- One clear meaning: Block can be undone, Delete cannot.
- The stable keeps its records (wins, results, horses, race entries), because they never belonged to the account.

## Cons and risks (what it costs)

- An accidental delete cannot be undone. The screen lists what will be lost and asks for the password, so it takes a clear decision.
- A trainer's videos disappear when they delete their account. Official records belong in public content, which the system admin manages ([#198](https://github.com/scottii333/al-leith-racing/issues/198)).
- Comments in other people's updates disappear with the person who wrote them.
- Work: the server, the Settings screen in English and Arabic, the admin's Delete action, the website form, the privacy policy words, and their tests. It touches sign-in and data, so it gets a security review before it is merged.

## Other options we turned down, and why

- **The system admin approves each deletion:** Apple says people should not have to go through a support flow, and it is slower for everyone.
- **Only disabling the account:** Apple says that is not enough.
- **A waiting period (for example 30 days to change one's mind):** a safety net, but the data stays after the person asked us to delete it, and every screen must handle a half-deleted account. The owner chose right away.
- **Keeping a trainer's videos for the stable:** Apple says shared videos are deleted with the account.
- **Deleting the horses and race entries too:** the owners would lose stable records that are not personal data.

## Reconsider when

- Members delete their accounts by accident: then add a waiting period.
- A law in a country where the app is offered asks to keep some data longer.
- The stable's content system ([#198](https://github.com/scottii333/al-leith-racing/issues/198)) holds official videos.
