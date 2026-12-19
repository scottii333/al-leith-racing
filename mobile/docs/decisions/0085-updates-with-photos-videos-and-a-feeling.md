# 0085 — An update holds photos or videos (up to 5) and an optional feeling

**State:** Accepted (owner's choice, 2026-12-19: the canvas is the plan)   **Date:** 2026-12-19

**In plain words:** until now an update was a video and nothing else. The approved canvas shows New update with up to 5 photos or videos, a horse chosen from a menu, and a new "Feeling" (Happy, Excited, Proud, Thankful, Hopeful, Calm, Worried, Sad). This decision makes the app follow the canvas. It replaces the "video only" part of rule R4 and of [0029](./0029-sample-video-updates.md).

## What we decided

- **Media:** 1 to 5 items, photos and videos mixed. A photo is JPEG, PNG or HEIC under 10 MB; a video is MP4 or MOV under 100 MB. The phone says so straight away; our server will check again.
- **Horse:** one of the trainer's own horses, optional, in the phone's own menu with "No horse" first.
- **Feeling:** optional, one of eight, in the phone's own menu with a small symbol per row and an x to take it back. The server will keep it as a short code (`happy`, `excited`, `proud`, `thankful`, `hopeful`, `calm`, `worried`, `sad`).
- **Order of work (small steps):** 1) the screen (done in this change), 2) database and server (create, upload link, edit), 3) a private S3 bucket made by the owner, 4) connect them, test and security review. Until step 4 Post sends nothing and the feed still shows videos only.
- **One small change from the canvas:** the button says "Add media", because our rule allows at most 3 words in a button.

## Pros

- One screen for every kind of update, as the canvas shows.
- The phone's own menus: nothing to build for scrolling, search or accessibility, and the look matches the system.

## Cons and risks

- The canvas drew the feelings as a two-column card; the phone's menu is one column. It is the same eight choices.
- Photos in the feed and on the update's page come with step 4; until then a trainer cannot post.

## Other options we turned down, and why

- **Our own two-column feelings card:** more work, no system accessibility for free, and it would not match the phone's other menus ([0083](./0083-hybrid-ui-architecture.md)).
- **Keeping chips for the horse:** works for 3 horses, not for a stable of 12 or more.

## Reconsider when

- The owner wants the card look on the feelings, or we have more than a dozen feelings.
