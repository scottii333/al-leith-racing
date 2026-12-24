@AGENTS.md

# Al Leith Racing Mobile — Rules

The mobile app for Al Leith Racing (Expo SDK 58, React Native, Expo Router, NativeWind v4). It sits next to the website in `client/` and must feel like the same brand.

**Your role:** the lead roles in the root `CLAUDE.md`. Here the lead mobile engineer and lead UI/UX designer speak first, with security always on top. Read the root `CLAUDE.md` first: its working rules apply here.

**Start here:** `docs/README.md` (map of everything). Rules in detail: `docs/architecture.md`, `docs/conventions.md`, `docs/security.md`, `docs/testing.md`, `docs/responsive.md`, `docs/environments.md`, `docs/maintenance.md`, `docs/standards.md`, `docs/performance.md`, `docs/design-system.md`, `docs/releasing.md`. Decisions already made and why: `docs/decisions/`. Do not reopen a decision without a new reason.

## Priority order (higher wins)

1. **Security** — `docs/security.md`
2. **Correctness and logic** — it works, handles errors, and is tested
3. **Performance** — fast start, smooth lists, small images. Limits in `docs/performance.md`
4. **UX, UI and accessibility** — native feel, brand, both languages, both themes
5. **Readability and maintainability** — `docs/conventions.md`
6. **Future-proofing** — only at the boundaries named in `docs/architecture.md`, never by adding speculative code

## The rules in one screen

- **Security:** no secrets in the app bundle (`EXPO_PUBLIC_` values are public). Tokens go in `expo-secure-store`. Validate input on the app and on the server. The server is the authority; the app is never trusted.
- **Tell first, then change:** before changing anything, say in plain words what will change and why. Wait for a yes when it goes beyond what was asked (other files, packages, settings, structure, existing behaviour, deleting or renaming, database or security). Small edits exactly as asked may go ahead and are listed afterwards.
- **Live data is realtime:** things that change while people watch (race results, live status, notifications) use realtime through `src/lib/realtime`, not polling. Static facts use normal requests with caching. `docs/decisions/0008-realtime.md`.
- **Plain language:** everything written for people (docs, comments, messages, chat explanations) must be understandable by a non-technical reader such as a project manager. Short sentences, everyday words, jargon explained or linked to `docs/glossary.md`. Every doc starts with "In plain words:".
- **TypeScript always:** all of `src/` is strict TypeScript. No `any`, no `@ts-ignore`. Only tool settings files may be JavaScript.
- **Phones only:** the app is made for phones and nothing else. No tablet (iPad or Android tablet) is designed, built, tested or listed for. Never add a `tablet:` class, a tablet layout or a tablet check. `docs/decisions/0082-phones-only.md`.
- **Responsive:** every screen works on the smallest phone (320 wide) up to the largest phone (about 440 wide), light and dark, English and Arabic, with larger text. `docs/responsive.md`.
- **Test in steps:** every change passes `npm run check` and new logic ships with its Jest tests. Maestro flows are written when a feature is finished. The full device check runs before a release. Sign-in, security and data logic are never deferred. Nothing is done while a test fails. Before testing on a phone, run `node scripts/what-to-test.mjs`, test only what it lists, and record every result (`docs/testing.md`, "Before you test").
- **Explain the why:** when adding a tool, library, pattern or non-obvious logic, tell the owner what it is for, its pros, its cons and the options not chosen, and record it in `docs/decisions/`. `docs/conventions.md` rule 10.
- **Industry standards:** follow public standards (OWASP MASVS, WCAG 2.2 AA, C4/arc42, ADRs, Semantic Versioning, Twelve-Factor) and cite them. `docs/standards.md`.
- **Tools stay updated:** weekly Dependabot review, monthly `npm run deps:check`, upgrade with each Expo release. `docs/maintenance.md`.
- **Code:** short functions with one job, no clever code, no dead code, no `any`. Comments are at most 2 sentences, on point, and say *why*, not *what* (`docs/conventions.md` rule 2). File and function length limits are enforced by ESLint; comment length is checked automatically by `npm run comments:check`, part of `npm run check`.
- **Files:** a file exists only if it has its own job or two or more users. No empty placeholder files or folders. File names are lower-case-hyphenated and say what the file is.
- **Layers:** `app → features → components/hooks → lib`. Imports only go down. Provider SDKs (Cognito, AWS…) are imported only inside `src/lib`. ESLint enforces this.
- **Styling:** NativeWind classes with tokens from `src/constants/tokens.json`. No hex colours, no arbitrary values (`bg-[#fff]`), no left/right classes (use `ms-`, `me-`, `ps-`, `pe-`, `text-start`) so Arabic mirrors.
- **Empty screens:** when there is nothing to show, one icon and one short sentence sit in the middle of the free space, with the action button under them if one tap fixes it. Never text at the top-left (`docs/design-system.md`, "Empty screens").
- **Words:** every user-facing word is in `src/messages/{en,ar}.json`, both files together. The brand name "Al Leith Racing" is never translated. Words are short, on point and said once: buttons 1 to 3 words, titles at most 4, a note one sentence, no filler, no slogans, no repeats (`docs/conventions.md` rule 9, checked by `npm run words:check`).
- **Facts only:** copy is pure, sourced fact. No opinions or invented numbers. Full names, never initials. Facts live in `src/lib/` next to their types, never typed into a screen.
- **Design:** editorial, cinematic, minimal, easy to navigate; never a generic template, and never a copy of the website's buttons, borders or inputs. Every finished screen passes the "modern, not generic" review in `docs/design-system.md`. Light and dark are both designed. The logo and running-horse artwork keep the logo's own colours (`#900000`, `#000000`, `#209040`), flat and solid, no gradients, 3D or shadows. Real photos in every section, never a text-only screen.
- **Liquid Glass:** use the system's glass (tabs, headers, sheets); `GlassView` only for custom floating controls; always a solid fallback; honour Reduce Transparency; never over body text or on the artwork. `docs/decisions/0009-liquid-glass.md`.
- **Orientation:** the app stays upright (portrait) on every device. `docs/decisions/0082-phones-only.md` (replaces 0010).
- **Performance budget:** start under 2 seconds, 60 frames a second, tap feedback within 100 ms, images sized to fit. Over a limit means fix the change, not the limit. `docs/performance.md`.
- **Store and links:** store listing in both languages, facts only (ASO). Website pages open the matching app screen once the app has its own ID. `docs/releasing.md`.
- **How screens are built:** our own components (NativeWind, tokens) for everything people look at; the phone's own controls (menus, pickers, sheets, switches) through Expo UI: SwiftUI on iPhone, Material 3 on Android. No UI kit (no React Native Paper, no React Native Reusables). `docs/decisions/0083-hybrid-ui-architecture.md`.
- **Native feel:** Expo Router, native components where they exist, safe areas on every screen (top, bottom, left and right, using `useSafeAreaInsets`, never fixed numbers for notches), touch targets at least 44×44, long lists with `FlatList`/`FlashList`.
- **Motion:** Reanimated, only `transform` and `opacity`, purposeful. Honour reduced motion with a still state.
- **Development build:** the app runs as our own development build (`expo-dev-client`, ID `com.alleithracing.app`), not Expo Go. Daily: `npx expo start`, then `i`. Rebuild with `npx expo run:ios` only after adding a library with native code or changing native settings in `app.json` or `app.config.ts`. Never edit `ios/` or `android/`: they are generated and not committed. `docs/decisions/0011-expo-go-until-needed.md`.
- **Dependencies:** `npx expo install <package>` only. Prefer Expo modules. No second animation, icon or styling library. Check `npm audit` impact before adding.

