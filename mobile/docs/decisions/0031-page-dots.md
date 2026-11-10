# 0031 — Page lines that follow the finger

**State:** Accepted (chosen by the owner, 2026-11-09)   **Date:** 2026-11-09

**In plain words:** the lines under Home's Latest results cards, and the dots under a post's photos, now move with your finger while you swipe. Before, they only changed after the card had fully stopped, so they felt late and sometimes stayed on the wrong card. Preview of the options: https://claude.ai/artifact/MFcK1wSdPr6xALyoZKdfcP.

## What we decided
- **Option A (owner's choice):** keep the same look, with a long line for the open card and short dots for the others. While you swipe, the long line stretches from one dot to the next and its colour fades across.
- The page number for screen readers, and the "1/2" on posts, change as soon as a swipe passes halfway. A playing video pauses as soon as its page is no longer the nearest one ([decision 0030](./0030-tap-to-play-videos.md)).
- A hard swipe on Latest results moves one card and never skips one.
- One shared piece does it everywhere: `src/components/ui/page-dots.tsx` (the lines), `src/hooks/use-page-progress.ts` (follows the swipe) and `src/lib/page-at.ts` (which page is showing, with tests).
- **Exception to the motion rule:** our rule is "move and fade only" (transform and opacity). The stretching line changes its width, so it is an agreed exception, limited to these small lines. The colour change still only fades.

## Pros (what we gain)
- The lines answer the finger at once, on both phones.
- The same look the owner already approved, now smooth.
- No new package: Reanimated, already in the app.

## Cons and risks (what it costs)
- Changing width redraws the row of lines on every frame. With three to five tiny lines this is cheap, but it must not be copied to large or many items.

## Other options we turned down, and why
- **B, three equal lines with a sliding fill:** only moves, so it fits the motion rule exactly, but it changes the look. The owner preferred keeping the current look.
- **Keep updating when the swipe stops:** this was the problem.

## Reconsider when
A page strip gets many items (more than about ten dots), or the lines stutter on an older Android phone.
