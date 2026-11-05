# Welcome screen

**In plain words:** the first screen people see after the app opens. Full-screen photos of Al Leith Racing change by themselves, with a short headline and one button, "Explore Al Leith Racing", that opens the app. It uses the same three photos and the same words as the website's front page. Why it is built this way, with pros and cons: [decisions/0015-welcome-screen.md](./decisions/0015-welcome-screen.md).

## What the person sees

- A photo that fills the screen, with a dark fade at the top and bottom so white words can be read on any photo.
- The stable's logo and name at the top. The logo has black parts, so it sits on a light tile, as on the website. On iPhone with iOS 26 or newer the tile is Liquid Glass; elsewhere it is solid cream.
- Then, lower down,  a small label, a big headline and one sentence. They change with each photo.
- Three small dots show which photo is on.
- A wide button at the bottom with an arrow. On iPhone with iOS 26 or newer it is Liquid Glass; on Android and older iPhones it is solid white. Tapping it opens the Home tab. On Home, the Back arrow in the top corner brings the person back here.

## How it moves

- Every 4.5 seconds the next photo fades in (0.7 seconds) and the words fade with it. The photo on show also zooms in very slowly, as on the website.
- **Less motion:** if the phone's "Reduce Motion" is on, the photos do not change by themselves and do not zoom.
- **Screen reader (VoiceOver, TalkBack):** the photos do not change by themselves either, so the words are not taken away while they are read. Each photo has a description from the website.
- **Tablet turned sideways:** wide versions of the photos are used instead of tall ones.
- **English and Arabic:** words come from `src/messages` (`welcome.*`), copied from the website's texts. In Arabic the screen mirrors.

## Where things are

| What | Where |
|---|---|
| The screen | `src/features/home/welcome-screen.tsx` |
| One photo that fades and zooms | `src/features/home/hero-photo.tsx` |
| The logo tile (glass or solid) | `src/features/home/brand-mark.tsx` (the logo file is a copy of the website's, in `src/assets/brand/`) |
| The button (glass or solid, with arrow) | `src/components/ui/glass-pill.tsx` |
| The list of the three photos and their words | `src/features/home/hero-slides.ts` |
| The timer that picks the photo (with tests) | `src/features/home/slide-show.ts` |
| The photos (copies from the website, made smaller) | `src/assets/hero/` |
| The address `/` | `src/app/index.tsx` |

## Flow

```mermaid
flowchart LR
  open["App opens"] --> welcome["Welcome screen"]
  welcome -->|"every 4.5 s"| next["Next photo and words"]
  next --> welcome
  welcome -->|"Explore Al Leith Racing"| home["Home tab (with the bottom bar)"]
  home -->|"Back arrow"| welcome
```

## To change it

| To... | Do this |
|---|---|
| Change a headline or sentence | Edit `welcome.slides.*` in `src/messages/en.json` and `ar.json` |
| Change or add a photo | Put the file in `src/assets/hero/` (a tall and a wide version), then edit `hero-slides.ts` |
| Change how long each photo stays | Edit `SLIDE_DURATION_MS` in `slide-show.ts` |
| Change the button or text colours | Edit the `hero-*` colours in `src/constants/tokens.json` |

## Checked on 2026-11-05

- iPhone 18 Pro simulator: photos change, words and dots follow, glass button with arrow, button opens the tabs, and Back on Home returns here.
- Android emulator: photos change, solid white button with arrow. The Maestro flow `.maestro/tabs.yaml` covers it.
- Also checked on iPhone 17e, iPhone 18 Pro Max, iPad mini and the web at 320 and 744 wide (see [responsive.md](./responsive.md)).
- **Not checked yet:** iPad landscape, Arabic on screen, dark mode, larger text size, Reduce Motion and VoiceOver.