## Definition of done

Nothing is "done" until its step passes and is reported honestly. Three steps (details in `docs/testing.md`, "When each check runs"):

1. **Every change:** `npm run check` passes, new or changed logic has Jest tests, and the change was seen working on one simulator (iPhone 18 Pro) in the languages and themes it touches. The code follows the layout rules (safe areas from `useSafeAreaInsets`, no fixed widths, rounded and token-based styling) so other phones do not break.
2. **A feature is finished:** its Maestro flow in `.maestro/` is written or updated and passes, `npx expo-doctor` passes, and its docs and diagrams are updated with `npm run docs:generate` run (see Docs below).
3. **Before a release, at a milestone, or when the owner asks:** all Maestro flows pass and the full device set in `docs/responsive.md` is checked (small iPhone with a notch, iPhone with Dynamic Island, large iPhone, an Android phone, and a 320-wide phone) in light and dark, Arabic and with larger text. Nothing may be cut off, overlap, hide behind a notch or the home bar, or need sideways scrolling. The web is not a target.

Each report says which of the slower steps are still to do.

## Docs and diagrams (required, always current)

- The developer must be able to open the docs as a website (`npm run docs`) and see the flow: which screen a tap opens, and where the data goes. Diagrams are Mermaid, written in the `.md` files.
- **Generated diagrams** (`docs/generated/app-map.md`: screen map and layer map) come from the code with `npm run docs:generate`. `npm run check` fails if they are stale. Never edit them by hand.
- **Hand-drawn diagrams** (`docs/system-overview.md`, `docs/data-flow.md`, and the **Flow** section of each feature doc) are updated when the feature is finished, and always before it is merged. A feature that changes a tap, a screen, a data path, a table or a provider is not finished until its diagram says the same thing. Mark parts "built" or "planned".
- Every screen and feature has a short `.md` in `docs/` that a non-programmer can read: what it is, where it is, what it connects to, how to change it. Shared components, hooks and data files are covered in the doc of the area they belong to (for example one doc for all of `components/ui`), not one doc each.
- **`docs/spec.md` is the single source of truth** for what the app does, who may do what, and the numbered business rules (each linked to its test). Any change to a feature, rule or permission updates it in the same pull request.
- `docs/README.md` holds the folder map and the "what to edit" table. Update it whenever a file moves or a new kind of content appears.
- Keep this file short. It is loaded every session. Detail goes in `docs/`.

## Git

- Commit only when asked. Never add Co-Authored-By or any Claude/AI attribution to commits or pull requests.
