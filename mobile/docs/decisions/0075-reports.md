# 0075 — Members report an update, a comment or an account to the system admin

**State:** Accepted (owner's choices, 2026-12-15 and 2026-12-16, issue [#206](https://github.com/scottii333/al-leith-racing/issues/206)). Step 1, our server taking reports and telling the system admin, built 2026-12-16. Step 2, the admin's list of reports and closing one, built on our server 2026-12-16 (see "Admin part"); the app's Admin › Reports screen and the Report button were built afterwards (see "App part").   **Date:** 2026-12-16

**In plain words:** a member who sees something wrong (a post, a comment, or a person) can report it. They pick a reason, may add a short explanation, and send it. Every system admin gets a notification and later decides what to do: remove the post or comment, remove the person's access, or nothing. Nobody else is told, and the person reported never learns who reported them.

## Why we need it

Both app stores treat posts and comments as "content made by users", which comes with rules:

- **Apple, guideline 1.2** ([User-Generated Content](https://developer.apple.com/app-store/review/guidelines/#user-generated-content)) asks for "a mechanism to report offensive content and timely responses to concerns", and "the ability to block abusive users from the service". Comments are content, so they must be reportable too.
- **Google Play** ([User generated content](https://support.google.com/googleplay/android-developer/answer/9876937)): an app for invited members only "must provide in-app functionality to report content and users", with ongoing moderation.

The owner decided that the system admin removing a member's access covers Apple's "block abusive users from the service"; members do not block each other.

## What we decided

- **Who reports what** (checked by our server every time, never trusted from the app):
  - Owners: a trainer's update, someone else's comment, someone else's account.
  - Trainers: someone else's comment on their own update (a trainer sees only their own updates, rule R3), and someone else's account.
  - **The system admin does not report and cannot be reported.** They act on reports, so a report from them is refused (403). Their comments and their account answer "not found" (404), like something the member cannot see: a report about the admin would reach the very person it is about and show who sent it.
  - Nobody reports their own update, comment or account (refused with 403, like other "not yours" refusals).
  - An account that was invited but has not signed in yet can be reported like any other: the admin invited it, so it is already part of the service.
  - Something the member cannot see (another trainer's update, its comments, another trainer's account), something removed, or something that does not exist answers "not found" (404), like every other address. Our server looks for it first, so a report never reveals that it exists.
- **A report has a reason:** spam or advertising (`spam`); rude, abusive or hateful (`abuse`); false or misleading (`false`); something else (`other`). An explanation of up to 500 letters is optional, and required for "Something else". Spaces at the ends do not count.
- **Once while open:** the same person reporting the same thing again, while their report is still open, gets "Already reported" (409) from our server. The app shows that answer exactly like "Report sent" (decision 2026-12-20), so the reporter learns nothing extra, and there are no separate words for it. The database holds this rule (a unique index on open reports), so a double tap or two requests at once cannot make two.
- **Who is told:** every system admin gets a "new report" notification, saved in the same step as the report (all or nothing). Nobody else is told. The reported member is never told who reported them, and the reporter is not told the outcome: the answer is only the report's number.
- **Kept for the admin:** each report stays open until the admin closes it, saying who closed it, when, and what was done (Remove content, Remove access or No action).
- **When the reported thing is deleted for good** (a member deleting their account, rule R21), the reports about their updates and comments go with them, since nothing is left to act on. Reports about the account itself stay, because an empty account record stays ([decision 0066](./0066-account-deletion.md)).
- **Where it lives:** the `reports` table in the app's schema ([database.md](../database.md)), and `POST /reports`, `GET /reports`, `GET /reports/open-count` and `POST /reports/:id/close` on our server ([backend architecture](../../../backend/docs/architecture.md#the-addresses)).

## App part

Built 2026-12-16 (issue #206): the app's call to `POST /reports` with its checks, the sheet's words in English and Arabic, and the admin's "new report" notification, which opens the Account tab for now (`src/lib/api/reports.ts`, `src/lib/api/notifications.ts`, `src/features/notifications/server-notice-words.ts`, with tests). The Report choices on an update, a comment and a profile, and the sheet itself, came next and are built.

Report sheet, matched to the canvas 2026-12-20: the reason rows are 48 high and read as radio buttons; the lock note is 40 high; the title is one line and centred on the screen; Cancel and a sent report go back to the page under the sheet, or to the Updates feed when a link opened the sheet with nothing under it (`useBack`); a link that may not be reported says "Report" and "This cannot be reported."; and an already open report shows "Report sent" like a new one.

## Admin part

Built on our server 2026-12-16 (issue #206). Only the system admin reads and closes reports; anyone else gets "not allowed" (403), like every other admin tool.

- **The list** (`GET /reports`): open reports first, newest first, then closed ones, most recently closed first, a page at a time. Each shows the reason, the explanation, who reported it, and what it is about: for an update, its trainer and horse (an update has no words of its own); for a comment, its writer and words; for an account, the name, role and status. Each also says whether the update or comment is already hidden, and for a closed report what was done, by whom and when. A report whose update or comment was deleted for good is gone with it.
- **The number** (`GET /reports/open-count`): how many are open, counted up to 100, for a number on the Admin row.
- **Closing** (`POST /reports/:id/close`), with one of three actions:
  - **Remove content:** hides the update or comment, exactly as the admin's own Remove does (it can be brought back). Not for a report about an account.
  - **Remove access:** removes the access of the account reported, or of the update's trainer or the comment's writer, exactly as Remove access on the Members screen does. Never a system admin's account. For an update, that is the update's trainer (`trainerId`): today the person who posted (`postedBy`) is always that trainer, so this is to look at again if an admin ever posts for a trainer.
  - **No action:** nothing changes.
- **One report closes the others about the same thing.** When the admin closes a report, every other open report about the same update, comment or account closes with it, with the same action. The admin decides once, and does not see the same thing again in the open list. A new report made after that is a new decision.
- **All or nothing, and written down:** the action, the closing and one admin record line per closed report (`close_report`, with the kind and the action) are saved in one step. Something already hidden or already removed counts as done, so the admin can close a report about something they removed before reading it. Closing a report that is already closed answers 409, also when two closes arrive at once.
- **Nobody is told.** No notification goes to the reporter or to the member reported. Who reported reaches only the system admin.

## Pros

- Meets what Apple and Google ask for, for content and for people.
- One address and one table for every kind of report, so the admin has one list to work through.
- Every rule is checked by our server and, where it can be, by the database too.
- Reporters stay anonymous to the person reported, so people are not afraid to report.

## Cons and risks

- The admin must actually read reports: Apple asks for "timely responses". Until push messages are sent, the admin sees new reports only in the app's notifications.
- Someone could report many things to annoy the admin. The posting limit (20 a minute) and "once while open" keep it small; the admin can remove access for abuse of reports too.
- A report about an account cannot be made for a removed account, since it is already out of the service.
- Members cannot report the system admin in the app, since the admin is the one who handles reports. Our server tells the app who wrote each comment (its role), so the app does not offer "Report comment" on the admin's comment.
- **Remove access does not hide what the person already wrote.** Their earlier comments, likes and updates stay as they were (Block "keeps their data", decision 0066, and can be undone); they can no longer sign in, post, or be picked as a trainer. To hide something, the admin uses Remove content, which is its own choice in the same report. Checked on 2026-12-20 (security audit S-08): our server's lists work this way today, so the rule is written down, not changed. If the owner wants a blocked person's words hidden too, it is one change in each list and count (comments, replies, likes, and the numbers beside them).
- Reporting does not need the community rules to be agreed first (unlike posting a comment), because it is a safety path and must stay open to anyone who feels unsafe.

## Other options we turned down, and why

- **Members block each other:** extra screens and rules, and Apple's wording is met by the admin removing access. The owner chose no personal block.
- **Only reporting posts, not comments or accounts:** Apple counts comments as content, and Google asks for reporting users too.
- **Telling the reporter the outcome:** more messages to write and translate, and it can reveal what happened to someone else's account. The owner chose to tell nobody.
- **No reason, only a free text box:** harder for the admin to sort, and empty reports would be easy to send.

## Reconsider when

There are many reports a week (then the admin may need filters or a second moderator), or the stores ask for automatic filtering of content before it is posted.
