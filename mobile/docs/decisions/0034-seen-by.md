# 0034 — "Seen by": a trainer sees which members watched each update

**State:** Accepted (owner's preview approved, 2026-11-09); kept on our server since 2026-12-16   **Date:** 2026-11-12

**In plain words:** under each of their own updates, a trainer sees "Seen by 2 members" with the members' initials. Tapping it opens a list of who watched and how long ago, newest first. Only the trainer who posted the update sees this; owners and other trainers do not. Preview: https://claude.ai/artifact/LQPjd43qYSqJbwNg57neay (trainer screens 1 and 2).

## What we decided
- **What counts as a view:** an owner or the system admin pressing **Play** on the update's video (in the feed, on its page or in full screen). The trainer's own plays do not count. Each person counts once; watching again moves them to the top with the new time.
- **Who is who:** the account's id from the checked sign-in pass (`sub`), added to the session in `src/lib/auth/claims.ts`. The id is not secret: it only tells our own screens apart. A pass without an id is not counted.
- **Who sees it:** only the trainer who posted the update. The row is hidden for everyone else, and the "Seen by" sheet checks again, because its address can be opened directly.
- **Words:** "Seen by 1 member", "Seen by 3 members" (Arabic plural forms included), "No one has watched yet". The sheet's title is the count, as in the preview.
- **Until our server exists**, views are kept on this phone while the app is open (`src/lib/data/update-views.ts`, with tests), as likes and comments are. So today a trainer only sees views made on the same phone, for example after an owner signs out and the trainer signs in. Our server will save every view, check who may read them, and send new ones live (AppSync Events, [0008](./0008-realtime.md), [0035](./0035-aws-only.md)).

## Update 2026-12-16: views are kept on our server (issue #156)

- An owner's or the admin's Play is sent to our server (`POST /updates/<id>/views`); a trainer's is never sent, and our server would not count it either. Our server keeps one row per person per update and moves the time when they watch again.
- Only the trainer who posted asks who watched (`GET /updates/<id>/views`: each viewer's account id, full name and last time, newest first); our server refuses everyone else, the admin included. In the feed the app asks only for the updates on screen.
- Views are now shared between phones and kept after the app closes. A new view shows after a refresh; live updates are still planned ([0008](./0008-realtime.md)).
- The owners' "Unseen" filter now uses our server too: each update says whether this person watched it (`seenByMe`, the owner's choice on 2026-12-16), so it holds across days and phones.

## Update 2026-12-24: it stays, and the privacy policy says so

On 2026-12-20 the owner chose to remove "Seen by", because the new privacy policy did not mention it. On 2026-12-24 the owner chose to keep it. The policy now says that a play is kept with the person's name and the time, and that only the trainer who posted sees it ([#520](https://github.com/scottii333/al-leith-racing/issues/520)).

## Pros (what we gain)
- Trainers know their updates reach the owners, as the owner asked.
- The same view list will drive the owners' "Only unseen updates" filter.

## Cons and risks (what it costs)
- Owners' names are shown to the trainer. The owner asked for this, and the privacy policy tells members (since 2026-12-24).
- Views are lost when the app closes, and are not shared between phones, until our server stores them.
- A view means "pressed Play", not "watched to the end". Counting full watches needs the server and is not asked for.

## Other options we turned down, and why
- **Count a view when the update scrolls into sight:** videos never play by themselves ([0030](./0030-tap-to-play-videos.md)), so being on screen does not mean watched.
- **Show "Seen by" to everyone:** the preview says only the trainer who posted sees it.

## Reconsider when
Our server stores views (then they are shared, saved and live), or the owner wants "watched to the end".
