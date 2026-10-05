# Animations — everything that moves

[← back to the guide](./README.md)

All of the site's animations are defined in one place: `src/app/globals.css`. Here's what each one does and where it's used:

| Animation | Used by | What it does |
|---|---|---|
| `marquee` | The scrolling text strip on the homepage ([homepage.md](./homepage.md)) | Slides text sideways in a continuous, seamless loop. Direction flips automatically for Arabic |
| `hero-progress` | The hero slideshow ([homepage.md](./homepage.md)) | Fills a thin progress bar left-to-right, timed to match how long each slide stays on screen |
| `gate-fade`, `gate-root-end`, `gate-logo`, `gate-panel-left`, `gate-panel-right` | The starting-gate loading screen ([loading-screen.md](./loading-screen.md)) | The logo fading in/out and the two panels sliding apart |

## Respecting visitors who prefer less motion

Some people turn on a device/browser setting called "reduce motion" — usually for motion sensitivity or to avoid distraction. The site checks for this setting and responds everywhere animation happens:

- The hero slideshow stops auto-advancing (but still shows a photo)
- The scrolling marquee stops scrolling and sits still
- The starting-gate loading screen skips the sliding-panels motion and just fades out gently instead
- Smooth scrolling (when clicking a link that jumps down the page) is turned off

This isn't optional per-component — it's a site-wide rule: nothing with large or fast motion plays unless the visitor's device says motion is OK.
