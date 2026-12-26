# Architecture (how the app is organised)

**In plain words:** the app is built in layers, like floors of a building. The top floor is what the person sees (screens). The bottom floor talks to the outside world (the backend). A floor may only use the floors **below** it, never above. This keeps the code tidy and means we can change the backend company later without touching a single screen.

**Who should read it:** developers before adding a file or a feature. Managers can read the pictures and the "folder map".

Unfamiliar word? See the [glossary](./glossary.md). Standards behind this page: C4 and arc42 (see [standards.md](./standards.md)).

## The floors (layers)

```
src/app/               Screens. One file = one page.             (top floor)
   ↓
src/features/<name>/   Everything for one feature, in one place
   ↓
src/components/ and src/hooks/   Shared building blocks and helpers
   ↓
src/lib/               Facts, sign-in, storage, data, settings    (bottom floor)
   ↓
Our NestJS API and Amazon Cognito sign-in, both on AWS. Only src/lib talks to them.
```

| Floor | May use | Must not use |
|---|---|---|
| `src/app/` (screens) | everything below | another screen |
| `src/features/<name>/` | components, hooks, lib, words, design values | `src/app`. By habit (not yet checked by the robot): not another feature's files. Share through `components/` or `lib/` instead. |
| `src/components/`, `src/hooks/` | lib, words, design values | features, `src/app` |
| `src/lib/` | other lib files, design values | anything above it |

The code checker (ESLint) **fails the build** when a rule above is broken, so the structure cannot quietly rot.

## Folder map

| Folder | What lives there |
|---|---|
| `src/app/` | Screens and the frame around them. No facts, no words, no logic. |
| `src/features/<name>/` | One feature's own files, kept flat: `sign-in-form.tsx`, `use-sign-in.ts`, `api.ts`, `types.ts`. Subfolders only once a feature passes about 8 files. |
| `src/components/ui/` | Small blocks used by two or more features (button, text box, card) |
| `src/components/shared/` | Larger pieces used by two or more features |
| `src/hooks/` | Shared helpers that read the phone's state (light/dark, language) |
| `src/lib/` | Facts and their types, sign-in, storage, data access, settings. The only place that knows the backend company. |
| `src/constants/` | `tokens.json` (every colour, gap and size) and `theme.ts` (gives them to code) |
| `src/i18n/`, `src/messages/` | Every word, in English and Arabic |
| `assets/images/<purpose>/` | Photos and artwork |
| `modules/<name>/` | Our own small native modules, made with Expo's module tool. A change needs a new build, not just a reload. `glass-tab-bar/` for iPhone in Swift ([0062](./decisions/0062-apple-tab-bar-on-its-own.md)), `recents-cover/` for Android in Kotlin ([0126](./decisions/0126-android-recent-apps-hide-members-pages.md)) |
| `.maestro/` | Automatic checks that tap through the app |
| `docs/` | This guide |

**Outside this app, at the repository root:** `backend/` (our NestJS API, with the database change files) and `infra/` (the AWS setup as code; deployed to Preview 2026-12-21, production not set up). Both are shared by the phone app and the website ([decision 0035](./decisions/0035-aws-only.md)).

**Moving rule:** code starts inside the feature that needs it. It moves to `components/` or `hooks/` when a **second** feature needs it, not before.

## When to create a file

Only when it has its own job or two or more places use it. Never "for later". Never an empty folder. This keeps the project small and easy to search.

## The five planned "doors" to the outside

These are the only places we add a thin layer on purpose, so the backend company can change without touching screens:

