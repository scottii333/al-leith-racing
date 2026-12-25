# 0060 — Inviting members: our server asks Cognito, with a role and no key

**State:** Accepted, built (owner's choice, 2026-12-15): the server, and the app's Invite screen, which asks to confirm the email before sending (issue #128). **Updated by [0063](./0063-public-content-and-app-accounts-apart.md):** an account is no longer linked to the public Team page, so Invite asks only full name, email and role: built on our server and in the app's Invite screen (PR #219). **Updated 2026-12-24 (issue #193):** the admin can send an invite again until the person's first sign-in (`POST /members/:id/invite`), with the same `RESEND` call and the same permission, at most once a minute for one person.   **Date:** 2026-12-15

**In plain words:** when the system admin invites someone in the app, the app sends the name, email and role to our server. Our server checks that the caller is the system admin, asks Cognito to make the sign-in account, saves the person in our database as "invited", writes the admin record, and only then has Cognito email the invite. The server reaches Cognito with AWS's official library and a borrowed one-hour permission (an IAM role), never a stored key.

## What we decided

- **The address is `POST /members`**, for the system admin only (rule R14), with the posting limit. It checks every box the app checks (full name with no initials, email, owner or trainer, rule R2; no place on the team since decision 0063).
- **The order is: make the account quietly, save, then email.** Cognito makes the account without emailing (`SUPPRESS`). Our database saves the profile and the admin record. Still inside that same save, Cognito emails the invite (`RESEND`). If anything fails, the save is undone and the Cognito account is deleted, so in almost every case nobody gets an email for an account that does not exist (the rare cases are under Cons).
- **The library is `@aws-sdk/client-cognito-identity-provider`** (AWS's official one, version 3.1190.0, 2026-12-14, Apache-2.0), only in `backend/`, never in the app.
- **AWS access is a role.** On the developer computer the server uses `AWS_PROFILE=alr-dev-api`, which borrows the role `alr-dev-api-local`. On AWS it gets its own role from ECS. The permission allows only five Cognito actions on one user pool ([aws-setup.md](../aws-setup.md), "IAM").
- **Deleting uses the Cognito id**, so a failed invite can only delete the account it made, never another one with the same email.
- **Each Cognito call stops after 10 seconds.** AWS's library waits for ever by default, and the email step runs while the database save is open.
- **An email is at most 128 characters**, Cognito's limit for an account name, so a longer one gets a clear refusal instead of "not available".

## Pros (what we gain)

- No AWS key in the app or in any file. A borrowed permission ends by itself after one hour.
- The server decides who may invite, as with every other change (the app is never trusted).
- Cognito keeps the passwords and sends the email with a temporary password, so we write no password or email code.
- A failed invite almost always leaves nothing behind: no half account, no stray email, no admin record for something that did not happen.

## Cons and risks (what it costs)

- One more package in the server (about 360 lines in the lock file, no known security problems).
- The invite makes two calls to Cognito and keeps the database save open while the email is sent. This is fine for a stable with tens of accounts.
- If deleting a failed account fails too, the Cognito account stays and blocks that email. The server logs its Cognito id so the developer can delete it.
- Rare cases that can still leave something behind: the email went out but the final save then failed, or the email step timed out after Cognito had already sent it (the person gets an invite for an account that was undone); or Cognito made the account but its answer was lost, so AWS's library retried and got "email already has an account" (the account stays with no profile and no log line). Issue #192 tracks finding and reusing such accounts.
- Inviting a removed person's email again is refused (409) until removal also blocks the Cognito account (issue #195).

## Other options we turned down, and why

- **The app calls Cognito itself:** inviting needs an AWS permission, and anything inside the app can be dug out by whoever downloads it.
- **Cognito emails at once, then we save:** if the save fails (for example the email already has an account), the person would get an invite for an account we then delete.
- **A stored AWS access key in `.env`:** it works until someone deletes it and can be copied. A role is the AWS standard (least privilege, short-lived access).

## Reconsider when

- Many invites go out at once (then send the emails in a queue).
- The admin needs to invite a removed person again (issue #195).
