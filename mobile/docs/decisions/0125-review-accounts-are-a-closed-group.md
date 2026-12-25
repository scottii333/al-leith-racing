# 0125 — The stores' review accounts are a closed group

**State:** Accepted (asked for in issue #523), built   **Date:** 2026-12-24

**In plain words:** Apple and Google try the real app with accounts we make for them. Those accounts see only each other's posts, and the members never see anything of theirs. The switch is in the invite, and nobody can change it later.

## What we decided

- **A mark on the account,** `profiles.is_review`, off by default. The system admin turns on "Review account" while inviting. It is written in the admin record and shown in Members.
- **Fixed, like the role** ([0079](./0079-role-is-fixed-at-the-invite.md)). No address changes it and the database refuses a change. A wrong one is fixed by deleting the account and inviting again. "Send invite again" keeps the mark, and its line in the admin record says so.
- **One rule for every query,** `backend/src/auth/member-visibility.ts`: a person is shown a thing only when its maker has the same mark. Notifications are written in one place that keeps the same rule.
- **A test asks every address** as a member and as a review account. A new address fails it until it keeps the two apart.
- **The system admin sees both groups.** Review accounts do not see the admin's likes, comments or name, and their reports do not ring the admin's bell.
- **Each group has its own horse names,** so a refused name never tells one group about the other. A review account's horse link ends in `-r1`.
- **Public pages and public news** stay the same for everyone.

## Pros (what we gain)

- The stores can check every update of the app for years, and no member's private post is shown to them.
- The members never see test posts. No cost, no new service.

## Cons and risks (what it costs)

- The owner must turn the switch on. The question before sending and the label in Members show it.
- Each query that reads members' things asks one more small question of the database (a look-up by the account's own id).
- The admin's own feed and numbers include the reviewers' posts.

## Other options we turned down, and why

- **A list of review emails in the server's settings:** easy to forget when an account is made again, and not in the admin record.
- **A switch on the member's page:** a member could be moved by mistake, with everything they posted.
- **Rules inside the database (row-level security):** strong, but every query would need the signed-in person in the database session; a large change for two accounts.
- **A separate server for reviewers:** the stores must test the app that ships ([0100](./0100-sample-data-only-in-preview.md)).

## Reconsider when

- A third group of people needs its own space.
- The admin wants a filter that hides the review accounts.
