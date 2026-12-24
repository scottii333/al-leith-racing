# 0123 — A photo or video leaves the phone without the place where it was taken

**State:** Accepted, built   **Date:** 2026-12-24   **Builds on:** [0085](./0085-updates-with-photos-videos-and-a-feeling.md) (photos and videos in updates)

**In plain words:** a phone writes notes inside each photo and video: the time, the camera, and often the exact place on the map. Members see each other's photos, so a photo taken at home could tell where home is. The app now takes the place out of its own copy, on the phone, just before the file is sent. The original in the phone's library stays as it is.

## What we decided

- **One spot for everything:** `uploadFile()` in `src/lib/upload-file.ts` is the only way a file leaves the app (updates, profile, horse, trainer and win photos), so the place is taken out there.
- **How:** `src/lib/place/` finds the notes in a JPEG, PNG, HEIC, MP4 or MOV and writes zeros over them. The file keeps its length, and the picture and sound are not touched. In a JPEG or PNG only the place goes, because the notes also say which side is up; in a HEIC or a video all notes go.
- **A file the app cannot read this way is not sent.** The member sees the usual "Try again" message.
- **What the phone's picker already does:** on iPhone a JPEG or PNG is written again without its place, but a HEIC (the normal iPhone photo) comes as it is, and a video keeps its place when it is made smaller. On Android a photo is written again with its notes copied over, and a video comes as it is; Android 10 and newer usually hide the place first.

## Pros (what we gain)

- Photos and videos are both covered, on both phones, with no new package, no new app build and no AWS cost.
- Our storage never receives the place, so no old copy of it has to be cleaned up.
- Fast: only the small notes are read, never the whole video.

## Cons and risks (what it costs)

- About 200 lines of our own that know how these files are built. The tests use real files of each kind.
- It knows the notes of these five kinds, not every way a special camera may write a position. A new kind of file needs its own lines first.
- Our server does not check it.

## Other options we turned down, and why

- **Ask the iPhone for a JPEG instead of a HEIC** (`preferredAssetRepresentationMode: Compatible`): it does nothing for videos and may convert one twice, and a JPEG is bigger (3.9 MB instead of 2.8 MB for one 12-megapixel photo), so the photos of newer cameras could pass our 10 MB limit.
- **Take it out on our server:** files go straight from the phone to storage, so it needs a new AWS part (a small Lambda with a video tool), about 0.10 US dollars for 1,000 files plus one to two days of work, and the place would sit in storage for a while. A good second wall later.
- **Change the picker's own iPhone code:** needs a patch to keep up with every Expo release and a new store build, and does nothing for Android.

## Reconsider when

We accept a new kind of file, the website or another app starts to send files, or Expo's picker takes the place out itself.
