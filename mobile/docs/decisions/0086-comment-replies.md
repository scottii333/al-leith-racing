# 0086 — Replies to comments: one level only

**State:** Accepted (owner's choice, 2026-12-19). Server built; app planned.   **Date:** 2026-12-19

**In plain words:** a member can reply to a comment on an update. A reply is a comment under a comment, and that is as deep as it goes: nobody replies to a reply. Removing a comment removes its replies with it, and bringing it back brings them back. The person whose comment was answered gets a notification.

## What we decided

- **One level.** A reply points at a top-level comment of the same update. A reply to a reply is refused by the server (400) and, as a second wall, by the database.
- **Same as a comment, everywhere else.** The words are trimmed, 1 to 500 characters. The same rate limit and the same community rules apply. The same people may reply: every member who can see the update. A reply is edited only by its writer, removed by its writer or the system admin, reported like a comment, and restored by the system admin. Comments have no likes, so replies have none either.
- **Removing a comment hides its replies.** Nothing is changed on the replies themselves: every read asks that the comment above is not removed. So the replies disappear from the list, the counts, edit, remove and report, and they come back by themselves when the admin restores the comment. A reply removed on its own before stays removed. The admin record has one line for the comment, not one per reply.
- **The number on an update counts replies too.** The app says "View all N comments" with one number, so N is every comment and every reply that is shown. A reply under a removed comment is not counted.
- **A reply tells the writer of the comment it answers** (a new notification kind, `newReply`, which points at the update). Never the person who replied (R10), and nobody if the writer's account was removed. The trainer who posted the update is not told about replies: they are told about each new comment, which is the start of a conversation. The words of the notice come from the app later.
- **Reading.** `GET /updates/:id/comments` still lists top-level comments, oldest first, 20 a page, each with `replyCount`. `GET /updates/:id/comments/:commentId/replies` lists that comment's replies, oldest first, paged the same way. A reply has no replies, so asking for them answers "not found".

## How the database holds it

- `update_comments.parent_id`: empty for a top-level comment, the parent's id for a reply. Deleting a comment for good (account deletion, R21) deletes its replies.
- One key links a reply to its parent by three values together: the parent's id, the same update, and "the parent is not itself a reply". Two columns the database works out by itself (`is_reply`, `parent_is_reply`) make the third value, so a reply to a reply has no parent to match and is refused, as is a parent from another update. No trigger is needed.
- A new index lists the replies of one comment in order. The existing index still serves the top-level list.
- `notifications.kind` accepts `newReply`, which needs an update and nothing else, like `newComment`.

## Pros

- Conversations without a deep tree to show on a small screen: the sheet shows a comment, then its replies, and nothing nests further.
- The one-level rule is held by the database, not only by the server.
- Removing and restoring a comment needs no extra step for its replies, and no reply is lost by mistake.
- Every rule for comments (words, limits, reporting, removal) already works for replies.

## Cons and risks

- A reply cannot answer a reply, so someone answering a reply writes a new reply under the same comment; the app can put the person's name at the start of the words (it is just text).
- A comment's replies are counted with two small sub-queries per comment and one per update; fine for a few dozen members, to be watched if the lists grow.
- The notification opens the update, not the exact comment, because it carries no comment id yet. Adding one later is a small migration.
- The trainer who posted is not told about replies. If the owner wants it, the server adds the same notice as for a comment (not when they are the writer being answered, so nobody gets two).

## Other options we turned down, and why

- **Replies at any depth:** a tree is hard to read on a phone and needs recursive queries; the owner chose one level.
- **Mark the replies removed when the comment is removed:** it loses which replies were removed on their own, so a restore would bring back too many, and it writes many rows for one removal.
- **A separate replies table:** doubles every rule (words, reports, removal, restore, the admin record) for the same thing.
- **A trigger to refuse a reply to a reply:** works, but a key is plainer, cannot be switched off by accident, and is checked by the same test as every other limit.
- **Count only top-level comments:** the header would say fewer comments than the sheet shows.