| Door | Lives in | Screens call |
|---|---|---|
| Sign-in | `src/lib/auth/` | `signIn()`, `signOut()`, `useSession()`. Talks to Amazon Cognito only for signing in, out, choosing, resetting or changing a password and refreshing the pass ([decision 0090](./decisions/0090-change-password-in-the-app.md)), then asks our API (`GET /me`) who the person is and what role they have (since 2026-12-15). |
| File storage (photos and videos) | `src/lib/upload-file.ts` | `uploadFile()`. Takes the place where a photo or video was taken out of the app's copy (`src/lib/place/`, [decision 0123](./decisions/0123-photos-leave-without-their-place.md)), then sends the file to private storage with a short-lived link from our API. An answer that the file is already there counts as sent. Every file leaves the app here. |
| Facts and shapes | `src/lib/data/` | Our own names and shapes. Calls to the server are in `src/lib/api/`. |
| Our API | `src/lib/api/` | `createApiClient()` (built 2026-12-15), one for the app in `our-api.ts`: reads or posts JSON with the person's Cognito pass, gives up after 15 seconds, and says why a call gave nothing (signed out, refused, not found, already exists, no internet, unavailable). `invite-member.ts` sends the admin's invite (decision 0060) and then marks the Members list as old; `members.ts` loads the admin's Members list and one account by its id (built 2026-12-15). `races.ts` loads the upcoming races; `trainer-races.ts` keeps a trainer's own races under their account and sends their Add a race (built 2026-12-15); `horses.ts` loads a trainer's horses and sends their Add a horse (built 2026-12-15; used by the trainer's Horses tab, horse page, Account and the Add a race picker); `reports.ts` sends a member's report to the system admin (`POST /reports`, built 2026-12-16, [decision 0075](./decisions/0075-reports.md)): it checks the reason and the explanation first, and "already reported" is shown as sent, so the reporter learns nothing extra; `save-problem.ts` turns a failed save into one of four plain reasons every form can show; `load-state.ts` picks what a screen shows while a list loads (shimmer, problem, content or nothing); `read.ts` holds the small checks they share. `rules-refusal.ts` recognises our server's 403 `community_rules_not_agreed` and makes the sign-in code ask `GET /me` again, once, so the Community rules show (2026-12-18, [decision 0076](./decisions/0076-community-rules.md)); `server-data.tsx` holds the shared rules for lists loaded from our API: a saved copy in memory, quiet refresh, two more tries after a lost connection, and a wipe at sign-out ([decision 0067](./decisions/0067-server-data-tanstack-query.md)). Each caller checks the answer's shape before using it, as `sessionFromProfile` in `src/lib/auth/profile.ts` does for `GET /me`. |
| Live updates (not built yet) | `src/lib/realtime/` | `subscribeToRaceUpdates()` (our own names; read only; connects only while a screen needs it). Listens to AWS AppSync Events channels. |
| Speed numbers | `src/lib/observe.ts` | `withObserve`, `<ScreenReady />`. Times start-up and screens for EAS Observe, which is switched off until a person says yes ([0055](./decisions/0055-eas-observe.md)). |
| Settings | `src/lib/config.ts` | `apiUrl`, `cognitoConfig`. Reads the environment variables once at start; a missing or malformed one gives nothing, and the screen says it is not available instead of crashing. |

**Pros:** switching backend company later touches one folder; screens are easy to test. **Cons:** a few extra small files and one more step when adding data. We accept that cost only here, never elsewhere. Full reasoning: [decision 0012](./decisions/0012-nestjs-api-on-aws.md) and [decision 0035](./decisions/0035-aws-only.md). This is also why the switch from Supabase to AWS touched only `src/lib`.

## Every screen handles four situations

Loading, nothing to show, something went wrong, and normal data. A screen that only draws the happy case is not finished. Error messages shown to people are plain words from `src/messages`, never raw technical text.

## Navigation

The file name inside `src/app/` is the page address. Screens that share a frame sit in a folder with their own `_layout.tsx`. A wrong address fails when the code is checked, not when someone taps it.

## State (what the app remembers while open)

Small things use React's built-in state. Data from the server is kept with TanStack Query ([decision 0067](./decisions/0067-server-data-tanstack-query.md)). No big global state library until a real need appears.

## Adding a feature (checklist)

1. Create `src/features/<name>/` with only the files needed.
2. Add the screen file in `src/app/`.
3. Add the words to `en.json` and `ar.json` together.
4. Add tests: logic tests (Jest) and a Maestro flow. See [testing.md](./testing.md).
5. Check it at the smallest and the largest phone, light, dark and Arabic. See [responsive.md](./responsive.md).
6. Add `docs/<name>.md` with a **Flow** diagram, and a row in `docs/README.md`.
7. Run `npm run check`.
