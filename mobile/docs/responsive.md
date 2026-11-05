# Responsive design (phones and tablets)

**In plain words:** every screen must look right and be easy to use on the smallest phone and on a tablet. Nothing may overlap, be cut off, or need sideways scrolling. We design for the small phone first and then let wider screens use the extra room.

## Rules

1. **Smallest phone first.** The smallest width we support is **320 points** (a very small Android phone). If it works there, it works everywhere larger.
2. **No fixed-width content.** Content fills the width (`w-full`) and is limited by a maximum width from the tokens (`max-w-form` = 480), so it never stretches across a tablet. Fixed heights are only for controls (`min-h-control`).
3. **One breakpoint: `tablet` (768).** Classes starting with `tablet:` apply from 768 points wide. Nothing else changes the layout by width. Write the phone layout first, then add `tablet:` classes only where a tablet really needs a different layout.
4. **Bigger text must still work.** Many people raise the text size in their phone settings. Controls grow with the text (minimum heights, not fixed heights) and nothing is cut off.
5. **Touch targets at least 44×44 points.** Tokens `touch` (44) and `control` (48).
6. **Safe areas.** Respect the notch, home bar and tab bar on every screen.
7. **Right-to-left.** Use start/end classes (`ms-`, `ps-`…), never left/right, so Arabic mirrors. Lint enforces it.
8. **Both light and dark** are checked at every size.

## Devices we check

| Device class | Width (points) | Where we check |
|---|---|---|
| Smallest phone | 320 | Web build at 320×568 (no tiny phone simulator is installed) |
| Small phone | 375 | Web build at 375×667 |
| Standard phone | about 390 | iPhone simulator |
| Large phone | about 440 | Large iPhone simulator |
| Tablet, portrait | 768 to 834 | iPad simulator, web at 768×1024 |
| Tablet, landscape / large | 1024 and up | iPad simulator, web at 1024×768 |

For every screen, check: no sideways scrolling, nothing overlapping or cut off, text readable, buttons reachable with a thumb, both languages, both themes.

## Last check (2026-11-05, sign-in screen, web build)

Widths 320, 375, 768 and 1024, light and dark: **no sideways overflow at any size**, form fills the small screens and stops at 480 wide on tablets. Not yet checked on a real iPad or Android tablet, and not with a larger system text size.

## Settings that matter

- `app.json` → `ios.supportsTablet: true` (set 2026-11-05). Without it, an iPad runs the app as a small phone window.
- **Decided and built 2026-11-05:** phones stay portrait, tablets may rotate to any direction. `app.json` has `orientation: default`, and `src/hooks/use-orientation-lock.ts` locks phones. Reasons, risks and what is still unverified: [decisions/0010-tablet-rotation.md](./decisions/0010-tablet-rotation.md). Check tablets in landscape too.
