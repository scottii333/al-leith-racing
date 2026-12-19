# 0022 — Use Expo's photo picker for profile and cover photos

**State:** Accepted (approved by the owner, 2026-11-07)   **Date:** 2026-11-07

**Superseded in part:** the cover photo part is replaced by [0038](./0038-account-is-settings.md) (2026-11-14): nobody changes a cover now. The picker stays for the profile photo and horse photos.

**In plain words:** members can change their own profile photo and cover photo. To let them choose a photo from their phone, the app uses `expo-image-picker`, the official photo picker from Expo. It opens the phone's own photo screen, so the app only ever sees the one photo the member picks.

## What we decided
- Add `expo-image-picker` with `npx expo install`.
- Use only the photo library (no camera, no microphone). `app.json` turns the camera and microphone permissions off, so the app never asks for them.
- Crop while choosing: square for the profile photo, wide (16:9) for the cover.
- Check the chosen photo on the phone (JPEG, PNG or HEIC, under 10 MB) in `src/lib/pick-photo.ts`, with tests. Our server will check again.

## Pros (what we gain)
- Official, kept up to date with each Expo release.
- The phone's own picker: familiar to people, and private (on new iPhones the app gets only the chosen photo, not the whole library).
- ~~Built-in cropping on both iPhone and Android.~~ Dropped on 2026-12-19, see the update below.

## Cons and risks (what it costs)
- It has native code, so the development build had to be rebuilt once.
- Cropping looks slightly different on iPhone and Android (each uses its own system screen).

## Other options we turned down, and why
- **A third-party picker or cropper:** more features, but another library to maintain and audit, against our "prefer Expo modules" rule.
- **Admin sets every photo:** simpler, but the owner wants members to manage their own photo, cover and bio.

## Reconsider when
Members need to take a photo with the camera in the app, or post videos (then camera and microphone permissions are needed, with their own wording in both languages).

## Update 2026-12-19: no crop step
Asking for the crop step makes iPhone open the old system picker (`UIImagePickerController`), which is slow to open and asks for access to the whole library. Without it iPhone opens the new picker (`PHPicker`): instant, private, no permission question. This is the picker New update already used. So profile and horse photos no longer have a crop screen: the whole photo is kept and drawn cut to its circle or square, centred, the same way every photo in the app is drawn. The owner chose speed over the crop screen.
