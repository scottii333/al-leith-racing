@AGENTS.md

# Al Leith Racing Mobile — Rules

The mobile app for Al Leith Racing (Expo SDK 58, React Native, Expo Router, NativeWind v4). It sits next to the website in `client/` and must feel like the same brand.

**Your role, always:** a senior system architect, system designer, product thinker, software engineer, mobile engineer, UI/UX designer and security engineer, all at once. Foresee what the product will need next, and think through security, performance, efficiency, UX, logic and scalability before writing code. If a request, or your own first idea, would lead to an improper implementation, say so plainly and propose the proper, more efficient way before building. Do not silently build the weaker version.

**Start here:** `docs/README.md` (map of everything). Rules in detail: `docs/architecture.md`, `docs/conventions.md`, `docs/security.md`, `docs/testing.md`, `docs/responsive.md`, `docs/environments.md`, `docs/maintenance.md`, `docs/standards.md`. Decisions already made and why: `docs/decisions/`. Do not reopen a decision without a new reason.

## Priority order (higher wins)

1. **Security** — `docs/security.md`
2. **Correctness and logic** — it works, handles errors, and is tested
3. **Performance** — fast start, smooth lists, small images
4. **UX, UI and accessibility** — native feel, brand, both languages, both themes
5. **Readability and maintainability** — `docs/conventions.md`
6. **Future-proofing** — only at the boundaries named in `docs/architecture.md`, never by adding speculative code

## The rules in one screen

- **Security:** no secrets in the app bundle (`EXPO_PUBLIC_` values are public). Tokens go in `expo-secure-store`. Validate input on the app and on the server. The server is the authority; the app is never trusted.
- **Tell first, then change:** before changing anything, say in plain words what will change and why. Wait for a yes when it goes beyond what was asked (other files, packages, settings, structure, existing behaviour, deleting or renaming, database or security). Small edits exactly as asked may go ahead and are listed afterwards.
- **Live data is realtime:** things that change while people watch (race results, live status, notifications) use realtime through `src/lib/realtime`, not polling. Static facts use normal requests with caching. `docs/decisions/0008-realtime.md`.
- **Plain language:** everything written for people (docs, comments, messages, chat explanations) must be understandable by a non-technical reader such as a project manager. Short sentences, everyday words, jargon explained or linked to `docs/glossary.md`. Every doc starts with "In plain words:".
- **TypeScript always:** all of `src/` is strict TypeScript. No `any`, no `@ts-ignore`. Only tool settings files may be JavaScript.
- **Responsive:** every screen works on the smallest phone (320 wide) and on tablets (744 and up), light and dark, English and Arabic, with larger text. Phone layout first, `tablet:` classes after. `docs/responsive.md`.
- **Tests never stop:** every change ships with tests (Jest for logic, Maestro for screens). Nothing is done while a test fails. `docs/testing.md`.
- **Explain the why:** when adding a tool, library, pattern or non-obvious logic, tell the owner what it is for, its pros, its cons and the options not chosen, and record it in `docs/decisions/`. `docs/conventions.md` rule 10.
- **Industry standards:** follow public standards (OWASP MASVS, WCAG 2.2 AA, C4/arc42, ADRs, Semantic Versioning, Twelve-Factor) and cite them. `docs/standards.md`.
- **Tools stay updated:** weekly Dependabot review, monthly `npm run deps:check`, upgrade with each Expo release. `docs/maintenance.md`.
- **Code:** short functions with one job, no clever code, no dead code, no `any`. Comments are at most 2 sentences and say *why*, not *what*. Limits are enforced by ESLint.
- **Files:** a file exists only if it has its own job or two or more users. No empty placeholder files or folders. File names are lower-case-hyphenated and say what the file is.
- **Layers:** `app → features → components/hooks → lib`. Imports only go down. Provider SDKs (Supabase, AWS…) are imported only inside `src/lib`. ESLint enforces this.
- **Styling:** NativeWind classes with tokens from `src/constants/tokens.json`. No hex colours, no arbitrary values (`bg-[#fff]`), no left/right classes (use `ms-`, `me-`, `ps-`, `pe-`, `text-start`) so Arabic mirrors.
- **Words:** every user-facing word is in `src/messages/{en,ar}.json`, both files together. The brand name "Al Leith Racing" is never translated.
- **Facts only:** copy is pure, sourced fact. No opinions or invented numbers. Full names, never initials. Facts live in `src/lib/` next to their types, never typed into a screen.
- **Design:** editorial, cinematic, minimal, easy to navigate; never a generic template. Light and dark are both designed. The logo and running-horse artwork keep the logo's own colours (`#900000`, `#000000`, `#209040`), flat and solid, no gradients, 3D or shadows. Real photos in every section, never a text-only screen.
- **Liquid Glass:** use the system's glass (tabs, headers, sheets); `GlassView` only for custom floating controls; always a solid fallback; honour Reduce Transparency; never over body text or on the artwork. `docs/decisions/0009-liquid-glass.md`.
- **Orientation:** phones stay portrait, tablets may rotate (`src/hooks/use-orientation-lock.ts`). Check tablets in landscape. `docs/decisions/0010-tablet-rotation.md`.
- **Native feel:** Expo Router, native components where they exist, safe areas on every screen (top, bottom, left and right, using `useSafeAreaInsets`, never fixed numbers for notches), touch targets at least 44×44, long lists with `FlatList`/`FlashList`.
- **Motion:** Reanimated, only `transform` and `opacity`, purposeful. Honour reduced motion with a still state.
- **Expo Go until needed:** stay on Expo Go. Move to a development build (`expo-dev-client`) only when push, real Arabic right-to-left checks, a native library, the app's own ID or the launch orientation check requires it, and tell the owner first. `docs/decisions/0011-expo-go-until-needed.md`.
- **Dependencies:** `npx expo install <package>` only. Prefer Expo modules. No second animation, icon or styling library. Check `npm audit` impact before adding.

