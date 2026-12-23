# Welcome screen

**In plain words:** the first screen people see after the app opens. Full-screen photos of Al Leith Racing change by themselves, with a small label, a short headline and a slide to start, "Explore Al Leith Racing", that opens the app. It uses the same three photos and headlines as the website's front page; the longer sentence under each headline is not shown (owner's choice, 2026-12-21). Why it is built this way, with pros and cons: [decisions/0015-welcome-screen.md](./decisions/0015-welcome-screen.md).

## Before it: the launch (about 2 seconds)

Chosen by the owner on 2026-11-07 (option A, previews: https://claude.ai/artifact/GSLsh43mtji31UaZYa4Vb8). Why, with pros and cons: [decisions/0024-launch-animation.md](./decisions/0024-launch-animation.md).

1. **The phone's own launch screen** (still, shown while the app loads): the crest on a cream tile, in the middle of a cream screen (navy in dark mode). It is set in `app.json` (`expo-splash-screen`) with the picture `assets/images/splash-icon.png`.
2. **0 to 1 second:** the app takes over with exactly the same picture, so there is no flash, and "Al Leith Racing" fades in under the crest.
3. **1 to 2 seconds:** the name fades, the crest glides and shrinks into the logo tile at the top of the Welcome screen, and the cream fades away to show the photo.
- **A tap skips it.** It plays once each time the app starts.
- **Less motion or a screen reader:** no animation; the Welcome screen shows straight away.
- **Still signed in:** no animation and no Welcome screen; the app opens in the members' area ([decision 0044](./decisions/0044-language-switch-keeps-session.md)).

## What the person sees

- A photo that fills the screen, with a dark fade at the top and bottom so white words can be read on any photo.
- The stable's logo and name at the top. The logo has black parts, so it sits on a light tile, as on the website. On iPhone with iOS 26 or newer the tile is Liquid Glass; elsewhere it is solid cream.
- Then, lower down,  a small label and a big headline. They change with each photo. There is no sentence under the headline.
- Three small dots show which photo is on.
- **Larger text:** the logo, the label and the headline scroll when they do not fit. The slide to start below them never scrolls away, so it is always on screen. The words in its track grow at most 1.3 times; a screen reader still reads them whole. Checked at the largest accessibility text size on the iPhone 17 Pro Max and the iPhone 17e, 2026-12-18 (issue #159).
- **Slide to start** at the bottom: a black track with a round cream handle showing a horse (an arrow on Android, whose icon set has no horse) and the words "Explore Al Leith Racing". **It only starts by sliding** (owner's choice, 2026-11-12): dragging the handle most of the way (70%), or a quick flick past a third, opens the Home tab; letting go earlier springs it back. The handle follows the finger on the UI thread (Gesture Handler and Reanimated), so it stays smooth on slower phones. **A tap does not start it:** the handle nudges forward and back to show that it slides. Screen readers still start it with their own double-tap. Note: people who can neither drag nor use a screen reader cannot start it (WCAG 2.2 criterion 2.5.7); the owner accepted this again on 2026-12-18 ([decision 0080](./decisions/0080-welcome-starts-by-sliding-only.md)). In Arabic the handle slides the other way. On Home, the Back arrow in the top corner brings the person back here.

## How it moves

- Every 4.5 seconds the next photo fades in (0.7 seconds) and the words fade with it. The photo on show also zooms in very slowly, as on the website.
- **Less motion:** if the phone's "Reduce Motion" is on, the photos do not change by themselves and do not zoom.
- **Screen reader (VoiceOver, TalkBack):** the photos do not change by themselves either, so the words are not taken away while they are read. Each photo has a description from the website.
- **English and Arabic:** words come from `src/messages` (`welcome.*`), copied from the website's texts. In Arabic the screen mirrors.

## Where things are

| What | Where |
|---|---|
| The screen | `src/features/home/welcome-screen.tsx` |
| One photo that fades and zooms | `src/features/home/hero-photo.tsx` |
| The logo tile (glass or solid) | `src/features/home/brand-mark.tsx` (the logo file is a copy of the website's, in `src/assets/brand/`) |
| Slide to start (drag or flick; a tap nudges it) | `src/features/home/slide-to-start.tsx` |
| The list of the three photos and their label and headline | `src/features/home/hero-slides.ts` |
| The timer that picks the photo (with tests) | `src/features/home/slide-show.ts` |
| The photos (copies from the website, made smaller) | `src/assets/hero/` |
| The address `/` | `src/app/index.tsx` |
| The launch animation, and where the crest lands (with tests) | `src/features/launch/launch-overlay.tsx`, `launch-motion.ts`, shown from `src/app/_layout.tsx` |
| The phone's still launch screen | `app.json` (`expo-splash-screen`), `assets/images/splash-icon.png` |

## Flow

```mermaid
flowchart LR
  open["App opens: restore sign-in (at most 3 s, launch picture stays up)"] -->|"signed out"| launch["Launch: crest, name, glide (2 s, a tap skips)"]
  open -->|"still signed in"| members["Members' area (or Language, after a language reload)"]
  launch --> welcome["Welcome screen"]
  welcome -->|"every 4.5 s"| next["Next photo and words"]
  next --> welcome
  welcome -->|"Explore Al Leith Racing"| home["Home tab (with the bottom bar)"]
  home -->|"Back arrow"| welcome
```

## To change it

| To... | Do this |
|---|---|
| Change a label or headline | Edit `welcome.slides.*` in `src/messages/en.json` and `ar.json` |
| Change or add a photo | Put the file in `src/assets/hero/` (a tall version), then edit `hero-slides.ts` |
| Change how long each photo stays | Edit `SLIDE_DURATION_MS` in `slide-show.ts` |
| Change the launch's timing | Edit `TIMING` in `src/features/launch/launch-motion.ts` (the test checks it stays within 2 seconds) |
| Change the launch picture | Replace `assets/images/splash-icon.png` (360 × 360, the crest on a cream tile with 72-pixel corners), then rebuild the app |
| Change the button or text colours | Edit the `hero-*` colours in `src/constants/tokens.json` |

## Checked on 2026-11-05

- iPhone 18 Pro simulator: photos change, words and dots follow, glass button with arrow, button opens the tabs, and Back on Home returns here.
- Android emulator: photos change, solid white button with arrow. The Maestro flow `.maestro/tabs.yaml` covers it.
- Also checked on iPhone 17e, iPhone 18 Pro Max, iPad mini and the web at 320 and 744 wide (see [responsive.md](./responsive.md)).
- **Not checked yet:** iPad landscape, Arabic on screen, dark mode, larger text size, Reduce Motion and VoiceOver.
