# 0085 — An update holds photos or videos (up to 5) and an optional feeling

**State:** Accepted (owner's choice, 2026-12-19: the canvas is the plan). Built 2026-12-19, steps 1 to 4 (the Maestro result is told in [testing.md](../testing.md))   **Date:** 2026-12-19

**In plain words:** until now an update was a video and nothing else. The approved canvas shows New update with up to 5 photos or videos, a horse chosen from a menu, and a new "Feeling" (Happy, Excited, Proud, Thankful, Hopeful, Calm, Worried, Sad). This decision makes the app follow the canvas, and it is built: a trainer can post photos and videos, and everyone sees them. It replaces the "video only" part of rule R4 and of [0029](./0029-sample-video-updates.md).

## What we decided

- **Media:** 1 to 5 items, photos and videos mixed. A photo is JPEG, PNG or HEIC under 10 MB; a video is MP4 or MOV under 100 MB. The phone says so straight away; our server checks again.
- **Horse:** one of the trainer's own horses, optional, in the phone's own menu with "No horse" first.
- **Feeling:** optional, one of eight, in the phone's own menu with a small symbol per row and an x to take it back. The server keeps it as a short code (`happy`, `excited`, `proud`, `thankful`, `hopeful`, `calm`, `worried`, `sad`).
- **How a post travels:** for each file the app asks our server (`POST /updates/uploads`) for a short-lived link, then sends the file straight to a private S3 bucket with it, then asks for the update itself (`POST /updates`). Our server checks each file in S3 again: its own folder, used once, right type and size. The update is made only when every file arrived. A failure says "Could not post. Try again." and keeps the choices.
- **Order of work (all done, 2026-12-19):** 1) the screen, 2) database and server, 3) a private S3 bucket made by the owner, 4) connection, tests and the feed showing photos, the feeling and the words. An update with no horse says "posted an update." in notifications, without a horse's name.
- **Package added for this (2026-12-19):** `expo-file-system` (Expo's own module, version matched to SDK 58). It reads a file's size and sends it from the phone's storage straight to the signed link, so a long video never sits in memory; it is used only in `src/lib/upload-file.ts`. It has native code, so the development build is rebuilt after adding it.
- **Smaller files before sending:** the phone's picker saves photos at 80 % quality and, on iPhone, exports videos at most Full HD; Android keeps its own video size.
- **Changing and removing an update later (built in the app 2026-12-19, rules R25 and R26):** a "…" on a trainer's own update in the feed offers Edit update and Remove update (the update's own page has none). Edit update is a full screen with the same four fields filled in; Save sends new files exactly like posting and then the whole update in one call (`PATCH /updates/<id>`: horse, feeling, words and the full list of files, old ones by id, new ones by the name our server gave). Remove asks "Remove this update?" first, then `DELETE /updates/<id>`. A changed update says " · edited" after its time for everyone. The app was built against the agreed server contract while the server engineer built it in parallel; the two have not been tried together yet.
- **Words as the canvas (2026-12-19):** the button says "Add media" (owner's choice, 2026-12-19; the canvas said "Add photos or videos" and is updated to match). It keeps the 3-word button rule.
- **The feeling sits in the header (2026-12-19):** a card reads "Karl Burke is feeling [drawing] Proud" next to the photo of the trainer, as on the canvas, not under the photo.

## Pros

- One screen for every kind of update, as the canvas shows.
- The phone's own menus: nothing to build for scrolling, search or accessibility, and the look matches the system.
- Files go straight to storage and stream from the phone's disk, so a long video never sits in memory and our server carries no file.
- Smaller files upload faster, cost less to keep and load faster in the feed, with no visible loss.

## Cons and risks

- The canvas drew the feelings as a two-column card; the phone's menu is one column. It is the same eight choices.
- The 80 % quality and Full HD limit are set by the picker, not by us: Android may send a larger video, and the 100 MB limit still applies.
- A post sends one file after another, so a long video on a weak signal takes a while. The spinner shows until it ends.

## Other options we turned down, and why

- **Our own two-column feelings card:** more work, no system accessibility for free, and it would not match the phone's other menus ([0083](./0083-hybrid-ui-architecture.md)).
- **Sending files through our server:** it would carry every video and cost more for no gain.
- **Sending files at full size:** slower and dearer, for no visible gain.
- **Saving an edit as small changes (only what changed):** our server would need to compare every field, and a half-saved edit is harder to explain than a whole update saved or refused. The whole record in one call is simpler and cannot half-save.
- **Keeping chips for the horse:** works for 3 horses, not for a stable of 12 or more.

## Reconsider when

- The owner wants the card look on the feelings, or we have more than a dozen feelings.