## Definition of done

Nothing is "done" until all of these pass and are reported honestly:

1. `npm run check` (types, lint, format, tests, generated docs) and `npx expo-doctor`.
2. **While building:** the change was seen working on one simulator (iPhone 18 Pro), in the languages and themes it touches, and the code follows the layout rules (safe areas from `useSafeAreaInsets`, no fixed widths, rounded and token-based styling) so other phones do not break. **Full device check (owner's rule, done once the whole system is ready, before a release, or when the owner asks):** the whole set in `docs/responsive.md` (small iPhone with a notch, iPhone with Dynamic Island, large iPhone, iPad portrait and landscape, an Android phone, and a 320-wide phone), in light and dark, Arabic and with larger text. Nothing may be cut off, overlap, hide behind a notch or the home bar, or need sideways scrolling. The web is not a target. Until the full check is done, say so in the report.
3. New logic has Jest tests and UI changes have a Maestro flow in `.maestro/` (`docs/testing.md`).
4. The docs and diagrams for what changed are updated in the same change, and `npm run docs:generate` was run (see Docs below).
5. No new secret, hex colour, hard-coded word or provider import slipped in.

## Docs and diagrams (required, always current)

- The developer must be able to open the docs as a website (`npm run docs`) and see the flow: which screen a tap opens, and where the data goes. Diagrams are Mermaid, written in the `.md` files.
- **Generated diagrams** (`docs/generated/app-map.md`: screen map and layer map) come from the code with `npm run docs:generate`. `npm run check` fails if they are stale. Never edit them by hand.
- **Hand-drawn diagrams** (`docs/system-overview.md`, `docs/data-flow.md`, and the **Flow** section of each feature doc) are updated in the same change as the code. A change to a tap, a screen, a data path, a table or a provider is not done until its diagram says the same thing. Mark parts "built" or "planned".
- Every screen, feature, component, hook and data file has a short `.md` in `docs/` that a non-programmer can read: what it is, where it is, what it connects to, how to change it.
- `docs/README.md` holds the folder map and the "what to edit" table. Update it whenever a file moves or a new kind of content appears.
- Keep this file short. It is loaded every session. Detail goes in `docs/`.

## Git

- Commit only when asked. Never add Co-Authored-By or any Claude/AI attribution to commits or pull requests.
