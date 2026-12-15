# 0064 — While a screen loads from our server, a shimmer in the shape of what is coming

**State:** Accepted (owner's choice, 2026-12-15). Built the same day on the owners' Races, the first screen that loads from our API (issue #156); checked on the iPhone simulator in light and dark, Android and Arabic still to check   **Date:** 2026-12-15

**In plain words:** when a screen has to wait for our server, it does not stay blank or show a spinning wheel. It shows soft grey shapes where the rows, photos and titles will appear, with a slow band of light passing over them (a "shimmer", as in Instagram and Facebook). When the content arrives, it fades in, in the same place, so nothing jumps. The owner compared a calm pulse and a shimmer on the design canvas ("Skeleton loading: pulse or shimmer", 15 December) and chose the shimmer.

## Why not today

Every screen today shows facts stored inside the app (horses, races, updates, wins, team), so it opens at once and nothing waits. A shimmer there would never be seen unless we added a fake delay, which the speed rules forbid ([performance.md](../performance.md)). The first real wait comes when a list moves to our server: races, likes, comments and views (issue #156), then the public content (issues #200 and #198). The shimmer is built with the first of those screens, not before, so there is no unused code.

## What we decided

- **Only for a real wait, and only a noticeable one:** the shimmer appears when content takes more than 0.3 seconds. A faster answer shows the content straight away, with no flash of grey. Once shown, the shimmer stays at least half a second, so it never flickers.
- **The same shapes as the content:** each screen's placeholder copies its real layout (row height, photo size and corners, title and text lines), so the content lands exactly where the shapes were. It fills the visible screen, not a fixed count.
- **The look:** the shapes use the `tint` colour on the page background. A softer band, a little lighter than the shapes, crosses them every 1.5 seconds or so, in the reading direction: left to right in English, right to left in Arabic. Light and dark are both designed, with token colours only (no hex values in screens).
- **Built with our existing tools:** the band is a colour fade drawn by React Native itself (its `backgroundImage` style, new in recent versions) and moved by Reanimated. Only the band moves, only sideways (`transform`), as the motion rule asks. No new package.
- **Reduce Motion on:** the shapes stand still, with no band, and the content appears without a fade.
- **The content fades in** over about 0.2 seconds (opacity only), as Home photos already do.
- **A saved copy is shown at once:** when the app has already loaded this list, it shows that copy straight away and updates it quietly. The shimmer is only for a first load with nothing saved. The copy is kept in memory while the app is open ([decision 0067](./0067-server-data-tanstack-query.md)).
- **Photos:** a shape the size of the photo until it arrives, then `expo-image` fades it in. Photos from our server will later carry a tiny blurred preview, shown first, so the shape becomes a soft picture before the sharp one.
- **When loading fails:** the shapes give way to a short title, one sentence and a "Try again" button, within the word limits (decision 0065). With a saved copy, the copy stays and a short note says it could not update.
- **Screen readers:** VoiceOver and TalkBack hear "Loading" once for the whole area, not each shape, and then the content.
- **Not for buttons or pull-to-refresh:** a button that waits keeps its own spinner ([shared-pieces.md](../shared-pieces.md)), and pulling a list down to refresh keeps the system's spinner.
- **One shared piece:** a shimmer shape in `src/components/ui`, plus a small tested hook for the 0.3-second wait. Each screen builds its own placeholder from that shape.

## Pros (what we gain)

- The app feels faster: people see the page's outline at once and know what is coming.
- Nothing jumps when the content arrives, because it lands in the shapes.
- No new package, no rebuild of the app: React Native and Reanimated already do it.
- Calm for people who need it: still under Reduce Motion, one word for screen readers.

## Cons and risks (what it costs)

- Each screen keeps a placeholder that must match its real layout. When the layout changes, the placeholder changes in the same pull request.
- A moving band draws more attention than a calm pulse. The 0.3-second wait means it is only seen when the server is really slow.
- React Native's own colour fade is newer than the usual gradient package. It is checked on both phones when built; if it misbehaves on one, that phone uses the calm pulse instead.
- It hides nothing: a slow server still feels slow. The real fix for slowness stays in the speed limits.

## Other options we turned down, and why

- **The calm pulse** (the other choice on the canvas): quieter, but the owner chose the shimmer.
- **A spinning wheel:** it says nothing about what is coming, and the design review forbids spinners without words.
- **A skeleton package:** `moti` (0.30.0, last published January 2025) or `react-native-skeleton-placeholder` (5.2.4, May 2025, which also needs two more native packages). A new package needs the owner's approval and weekly updates, for a small piece we can write and test ourselves.
- **`expo-linear-gradient`** (58.0.4, December 2026) for the band: it is native code, so the app would need a rebuild, while React Native now draws the same fade itself.
- **Apple's own placeholder look** (SwiftUI's "redacted" style): it only works on SwiftUI screens; ours are React Native, and Android has none.
- **Adding it now to the screens that do not wait:** it would only show with a fake delay.

## How it is built (2026-12-15)

- `src/components/ui/skeleton.tsx`: `Skeleton` wraps a screen's placeholder, runs one band for all its shapes and says "Loading" once; `SkeletonBlock` is one shape.
- `src/hooks/use-slow-wait.ts`: the 0.3-second and 0.5-second timing, with tests.
- `src/components/ui/load-problem.tsx`: the title, sentence and "Try again" when loading fails.
- The Races placeholder, for owners and for a trainer's own races (since 2026-12-15): `src/features/races/race-card-placeholder.tsx`. See [races-screen.md](../races-screen.md).
- A trainer's Horses placeholder: `src/features/horses/horse-card-placeholder.tsx`; the same shapes stand in on their horse page, their Account's Horses and the Add a race horse page. See [horses-and-profiles.md](../horses-and-profiles.md).
- `src/lib/api/load-state.ts`: the one rule every such screen uses to pick shimmer, problem, content or nothing, with tests.

## Reconsider when

The first screen with it is checked on real phones (keep or adjust the timing), React Native's colour fade misbehaves on a phone, or people find the band distracting.
