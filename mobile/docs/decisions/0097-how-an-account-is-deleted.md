# 0097 — How a member's own account is deleted: password typed again, then one database step, then Cognito and the files

**State:** Accepted (lead's choice under the owner's standing go, 2026-12-20). Server and app built 2026-12-20 ([#205](https://github.com/scottii333/al-leith-racing/issues/205)); not tried on a phone yet. The website request page is built (2026-12-24); the system admin carries those requests out ([0117](./0117-the-admin-deletes-an-account.md)). It builds on [decision 0066](./0066-account-deletion.md), which says what is deleted and what stays.   **Date:** 2026-12-20

**In plain words:** `DELETE /me` deletes the signed-in member's own account, and nobody else's. The app first makes the member type their password again, so Amazon Cognito (not our server) checks it. Our server then only checks that the password was typed in the last 5 minutes. After that it erases the member's data in one database step, then deletes the Cognito account and the member's photo and video files.

## What we decided

- **One address:** `DELETE /me`, every role, no body, answer 204. The member comes from their own sign-in pass, never from the request, so nobody can delete another account this way. The admin's tools for other accounts (`DELETE /members/:id`, Remove access) are a different action and unchanged. Since 2026-12-24 the system admin can also delete another account for good, at an address of its own ([0117](./0117-the-admin-deletes-an-account.md)).
- **The password is checked by Cognito, and our server checks it was typed lately.** The app signs in again with the password through Cognito (the same sign-in as the Sign in screen). The new pass carries `auth_time`, the second the password was typed. Renewing a pass does not change it. Our server refuses with 403 and the code `recent_sign_in_required` when `auth_time` is missing, older than 5 minutes or in the future. So our server never sees a password (as in [decision 0090](./0090-change-password-in-the-app.md)), and a stolen phone that is still signed in cannot delete the account without the password.
- **The last system admin cannot delete their own account:** 409 with the code `last_system_admin`. The check locks every system admin account first, in the same order, so two admins deleting at the same moment cannot both pass it.
- **One database step (a transaction), all or nothing.** It erases: the member's updates (and their files' rows, likes, comments, views, notifications and reports, through the database's own chain), a trainer's updates about their horses, the member's comments, likes and views, their notifications and the ones about them, their phones, a trainer's race entries, horses and wins record. It then empties the profile row (below) and writes one admin record line, `delete_account`, with no details.
- **The profile row stays, empty,** because the admin record cannot be changed and points at it: name "Deleted account", an email and a sign-in id made from its own number (so they stay unique and the real email can be invited again), status "removed", no photo, no agreement to the rules, and a new `deleted_at` column that says "the member deleted it". A database rule says a deleted account is always a removed one, so every check that turns removed accounts away turns it away too. The Members list and a member's page leave deleted accounts out; the admin record shows them as "Deleted account".
- **Reports they filed stay,** pointing at the empty record, so a report about someone else's abuse is not lost because the person who sent it left. Reports about their updates and comments go with them; reports about the account itself stay (decision 0075).
- **Then, after the commit and never failing it:** the Cognito account is deleted (this also ends every pass; if that fails it is disabled and signed out everywhere instead, and the error line names the account to finish by hand), and the files (profile photo, horse photos, update videos, posters and photos) are erased from storage in batches (if that fails, the error line lists the files for the clean-up job, [#376](https://github.com/scottii333/al-leith-racing/issues/376)). Our database already refuses the person by then, so a failure here never leaves them signed in.
- **In the app,** Settings has a red Delete account row under Sign out. Its page lists what goes, asks for the password and has a red button. The app asks our server for the member's email (`GET /me`), signs in with it and the password on a second Cognito connection that keeps its pass only in memory, and sends that fresh pass to `DELETE /me`. So the pass kept on the phone is never replaced, and a wrong password changes nothing. On success the app goes to the public Home, signs out and forgets the member's saved lists.
- **A second try is safe.** The account is gone, so the old pass no longer works (401, "signed out"), and Cognito answering "no such user" counts as deleted. Nothing is deleted twice and no second admin record line is written.
- **A lost answer is read as done, in the app.** If the phone sends the removal and the answer never comes back, the account may be gone. The retry then gets a 401, because the old pass is turned away once the account is empty (the server cannot do better: it no longer knows who is asking, and answering 204 to an unknown pass would tell anyone that an account is gone). So for 10 minutes after a lost answer, the app reads a 401 on the retry as "deleted": it leaves for the public Home, shows the deleted message and signs out on the phone. A 401 at any other time is still "you were signed out".
- **A horse has one trainer, so no one else's work goes with it.** A horse is added by a trainer for themselves only, and nothing adds a second trainer to it, so every update, race and win on a member's horses is theirs. Deleting a member's horses therefore never deletes another trainer's work (a review asked about this on 2026-12-20). A test in `backend/test/horses.e2e-spec.ts` checks it. If a horse ever gets a second trainer, deleting an account must first hand the horse to that trainer, and this decision is to be updated in the same change.
- **Limit:** 3 tries a minute per member, so a wrong or old pass cannot be used to test passwords.
- **A guard in the tests:** a test lists every database column that points at an account. A new table that does so fails that test until account deletion handles it.

## Pros (what we gain)

- Meets Apple 5.1.1(v) and Google Play with no waiting and no help from the system admin.
- Our server never receives a password, so it cannot log or leak one.
- A failure in the middle never leaves a half-deleted account.
- No new package and no new AWS permission: the server's role already allows deleting a Cognito user and deleting files in the three storage folders (`mobile/docs/aws-setup.md`).

## Cons and risks (what it costs)

- The app signs in once more just before deleting, on a second connection, so a wrong password costs one of Cognito's counted tries.
- Files are erased after the commit, so a storage failure leaves some files behind until the clean-up job removes them. They are no longer reachable from any screen.
- The empty profile row, and the admin record's line, stay for good (no name, email or photo), as decision 0066 says.
- Other phones signed in as the same person are signed out when Cognito deletes the account, or at the latest when their pass runs out (the database refuses them at once).

## Other options we turned down, and why

- **Send the password to our server and check it there:** our server would hold a password in memory and would need a powerful Cognito permission for it.
- **No fresh-password check:** anyone holding an unlocked phone could delete the account.
- **Wait 30 days before deleting:** the owner chose "right away" (decision 0066).
- **Remove the profile row:** the admin record cannot be changed (a lock in the database) and points at it.
- **Delete Cognito first:** a failure then leaves a member with data but no way in; the database first keeps the order safe.

## Reconsider when

- Members delete their accounts by accident (add a waiting period).
- A storage failure leaves files behind often (move erasing to the clean-up job).
- The nightly clean-up ([0122](./0122-nightly-clean-up.md)) has deleted for a month without surprises: it can take over the files step.
