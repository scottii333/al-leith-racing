# Animations — everything that moves

[← back to the guide](./README.md)

Most of the site's animations are defined in one place, `src/app/globals.css`. One is different — the achievements knight marker — because it has to track the scroll position, not just play on a timer; that one uses GSAP's ScrollTrigger instead of a CSS keyframe. Here's what each one does and where it's used:

| Animation | Used by | What it does |
|---|---|---|
| `marquee` | The scrolling text strip on the homepage and the partners strip ([homepage.md](./homepage.md)), and the strips on the [About](./about-page.md), [Team](./team-page.md) and [Achievements](./achievements-page.md) pages | Slides text sideways in a continuous, seamless loop. Direction flips automatically for Arabic |
| `hero-progress` | The hero slideshow ([homepage.md](./homepage.md)) | Fills a thin progress bar left-to-right, timed to match how long each slide stays on screen |
| `gate-fade`, `gate-root-end`, `gate-logo`, `gate-panel-left`, `gate-panel-right` | The starting-gate loading screen ([loading-screen.md](./loading-screen.md)) | The logo fading in/out and the two panels sliding apart |
| Win boxes fade in (a small CSS transition triggered when the knight reaches each win) | The achievements roadmap ([homepage.md](./homepage.md)) | Each win card fades in (its text a beat later) at the moment the knight reaches that win's dot — the same moment the big left-hand photo swaps to that win's picture |
| About-section fade-in (`src/components/shared/Reveal.tsx`) | The homepage About section ([homepage.md](./homepage.md)) | Each block fades and rises into place the first time it scrolls into view |
| Number count-up (`src/components/shared/CountUp.tsx`) | The About page's numbers ([about-page.md](./about-page.md)) | Counts from 0 up to the final number when it scrolls into view |
| `whatsapp-pulse` | The floating WhatsApp button ([shared-pieces.md](./shared-pieces.md)) | Two soft green rings swell out from the button and fade, one after the other, like a heartbeat — a gentle "tap me" nudge |
| Knight marker scroll-tracking (`src/lib/animations/useScrollKnight.ts`, GSAP ScrollTrigger) | The achievements roadmap on the homepage and the [Achievements page](./achievements-page.md) | Moves the chess-knight badge along the winding dotted path in step with how far the visitor has scrolled through the wins list, turning it to face the way the path is heading and leaning it into each bend. The path behind it turns solid (navy, or old-money white in dark mode). On the Achievements page the path sways beside each card and sweeps across to the next, and each card and its photo appear once the knight crosses over to it |
| Pinned country panel (`src/components/about/AboutCountries.tsx`) | The [About page](./about-page.md) | While the countries scroll past on the right, the panel on the left fades to the country being read and its numbers count up |
| Team stage (`src/components/team/TeamStage.tsx`) | The [Team page](./team-page.md) | Each stable card waits until it is well into the screen, then rises and fades in like the Featured Wins cards (frame settling from slightly smaller, text a beat later); the pinned portrait fades to the stable being read, the country being read is marked in the navigation, and the card in the middle of the screen gets a solid border |
| Soft fade-in on scroll (`src/components/shared/Reveal.tsx`) | Homepage sections, the About page's signposts and contact block | Each block fades and rises slightly the first time it scrolls into view |
| Confetti burst (`src/lib/animations/celebrate.ts`, the `canvas-confetti` library) | The contact form ([contact-page.md](./contact-page.md)) | A quick shower of navy, olive, burgundy and sand confetti from both sides of the screen right after a message is accepted |
| 3D phones (`src/components/members-app/PhoneCarousel3D.tsx`, three.js) | The [app page](./members-app-page.md) | Three phones turn one third of a turn every few seconds, float gently and lean towards the mouse; a visitor can drag them. They stop drawing when scrolled out of view |
| Page hand-over (`page-in` / `page-out`, via the browser's View Transitions) | Every page change ([page-loading-and-transitions.md](./page-loading-and-transitions.md)) | The old page drifts up and fades out while the new one rises and fades in; the header stays still |

## Respecting visitors who prefer less motion

Some people turn on a device/browser setting called "reduce motion" — usually for motion sensitivity or to avoid distraction. The site checks for this setting and responds everywhere animation happens:

- The hero slideshow stops auto-advancing (but still shows a photo)
- The scrolling marquee (and the partners strip) stops scrolling and sits still
- The starting-gate loading screen skips the sliding-panels motion and just fades out gently instead
- The achievements knight marker stops travelling along the path and sits still at the start of it (on the homepage and the Achievements page), the About page's pinned country panel switches without fading and shows its numbers straight away, the win photo swaps without fading, and the win boxes appear immediately instead of fading in
- The About section appears immediately instead of fading in, and counting numbers show their final values with no counting
- The WhatsApp button's pulsing rings are removed (the button itself stays)
- Page changes swap instantly instead of fading
- No confetti after sending the contact form — the thank-you note still appears
- The app page's 3D phones stay on the chosen screen, do not float or follow the mouse, and switch straight away when a button is pressed
- Smooth scrolling (when clicking a link that jumps down the page) is turned off

Smooth scrolling only applies to jumps *within* a page. When moving to a different page, the new page opens at the top instantly — it never glides up from wherever you were on the previous page (the `data-scroll-behavior` setting on the page frame tells Next.js to do this).

This isn't optional per-component — it's a site-wide rule: nothing with large or fast motion plays unless the visitor's device says motion is OK.
