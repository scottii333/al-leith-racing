# 0025 — How things move inside the app

**State:** Accepted (chosen by the owner, 2026-11-07)   **Date:** 2026-11-07

**In plain words:** how pages, sheets, questions and buttons move. Opening a horse: on iPhone the photo grows into the page (iPhone's own "zoom"); on Android the page slides in, as Android apps do. Opening a post slides the page in on both phones (changed 2026-11-08, see below). The heart pops when you like, a double-tap on a post's photo likes it with a big heart, comments rise in, and Home's parts appear one after another. Previews: https://claude.ai/artifact/MUAXqTbK6DEWanbgaxXNPp.

## What we decided
- **Open a horse (option A):** Expo Router's `Link.AppleZoom` (iOS 18 and newer). It wraps the card's insides, not the button, because wrapping the button hid it from VoiceOver. On Android and older iPhones the normal slide is used automatically.
- **Posts slide in, they do not zoom (owner's choice, 2026-11-08).** On posts the zoom caused three bugs, seen on the iPhone 18 Pro simulator and the owner's iPhone: the photos in a profile's Posts squares did not show, the photos in the feed could not be swiped sideways (the whole strip was one "open" button inside the zoom), and after dragging a post closed and scrolling, the photo stayed stuck on screen. Without the zoom, all three are fixed. Horse cards keep the zoom: it works there.
- **No landing target on the destination:** `Link.AppleZoomTarget` left the horse page's photo blank after the zoom (seen on the iPhone 18 Pro simulator), so the zoom grows into the whole page instead.
- **Like:** the heart grows to 130% and springs back. **Double-tap a post's photo** on its own page to like it: a big white heart bounces twice and fades (about half a second). A second double-tap never removes the like. In the feed a single tap opens the post, and each photo or video handles its own tap so a sideways swipe always works.
- **Comments:** each comment rises gently in. The sheet and the post stepping back are the phone's own page sheet.
- **Questions (Sign out):** the phone's own question box, unchanged.
- **Home:** the header, the Community, the Next race and the first two posts rise in 70 ms apart.
- **All motion** is transform and opacity only, 0.1 to 0.5 seconds, with Reanimated. Reanimated turns it off when "Reduce Motion" is on.

## Pros (what we gain)
- Native on both phones: iPhone's zoom, Android's slide, the phones' own sheets and question boxes.
- No new package.

## Cons and risks (what it costs)
- The zoom needs iOS 18 or newer; older iPhones get the slide.
- The feed photo cannot both open the post and like it on double-tap without slowing the open, so the double-tap like is on the post's own page.

## Other options we turned down, and why
- **B, the page slides in on iPhone too:** standard, but less tied to our photo-first cards.
- **A home-made zoom with Reanimated's shared elements:** more control, but less reliable than the phone's own zoom and more code to keep.

## Reconsider when
Expo Router fixes the landing target (then the zoom can land on the photo itself), or fixes the zoom's bugs on posts (then posts can zoom again), or members ask for the double-tap like in the feed.
