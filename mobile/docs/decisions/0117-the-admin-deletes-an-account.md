# 0117 — The system admin can delete a member's account for good, after typing their own password

**State:** Accepted (owner's choice, 2026-12-24: build it before the website's request page goes live). Server built 2026-12-24; the app's screen is still to build (issue [#205](https://github.com/scottii333/al-leith-racing/issues/205)).   **Date:** 2026-12-24   **Builds on:** [0066](./0066-account-deletion.md) (what is deleted and what stays) and [0097](./0097-how-an-account-is-deleted.md) (how the server does it)

**In plain words:** someone who cannot open the app can ask on the website to have their account deleted. Until now nobody could carry that out: Remove access only stops the person from getting in and keeps their data. Now the system admin can delete the account for good. The admin types their own password first.

## What we decided

- **One address:** `DELETE /members/:id/account`, the system admin only, no body, answer 204.
- **The same step as when a member deletes their own account** (decision 0097), so both ways delete and keep exactly the same things.
- **The admin's own password, typed in the last 5 minutes.** Otherwise 403 with the code `recent_sign_in_required`. A phone left unlocked is not enough to destroy someone's data.
- **Never the admin's own account here, nor another system admin's** (403), as with Remove access. An admin deletes their own account in Settings.
- **An account whose access was removed before can be deleted too.** That person may ask for it as well.
- **The admin record** gets the same `delete_account` line, with the admin as the one who did it. It holds no name or email of the person.
- **3 tries a minute** for each admin, so a stolen session cannot empty the stable.
- **A second try** answers 404: the account is gone, and no second line is written.

## Pros (what we gain)

- A request from the website can be carried out, which Google asks for and our privacy policy already offers.
- One way of deleting to test and keep right. No new package, no database change, no new AWS permission.

## Cons and risks (what it costs)

- It cannot be undone. A wrong tap on the wrong person would destroy their posts, so the screen names the person and asks for the password.
- Checking that the request really comes from the person stays the admin's work: a code sent to the account's email, before deleting (decision 0066).

## Other options we turned down, and why

- **Only a question, as Remove access has:** Remove access can be repaired by inviting again, and this cannot.
- **Changing what Remove access does:** blocking someone and deleting them are two different actions (decision 0066).
- **The developer deletes by hand in the database:** nothing would be written in the admin record, and deployed data is never changed by hand.

## Reconsider when

- There is more than one system admin and they want a second admin to confirm.
