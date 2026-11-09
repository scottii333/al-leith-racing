# 0030 — Update videos play only when tapped, with sound, and open full screen

**State:** Accepted (asked for and approved by the owner, 2026-11-09)   **Date:** 2026-11-09

**In plain words:** a trainer's update video never plays by itself. People see a still from the video with a big Play button. Tap Play to watch with sound, tap the video to pause, and tap ⤢ to watch it full screen, where the phone may turn sideways. Design preview: https://claude.ai/artifact/Dp2B9rws9tv2oDToV63ww5

## What we decided

- **Tap to play** (`src/components/ui/update-video.tsx`): a still (the clip's poster) and its length show first, and nothing downloads until Play is tapped. Tap the video to pause. It also pauses when swiped away, when the screen is left, or when another video starts: only one plays at a time.
- **Sound on** when Play is tapped, because the person chose to watch. The speaker button mutes it. On iPhone the sound plays even with the silent switch on, as in YouTube, because the video was started on purpose.
- **Full screen** with the phone's own player (play, pause, jump 10 seconds, drag, AirPlay, speed, Close). Our own buttons are used everywhere else, in the brand's style.
- **Turning sideways in full screen only:** phones stay upright in the app ([0010](./0010-tablet-rotation.md)), except while a video is full screen. Closing it puts the app upright again (`allowRotationForVideo` in `src/hooks/use-orientation-lock.ts`).
- **On the update's own page:** a bar to drag through the video (screen readers move 5 seconds at a time), one tap plays or pauses, and a double-tap likes it.
- **In the feed:** a tap on a playing video pauses it; a tap on a paused one opens the update.
- **Screen readers:** the video's buttons (Play, sound, full screen, the bar) are each reachable; the whole picture is not one big button that hides them. "Open update" is offered as an action.
- **Profiles:** a video's square shows its still and a play mark, not a dark square.
- The silent, looping player of [0026](./0026-videos-in-posts.md) is gone.

## Pros (what we gain)

- Owners' mobile data and battery are spent only on videos they choose to watch.
- "Seen by" (planned) will count people who really pressed Play, not people who scrolled past.
- Meets WCAG 2.2, 2.2.2 (Pause, Stop, Hide): nothing moves or plays until the person asks.

## Cons and risks (what it costs)

- One more tap than an Instagram-style feed.
- The still comes from the video's source (Mixkit for the samples). Our server must make a still for every video trainers upload.
- The double-tap like on a video waits about a third of a second before a single tap plays or pauses, so it can tell the two apart. Automatic screen tests tap too slowly to check the double-tap; it was checked by hand before ([0025](./0025-in-app-motion.md)) and should be tried on a phone again.

## Other options we turned down, and why

- **Play by itself, silently (as before):** uses data and battery without asking; the owner turned it down.
- **The phone's own controls everywhere:** they look like a generic system player inside our feed; the owner wants our own design.
- **Full screen locked sideways:** forces people to turn the phone even for upright videos. Letting them choose works for both.

## Reconsider when

Trainers upload their own videos (our server makes the stills, and "Seen by" starts counting plays), or people ask for videos to play by themselves on Wi-Fi.
