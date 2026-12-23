# 0089 — One photo for a horse and one for each member

**State:** Accepted (owner's choice, 2026-12-19). Server and app built 2026-12-19.   **Date:** 2026-12-19

**In plain words:** a horse gets one photo, set by the trainer who added the horse. Every signed-in member (trainer, owner, system admin) gets one photo of their own, which they change themselves. The photo is not sent through our server: the phone asks our server for a short-lived upload link, sends the picture straight to the private file storage (S3), then tells our server "keep this one". Our server first checks that the file really is there, is a photo and is not too big. This is the same way an update's photos already travel (decision 0085), so there is one way to do it, not two.

A photo the system admin sets for a member when inviting them is a later step (issue #199) and is not part of this decision.

## What we decided

- **One photo each, and a new one replaces the old one.** A horse has at most one photo; so does a member. Taking it away is a separate action.
- **Photos only:** JPEG, PNG or HEIC, up to 10 MB, the same types and limit as the photos of an update. A video is refused.
- **Three steps, the same for a horse and a member:**
  1. The app asks for an upload link (it says the picture's type and size). Our server makes the file's name itself, inside a folder named after the horse or the member (`horses/<horse id>/<random>.jpg`, `profiles/<member id>/<random>.png`), and answers with a link that works for 15 minutes, only for that exact name, type and size.
  2. The app sends the picture to that link. Our server is not involved.
  3. The app tells our server the file's name. Our server asks S3 what is really there (type and size), reads the first 16 bytes of the file to see that it really is that kind of file (a JPEG, PNG, HEIC, MP4 or QuickTime, not a document with a renamed ending), and only then saves the name. A name from another folder, a file that never arrived, the wrong type or a file over 10 MB is refused with 400.
- **Who may do what.**
  - A horse's photo: only the trainer who added the horse (the same person who edits it, issue #285). A second trainer of the horse, owners and the system admin get 403; a trainer who does not train the horse gets 404, as if it did not exist (R3). A removed horse is 404 for everyone.
  - A member's photo: only their own, whatever their role. There is no id in the address, so nobody can change another member's photo.
- **The community rules first.** Asking for a link and attaching carry the same "agree to the community rules" check as other posts (decision 0076), because other members will see the picture. Taking a photo away does not. All three have the 20 a minute limit of other writes.
- **Reading shows a link, never the file's name.** Wherever a horse or a person is shown, the answer has `photoUrl`: a link that works for one hour, or `null` when there is no photo. The stored file name (`photoKey`) is never sent. The links are made on the server without calling AWS (it is only a signature), so a list of many horses stays fast. If a link cannot be made, that one photo is `null` and the rest of the answer still arrives.
- **The database repeats the rule.** `photo_key` already existed on `horses` and `profiles`; this change adds a check to each (`horses_photo_key`, `profiles_photo_key`): the name must start with the row's own folder (`horses/<its id>/`, `profiles/<its id>/`), end in `.jpg`, `.png` or `.heic`, and be at most 200 characters. So a picture can never be pointed at another horse's or another member's folder, even if a bug got past our server. Migration `20261219104618_horse_and_profile_photos`. Existing rows are empty, so the check changes nothing already stored.

## Addresses

| Address | Who | What it does |
|---|---|---|
| `POST /horses/:id/photo/upload` | The trainer who added the horse | Body `{ contentType, bytes }`. Answers 201 `{ key, uploadUrl, headers, expiresInSeconds }` |
| `PUT /horses/:id/photo` | The same trainer | Body `{ key }`. Keeps the photo (replacing any earlier one) and answers 200 with the horse, as `PATCH /horses/:id` does |
| `DELETE /horses/:id/photo` | The same trainer | Takes the photo away. Answers 204 |
| `POST /me/photo/upload` | Every member | Same body and answer as for a horse, folder `profiles/<own id>/` |
| `PUT /me/photo` | Every member | Body `{ key }`. Answers 200 with the same answer as `GET /me` |
| `DELETE /me/photo` | Every member | Answers 204 |

The owner's note named `/profiles/me/photo`. The member's own account is already at `/me` in our API (`GET /me`, `POST /me/community-rules`), so the photo addresses sit beside it at `/me/photo`.

Where `photoUrl` now appears: a horse and its trainers (`GET /horses`, `GET /horses/:slug`, the answers of `POST`/`PATCH /horses`), `GET /me`, the trainer of each update, the author of each comment and reply, the people in "Liked by" and "Seen by", the admin's `GET /members` and `GET /members/:id`, and `GET /trainer-accounts`. Not yet on notifications, reports and the admin record (they show a name only): the app can ask for them when those screens get avatars.

## Pros (what we gain)

- One way to upload for the whole app: the same link, checks and fake storage in tests as an update's photos, so there is less to learn and less to get wrong.
- The big file never passes through our server, so a slow phone connection costs nothing there.
- The folder is named after the owner, so a rule in the server and a rule in the database both keep a picture where it belongs.
- Private storage: nobody can open a photo without a link our server made, and every link ends by itself.

## Cons and risks (what it costs)

- **Old files stay in storage.** Replacing or removing a photo only changes the name we keep; the old file stays in S3. Nothing shows it, and a clean-up job (issue #376) will remove files nothing points to. Until then it costs a few cents per GB.
- **No resizing yet.** A 10 MB photo is sent to every phone that shows it. A small job that makes thumbnails (a Lambda function, issue #375) will fix that; the stored name and the link stay the same, so the app does not change when it arrives.
- **A member's photo link changes every hour.** The app must not keep a link for later; it asks again, as it does for an update's videos.
- **A trainer who asks for a link and never attaches it** leaves an unused file. The bucket's clean-up rule only removes half-sent uploads; issue #376 covers whole ones.
- **A real S3 policy change is needed** before the real upload works for these two folders: the server's permission lists only `updates/` today (`mobile/docs/aws-setup.md`, "Allow the media policy to use horses/ and profiles/"). Tests use the fake storage, so they do not need it.

## Other options we turned down, and why

- **The phone sends the photo to our server, which sends it to S3:** the server would carry every byte, slow phones would hold server connections open, and it needs a bigger body limit. The link way avoids all three.
- **Reuse the update's address (`POST /updates/uploads`) for these photos:** it is for trainers only and files go under the trainer's folder; a horse's photo must go under the horse's folder, and an owner needs one too.
- **A separate `photos` table with many photos per horse:** not asked for (one photo each). The existing `photo_key` column is enough and easy to widen later.
- **Resize on upload with a function (issue #375):** better for phones, but a new piece of AWS to build and run. Postponed until the app shows these photos.
- **Delete the old file at once when a photo is replaced:** it needs another permission and a second AWS call inside the request; if it failed, the answer would be confusing. Removal waits for the clean-up job, which does it safely and for every kind of file.
- **Let the system admin set any horse's photo:** not asked for; owners and the admin only read (R9, R28 follow the same line).

## Reconsider when

- The app shows many photos in lists and phones feel slow: add the thumbnail job (issue #375).
- Storage grows with unused files: build the clean-up job (issue #376).
- The owner wants more than one photo for a horse (a gallery): a new table with a position, like an update's files.
