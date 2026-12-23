# 0079 — A role is fixed when the account is invited

**State:** Accepted (owner's choice, 2026-12-17). Built the same day: the app's Change role sheet and our server's `PATCH /members/<id>/role` are removed. Deleting an account, which this rests on, is not built yet (issue [#205](https://github.com/scottii333/al-leith-racing/issues/205)).

**Update 2026-12-23:** A member can now delete their own account (`DELETE /me`, [0097](./0097-how-an-account-is-deleted.md)). The system admin still cannot permanently delete someone else's account: `DELETE /members/<id>` only removes access. So the "Delete, then Invite again" fix below works only if the person deletes their own account first.

**In plain words:** nobody can change an account's role, not even the system admin. If an account was invited with the wrong role, the system admin deletes the account and invites the person again with the right role, using the same email.

## What we decided

1. **No role change.** Owners and trainers have different data and different screens. A trainer's updates, horses and races belong to their account (decision 0063), so an owner could not see or manage them, and the feed, Seen by, reports and notifications would point at an "owner" who posted.
2. **The fix for a wrong role is Delete, then Invite again.** Delete is the permanent action in [decision 0066](./0066-account-deletion.md); it also frees the email. Remove access (block) is not enough: it keeps the account and its email, so the person cannot be invited again.
3. **Until Delete is built (issue #205), a wrong role cannot be fixed** in the app. A developer can delete the account by hand on the server.
4. The rule stays on our server, not only in the app ([security](../security.md)): the address no longer exists, so every call answers "not found".

## What it costs

- A person invited with the wrong role loses what they added (a trainer's updates, horses and races; an owner's likes and comments). That is only a risk right after an invite, when there is little to lose.
- It needs Delete before the first store release, which Apple and Google ask for anyway.

## What we turned down

- **Change role only when the account has no trainer data.** Safer than free changes, but it still needs a rule for every kind of data that may be added later (photos, wins), and a mistake would break the feed.
- **Leaving Change role as it was.** It had no check at all, so a trainer with updates could be made an owner.
