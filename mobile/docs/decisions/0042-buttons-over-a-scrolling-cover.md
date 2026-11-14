# 0042 — Buttons over a scrolling photo get a bar once the photo is gone

**State:** Accepted (asked for by the project owner, 2026-11-14)   **Date:** 2026-11-14

**In plain words:** some pages start with a big photo or the navy profile cover, and their buttons (Back, Share, More, Settings) float over it in white glass. When the page was scrolled past the photo, the white buttons sat on the light page and could not be seen, and the page's title slid under the clock. Now a bar fades in behind the buttons as soon as the photo has gone: it covers the clock area, shows the page's name, and the buttons switch to the page's own colours. This updates [decision 0009](./0009-liquid-glass.md).

## What we decided
1. Every page whose buttons float over a top photo or cover uses one shared piece, `ScrollHeader` (`src/components/ui/scroll-header.tsx`). No screen draws its own floating buttons.
2. While the photo shows, the buttons keep the light "on photo" look. Once the photo is fully behind the bar (`src/lib/cover-passed.ts`, tested), the bar appears with the page's name and the buttons turn navy (cream in dark mode). The clock's colour follows.
3. On iPhones with Liquid Glass the bar is the system's glass, faded with the glass's own setting (Apple's glass stops drawing when made see-through). On Android, older iPhones and with "Reduce Transparency" on, it is a plain page-coloured bar with a thin line under it.
4. The fade only changes see-through, and is skipped when the phone asks for reduced motion. The page's position is followed on the animation side (Reanimated), and the screen redraws only when the line is crossed.

Used today by: a horse's page, a profile (including a trainer's own Account tab) and a race report. Buttons that scroll with the page (Community, the trainer sheet's Close, Home's top) or that always sit on a photo (Sign in) do not need it.

## Pros
- The buttons are readable at every scroll position, in both themes, on both phones.
- It looks and behaves like the phone's own title bars (Photos, App Store pages).
- One piece, so every such page behaves the same and a fix lands everywhere.

## Cons and risks
- Glass buttons sit on a glass bar on new iPhones, which Apple asks to keep rare; here it is only the small top bar.
- The bar shows the page's name a second time; screen readers skip it so it is not read twice.

## Other options we turned down
- **Always show a solid bar:** readable, but hides the photo under the clock and loses the cinematic top.
- **Dark shadow behind each button:** still fails over light pages and looks dated.
- **Let the buttons scroll away with the photo:** Back would be lost on long pages.

## Reconsider when
Expo Router's own header can be made see-through over a photo and fade in by itself; then the system's header should replace this piece.
