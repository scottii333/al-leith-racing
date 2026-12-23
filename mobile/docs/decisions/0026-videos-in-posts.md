# 0026 — Videos in posts

**State:** Partly replaced: playback by [0030](./0030-tap-to-play-videos.md), post contents updated by [0085](./0085-updates-with-photos-videos-and-a-feeling.md). First accepted (asked for by the owner, 2026-11-08)   **Date:** 2026-11-08

**In plain words:** a post can hold photos and videos together, and you swipe sideways between them. A video plays silently and on repeat while it is the one on screen, as on Instagram. We use Expo's own video player, `expo-video`.

## What we decided
- **Package:** `expo-video` (Expo's own player, version matched to our Expo SDK 58), added to `app.json` as a plugin. It has native code, so the app had to be rebuilt once (`npx expo run:ios`).
- **What a post holds:** each item is either a photo or a video (`PostMediaItem`). Small previews (a profile's Posts square, a notification) use the post's first photo, or a play mark when the post starts with a video. *Since 2026-12-16 updates are videos only and come from our server: `PostMediaItem` lives in `src/features/members/feed-post.ts` and holds a video only, and a profile's square shows the first video's still with a play mark.*
- **How a video plays (`src/components/ui/looping-video.tsx`):** silent, on repeat, only while it is the item showing and the screen is open. It pauses when swiped away or when the screen is left.
- **Reduce Motion:** a video never plays by itself; the phone's own play button is shown instead (WCAG 2.2, 2.2.2 Pause, Stop, Hide).
- **Sample data:** the sample posts stay photos only. We have no real race videos, and our copy is facts only, so we do not invent any. Videos appear once members post them through our server.

## Pros (what we gain)
- Expo's own, maintained player: no second video library, same release cycle as the rest of Expo.
- Plays on iPhone and Android with the phone's own video engine (smooth, saves battery).
- Only the video on screen plays, so the feed stays fast and does not use data in the background.

## Cons and risks (what it costs)
- A native rebuild was needed, and every developer and tester needs the new build.
- Videos are large. Our server must shrink them and give a still frame for previews before posting goes live (the planned video service).
- In the feed, a video further down the page can play while not yet scrolled into view if it is the first item of its post. To fix when real videos exist (play only when the post is on screen).

## Other options we turned down, and why
- **`expo-av`:** Expo's older player, replaced by `expo-video`.
- **`react-native-video`:** popular, but a second, non-Expo library to keep in step with Expo releases.

## Update (2026-11-09)

Updates are now videos only, and the sample updates use free-licence stock clips. See [0029](./0029-sample-video-updates.md).

## Update

Later (2026-11-09): videos no longer play by themselves; they play when tapped, with sound. See [0030](./0030-tap-to-play-videos.md).

## Reconsider when
Our server's video service is built (add still frames and play only when on screen), or members ask for sound in the feed.
