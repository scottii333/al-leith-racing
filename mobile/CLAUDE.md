@AGENTS.md

# Al Leith Racing Mobile — Architecture & Rules

The mobile app for Al Leith Racing (Expo + React Native). It sits next to the website in `client/` and must feel like the same brand. `AGENTS.md` above holds the generic Expo rules (read the versioned Expo docs first, install with `npx expo install`, never hand-edit `ios/` or `android/`). This file adds the project rules. When two rules clash, the higher one wins.

> **Defaults awaiting confirmation** (change here when decided): first-release screens = Home, Horses, Calendar, News, Team · languages = English + Arabic (RTL) · end-to-end testing = Maestro.

## 1. Facts only

- All copy is pure, sourced fact — no opinions, no invented numbers. Use full names, never initials. The brand name "Al Leith Racing" is never translated.
- Facts (wins, horses, team, race days, contact details) come from the same source as the website. Never retype them in a screen or component file; they live in `src/lib/` next to their types.

## 2. Structure & findability (required)

One predictable place for everything, so any part is found in seconds:

| Folder | What lives there |
|---|---|
| `src/app/` | Screens and `_layout.tsx` files only (Expo Router). Compose sections; no facts, no wording, no business logic. Every file here is a route. |
| `src/components/<screen>/` | Sections used by one screen |
| `src/components/shared/` | Pieces used by two or more screens |
| `src/components/ui/` | Small building blocks (collapsible, buttons, cards) |
| `src/constants/theme.ts` | Colors, spacing, fonts — the only place design values are written |
| `src/hooks/` | Reusable logic (`useTheme`, color scheme) |
| `src/lib/` | Facts, types, data access, helpers. Never imports from `components`. |
| `src/lib/animations/` | Motion logic kept out of screen markup |
| `src/i18n/` + `src/messages/{en,ar}.json` | Every word the user sees (alt text and accessibility labels included) |
| `assets/images/<purpose>/` | Photos and artwork, lower-case hyphenated names that say what they show |
| `docs/` | Plain-language guide (see rule 3) |
| `.maestro/` | End-to-end flows (see rule 9) |

No file in `src/app/` is imported by another folder. A component used by one screen moves to `shared/` the moment a second screen needs it.

## 3. Plain-language docs (required)

- Every screen, component, hook and data file gets a short, jargon-free `.md` in `mobile/docs/`. Write it so a non-programmer can answer "what is this, where is it, what does it connect to?".
- `docs/README.md` keeps the folder map and the "Common updates — what to edit" table. Update it in the same change whenever a file moves or a new kind of content appears.

## 4. Design — one brand with the website

- Design values live as tokens in `src/constants/theme.ts`; never hard-code a hex, spacing number or font in a component.
- The app palette mirrors the website's semantic tokens (navy-led, olive, burgundy, warm off-white — see `client/src/app/globals.css`), so site and app read as one brand. The **logo and the running-horse artwork keep the logo's own colors**: dark red `#900000`, black `#000000`, green `#209040`, with a white crescent and star. Artwork is flat and solid — no gloss, gradients, 3D or shadows.
- Light and dark are both designed on purpose (e.g. the black band of the artwork becomes white on a dark background), not just inverted.
- Editorial and cinematic, minimal, easy to navigate. Never a generic starter-template look. The Expo starter's demo screens and pieces have been removed; the app starts blank.
- Real photos in every section — never a text-only screen.

## 5. Native feel & responsive

- Use Expo Router for navigation and native components where they exist (`NativeTabs`, native stack, `expo-image`, SF Symbols via `expo-symbols`).
- Respect safe areas on every screen (`react-native-safe-area-context`) and the tab-bar inset once tabs exist.
- Check every screen on a small phone, a large phone, a tablet and the web build: nothing overlaps, nothing is cut off, no sideways scrolling. Touch targets are at least 44×44.
- Long lists use `FlatList` / `FlashList`, never `.map()` inside a `ScrollView`.

## 6. Performance

- Images go through `expo-image` with the right size and caching; originals stay under ~1 MB. Optimise before committing.
- Animate only `transform` and `opacity`, on the native thread (Reanimated). Never animate layout properties in a loop.
- Keep dependencies lean; no second animation or icon library. Prefer Expo modules over third-party packages.
- React Compiler is on (`app.json`) — do not add `useMemo`/`useCallback` by reflex.

## 7. Animation — Reanimated

- Reanimated (with Gesture Handler for touch) is the standard. Motion is purposeful — it guides attention, never decorates.
- Honour reduced motion: check `useReducedMotion()` and show a still state, not just a shorter animation.

## 8. Languages (English, Arabic)

- Every user-facing string comes from `src/messages/{en,ar}.json`; none is typed into a component. Always edit both files together.
- Arabic is right-to-left: use start/end (`marginStart`, `paddingEnd`, `flexDirection` that mirrors) instead of left/right, and check every screen in Arabic.
- Dates, numbers and currency are formatted with `Intl` per language.

## 9. Testing (required)

- Every UI change is verified end to end before it is called done: Maestro flows in `.maestro/` that tap through what the user sees and does (by visible text or accessibility label, not by code details).
- Run on at least one iOS and one Android simulator; cover both languages where behaviour differs, and reduced motion for anything animated.
- Before declaring any task finished, also run `npx expo lint`, `npx tsc --noEmit` and `npx expo-doctor`, and report honestly if anything fails.

## 10. Accessibility & security

- Every pressable has an accessibility label and role; text meets WCAG AA contrast in both themes; screens work with the system font size increased and with a screen reader.
- No secrets or API keys in the app bundle — anything sensitive stays on a server. Validate all user input on the server too. Open external links with `expo-web-browser` / `ExternalLink`.

## 11. Git

- Commit only when asked. Never add Co-Authored-By or any Claude/AI attribution to commits or pull requests.
