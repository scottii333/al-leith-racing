# Decisions

**In plain words:** one short page for every big choice: what we chose, why, what it gives us, what it costs, and what we turned down. Read this list before suggesting a different tool or structure. Do not reopen a decision without a new reason. (This is the "Architecture Decision Record" practice, see [standards](../standards.md).)

| # | Decision | State |
|---|---|---|
| [0001](./0001-styling-nativewind.md) | Style the app with NativeWind (Tailwind classes), one file for design values | Accepted |
| [0002](./0002-backend-provider.md) | Postgres on Supabase (Docker for local development). Narrowed by 0012. | Replaced by 0035 |
| [0003](./0003-feature-folders.md) | Group code by feature; layers only use the layers below | Accepted |
| [0004](./0004-testing.md) | Jest for logic, Maestro for screens, checks on every change | Accepted |
| [0005](./0005-docs-website.md) | Documentation website with diagrams (VitePress + Mermaid), local only | Accepted |
| [0006](./0006-quality-tooling.md) | TypeScript strict, ESLint rules, Prettier | Accepted |
| [0007](./0007-dependency-maintenance.md) | Keep tools updated with locked versions, audits and Dependabot | Accepted |
| [0008](./0008-realtime.md) | Live things use realtime; static facts use normal requests | Accepted (provider replaced by 0035) |
| [0009](./0009-liquid-glass.md) | Liquid Glass: use the system's, with a solid fallback | Accepted, updated by 0042; rule 1 partly updated by 0061 |
| [0010](./0010-tablet-rotation.md) | Phones stay upright, tablets may rotate | Replaced by 0082 |
| [0011](./0011-expo-go-until-needed.md) | Use Expo Go until a development build is needed | Accepted |
| [0012](./0012-nestjs-api-on-aws.md) | Our own NestJS API on AWS, with Supabase behind it | Partly replaced by 0035 |
| [0013](./0013-sign-in-and-biometrics.md) | Email and password first, then optional Face ID or fingerprint | Accepted |
| [0014](./0014-bottom-navigation.md) | Bottom navigation: the system's native tab bar (Liquid Glass) | Accepted, partly updated by 0040; icons replaced by 0048; public tabs updated by 0059; public bar replaced by 0061 |
| [0015](./0015-welcome-screen.md) | A welcome screen with the website's three photos before the tabs | Accepted |
| [0016](./0016-sign-in-sheet-and-rounded-fields.md) | Sign in as a bottom sheet, with rounded fields | Accepted |
| [0017](./0017-profiles-roles-and-dev-admin.md) | Profiles with two roles, and a practice admin account that exists only on this computer | Accepted (moves to AWS with 0035) |
| [0018](./0018-automatic-checks-on-github.md) | Automatic checks on GitHub (GitHub Actions) on every push and pull request; skipped when only `.md` files change (update 2026-12-19) | Accepted |
| [0019](./0019-ai-tools.md) | AI tools: official Expo and Supabase skills, Supabase docs and Maestro MCP, shared with the team | Accepted (`supabase` skill and Supabase docs MCP removed 2026-12-16) |
| [0020](./0020-fonts.md) | Fraunces for titles, the phone's own font for text | Accepted |
| [0021](./0021-members-area-before-backend.md) | Members' area built before real sign-in, open only in the development build | Accepted |
| [0022](./0022-photo-picker.md) | Expo's photo picker for profile and cover photos (library only, no camera) | Accepted (cover part superseded by [0038](./0038-account-is-settings.md)) |
| [0023](./0023-in-app-language-switch.md) | English / Arabic switch inside the app, saved with `expo-sqlite`, restart with `reloadAppAsync` | Accepted, partly replaced by 0044 |
| [0024](./0024-launch-animation.md) | Launch: brand launch screen, then the crest glides into the Welcome screen (2 s, a tap skips) | Accepted |
| [0025](./0025-in-app-motion.md) | Motion inside the app: iPhone zoom into horses (posts slide in), heart pop, double-tap like, comments and Home rise in | Accepted |
| [0026](./0026-videos-in-posts.md) | Videos in posts with `expo-video`: silent, on repeat, only while on screen | Accepted |
| [0027](./0027-trainer-and-owner-roles.md) | Trainer and owner roles: trainers see their own things, owners see every trainer; development sign-in chooses one | Accepted |
| [0028](./0028-real-sign-in.md) | Real sign-in: the database puts the role, trainer and name in the sign-in pass; the pass is kept in secure storage | Accepted (sign-in moves to Cognito with 0035) |
| [0029](./0029-sample-video-updates.md) | Sample video updates: every trainer, free-licence Mixkit clips only, clearly marked | Replaced 2026-12-16 (updates come from our server) |
| [0030](./0030-tap-to-play-videos.md) | Update videos play only when tapped, with sound; full screen with the phone's player, which may turn sideways | Accepted |
| [0031](./0031-page-dots.md) | Page lines that follow the finger on Latest results and post photos (width change allowed as an exception) | Accepted |
| [0032](./0032-trainers-add-their-races.md) | Trainers add their own races (own horse sheet, the phone's date picker from `@expo/ui`); since 2026-12-15 our server keeps them, and the same horse, day and race name cannot be added twice | Accepted |
| [0033](./0033-trainers-add-their-horses.md) | Trainers add their own horses (name required; country, year foaled, sex optional); since 2026-12-15 our server keeps them, and the photo waits for our photo storage | Accepted |
| [0034](./0034-seen-by.md) | "Seen by": only the trainer who posted sees which members pressed Play, and when; kept on our server since 2026-12-16 | Accepted |
| [0036](./0036-owner-filters.md) | Owner filters: search bar with a filter button, quick chips (All, Unseen, recent trainers), full-screen trainer list; kept on the phone | Superseded by 0039 |
| [0037](./0037-owner-races.md) | Owners see Races one trainer at a time (round buttons); the website calendar screen is removed | Accepted, updated by 0039 and 0043 |
| [0038](./0038-account-is-settings.md) | Owners' and the admin's Account is Settings, shown directly; nobody changes a cover (one Al Leith background); Edit profile is the photo only; a trainer's own profile is made from their account (2026-12-15) | Accepted |
| [0039](./0039-one-filter-sheet.md) | Owner filters: a search bar, one round Filter button beside it, one sheet (trainers in team order) and a line saying what is on | Accepted, Races part updated by 0043 |
| [0040](./0040-icon-menus-and-trainer-plus.md) | Menus show icons only (names kept for screen readers); trainers get a + in the middle that opens New update; Android horse icon | Accepted, owners' menu updated by 0045, icons by 0048 |
| [0041](./0041-comment-length-check.md) | Comment length is checked automatically: `npm run comments:check` fails on any code comment over 2 sentences | Accepted |
| [0042](./0042-buttons-over-a-scrolling-cover.md) | Buttons over a scrolling photo or cover: a bar fades in behind them once the photo has gone (glass or plain), with the page's name | Accepted |
| [0043](./0043-owner-races-all-trainers.md) | Owners see every trainer's races in one list, soonest first; "Filter and sort" sheet with Clear all, sorts and trainer ticks | Accepted |
| [0044](./0044-language-switch-keeps-session.md) | Changing the language keeps you signed in: same direction applies at once; English/Arabic reloads once and returns to Language; sign-in is restored before the first screen | Accepted |
| [0045](./0045-owner-trainers-tab.md) | Owners and the admin get a Trainers tab in the middle of the menu (where trainers have the +); "See all" on Updates switches to it | Accepted |
| [0046](./0046-local-test-notifications.md) | Test notifications on the phone now (local, development builds only, no push permission); real push later with SNS and a paid Apple account | Replaced by 0102 |
| [0047](./0047-back-everywhere.md) | Back everywhere: links open in their own tab (`+native-intent`), Back buttons check their own stack (`useBack`), settings pages return to Settings | Accepted |
| [0048](./0048-phosphor-icons.md) | One icon set on both phones: Phosphor, outline (Regular) and solid (Fill) when chosen; menu icons are Phosphor pictures | Accepted |
| [0049](./0049-nestjs-api-setup.md) | Our API: NestJS 12, Drizzle with SQL migration files, Zod input checks, PostgreSQL 18 | Accepted, built |
| [0050](./0050-api-sign-in-and-permissions.md) | Our API's sign-in and permission checks: NestJS's own packages, closed until Cognito | Accepted, built |
| [0051](./0051-api-protection.md) | Our API's rate limits, security headers, CORS and address list | Accepted, built |
| [0052](./0052-over-the-air-updates.md) | Quick fixes over the air with `expo-updates`, matched to builds by fingerprint | Accepted, waits for `eas init` |
| [0053](./0053-android-floating-capsule.md) | Android's bottom menu is a floating capsule drawn by the app; iPhone keeps Liquid Glass | Accepted, built; updated by 0061 (public menu on both phones) and 0069 (members' menu floats on both phones) |
| [0054](./0054-aws-development-in-stockholm.md) | AWS development in the Stockholm project until advanced features are activated for the live setup in the UAE | Accepted |
| [0055](./0055-eas-observe.md) | Speed numbers from real phones with EAS Observe (start-up, each screen, errors) | Accepted |
| [0056](./0056-3d-tab-icons.md) | 3D icons in the bottom menus: grey, glossy navy when chosen (cream in dark mode), made in Blender from Phosphor's shapes | Replaced by 0058 |
| [0057](./0057-cognito-sign-in-library.md) | The app signs in to Cognito with amazon-cognito-identity-js version 10 (SRP, pinned version), the pass kept in secure storage; Amplify is the fallback | Accepted, proven on both phones; sign-in not switched yet (#128) |
| [0058](./0058-flat-tab-icons-again.md) | Flat Phosphor icons in the bottom menus again (outline, solid when chosen); the 3D pictures are removed | Accepted |
| [0059](./0059-public-menu-sign-in-and-search.md) | Public menu is Home, Team, Wins, Sign in; Search moves to a button beside the bell on Home | Accepted, built |
| [0060](./0060-invite-members-through-our-server.md) | Inviting members: the app asks our server, which asks Cognito with a borrowed role (no AWS key); account made quietly, saved, then emailed | Accepted, built; what Invite asks for updated by 0063 |
| [0061](./0061-public-menu-shrinks-on-scroll.md) | Public menu is one app-drawn capsule on both phones (real glass on iPhone) that shrinks while scrolling, like Instagram; hold and slide to switch tabs | Accepted, built; updated by 0062 on iPhone with iOS 26 or newer, and by 0069 (members get it too) |
| [0062](./0062-apple-tab-bar-on-its-own.md) | On iPhone with iOS 26 or newer the public menu is Apple's own tab bar, used on its own in our small module so every icon stays while it shrinks | Accepted, built |
| [0063](./0063-public-content-and-app-accounts-apart.md) | Public content (Team page trainers, public horses, wins, race calendar) and the app's people (accounts and their data) kept apart: one database, two schemas; an account is no longer linked to the Team page, and Invite asks only full name, email and role | Accepted; built in our API with the `app` schema, in the app's Invite and in the app's sign-in (issue #200); the `content` schema (issue #198) still to do |
| [0064](./0064-skeleton-loading.md) | While a screen loads from our server, a shimmer in the shape of the content: only after 0.3 seconds, still with Reduce Motion, content fades in, saved copy shown at once, error with "Try again" | Accepted, built on the owners' Races (2026-12-15) |
| [0065](./0065-short-words-check.md) | Words on screen are short and said once: limits per kind (button, title, label, note, explanation), no filler or repeats, checked by `npm run words:check`; 53 older texts listed to shorten screen by screen | Accepted |
| [0066](./0066-account-deletion.md) | Account deletion: a member deletes their own account in Settings, right away with their password; posts, comments, likes and a trainer's horses and race entries go, the public records stay; a deleted account cannot be brought back | Accepted, built 2026-12-20 (issue #205); the website request page is still to build |
| [0067](./0067-server-data-tanstack-query.md) | Lists from our server load through TanStack Query: a saved copy in memory shown at once, quiet refresh after 30 seconds, two more tries after a lost connection, wiped at sign-out; screens get lists through hooks in `src/lib/api` | Accepted, used by the owners' Races (2026-12-15) |
| [0068](./0068-website-builds-only-when-it-changes.md) | The website builds on Vercel only when a change touches `client/`; other changes show "Canceled by Ignored Build Step", a green check | Accepted (set in Vercel, 2026-12-15) |
| [0069](./0069-members-menu-floats.md) | The members' menu (trainer, owner, admin) is the same floating menu as the public pages, on iPhone, Android and iPad; one menu file ([issue #230](https://github.com/scottii333/al-leith-racing/issues/230)) | Accepted; built 2026-12-16 (floats, and shrinks while the main pages scroll) |
| [0070](./0070-filled-input-fields.md) | Boxes you type in or choose from get a soft fill (`field`), a thin edge (`field-edge`, at least 3 to 1) and 16-point corners, with the name above; navy or red edge and outer line while typing or wrong. Option B, a filled capsule with no edge, failed WCAG 1.4.11 | Accepted; built in two steps: form boxes (2026-12-15), then search bars, comment and caption boxes (2026-12-16, [issue #239](https://github.com/scottii333/al-leith-racing/issues/239)) |
| [0071](./0071-saved-toast.md) | After a save our server kept, a short navy toast with a tick ("Horse added") slides down at the top for 2.5 seconds; a failed save stays inside the form, never in a toast. Option C, at the bottom, was not chosen | Accepted; built for Add a horse, Add a race and Correct name (2026-12-16) |
| [0072](./0072-keyboard-controller.md) | Every form scrolls inside one shared `FormScroll` (react-native-keyboard-controller 1.22.7), so the box being typed in stays above the keyboard, inside sheets and on Android too; Comments use its `KeyboardAvoidingView`. React Native's own keyboard avoiding was not chosen | Accepted; built for every form (2026-12-16) |
| [0073](./0073-race-page.md) | One race on its own page, opened from a race card or a new-race notification: a navy race ticket (racecourse, name, date, how soon; time, distance and class or "Not added yet"), then the horse (opens its page) and, for owners and the admin, the trainer. Races got its own page history. Options B (like the horse page) and C (a sheet over Races) were not chosen | Accepted; built 2026-12-16 |
| [0074](./0074-trainer-edits-and-removes-a-race.md) | A trainer edits or removes their own race from its page: a "…" opposite Back opens the phone's own menu (Edit race, Remove race in red); Remove asks first, then "Race removed", with no Undo. Options B (buttons under the ticket) and C (rows at the bottom) and an Undo were not chosen | Accepted; built 2026-12-16 (#284) |
| [0075](./0075-reports.md) | Members report an update, a comment or an account to the system admin, with a reason (spam, abuse, false, other) and up to 500 letters (required for other); owners report updates, comments and accounts, trainers comments on their own updates and accounts; never their own things; the system admin does not report and cannot be reported; once while open; every system admin is notified, nobody else, and the reporter is never named to the person reported. Personal blocking and telling the reporter the outcome were not chosen | Accepted; step 1 (our server) built 2026-12-16 (#206) |
| [0076](./0076-community-rules.md) | Every member (owners, trainers, the system admin) agrees to the community rules once, after Set your password and before the members' area; our server keeps when and which version (`COMMUNITY_RULES_VERSION`, today 1), and raising the version asks everyone again. The words live in the app. `GET /me` answers `rulesToAccept`; `POST /me/community-rules` takes only the current version (otherwise 409) and keeps the first time. Our server refuses comments, races and horses before agreeing (403 `community_rules_not_agreed`), and the app then asks `GET /me` again and shows the rules (#318) | Accepted; our server and the app's screen built 2026-12-16 (#206), the app's answer to the 403 built 2026-12-18 |
| [0077](./0077-trainer-edits-and-removes-a-horse.md) | Only the trainer who added a horse edits or removes it (owners and the admin 403, another trainer 404); an edit replaces the whole horse and a new name gives a new link, but a horse with wins keeps its name (only the system admin corrects it); a horse with races can be removed, its races and updates hidden with it; the same name can be added again after a removal; no notification | Accepted; step 1 (our server's edit and `addedBy`) built 2026-12-16 and step 2 (our server's remove and the admin's restore, with the database change) built 2026-12-18 (#285) |
| [0081](./0081-each-trainers-horses-are-their-own.md) | Every trainer's horses are their own: the same name may exist for two trainers, each with their own record and races; the link includes the trainer; races, R3 and R7 stay as they are. Owners and the admin see one card for each trainer's record | Accepted (2026-12-18), not built (#235) |
| [0082](./0082-phones-only.md) | Phones only: no tablet is designed, built, tested or listed for; the app is always upright | Accepted |
| [0080](./0080-welcome-starts-by-sliding-only.md) | The Welcome screen starts the app by sliding only, no tap. A known gap against WCAG 2.2 criterion 2.5.7, accepted by the owner; screen readers keep their own "activate" | Accepted (2026-12-18) |
| [0079](./0079-role-is-fixed-at-the-invite.md) | A role is fixed at the invite: no one changes it. A wrong role is fixed by deleting the account and inviting the person again with the same email (Delete is issue #205) | Accepted |
| [0078](./0078-open-a-page-once.md) | A page opens once, however fast the taps: one app-wide lock (`useOpenScreen`, `guardLinkPress`) ignores every other open for 0.6 seconds after a page opens. Chosen over Expo Router's `dangerouslySingular` (changes Back history) and a wait per button (two different pages could still stack up) | Accepted; built 2026-12-16 (members' updates) and 2026-12-18 (every other page, issue #317) |
| [0083](./0083-hybrid-ui-architecture.md) | How screens are built: our own components with NativeWind and one file of design values, Reanimated for motion, and the phone's own controls (menus, pickers, sheets, switches) through Expo UI: SwiftUI on iPhone, Material 3 on Android. Says where the bottom menu and Liquid Glass come from | Accepted |
| [0090](./0090-change-password-in-the-app.md) | A signed-in member changes their password by calling Cognito from the app (current password checked by Cognito, member stays signed in); adds one call to what the app may ask Cognito directly | Accepted |
| [0085](./0085-updates-with-photos-videos-and-a-feeling.md) | An update holds 1 to 5 photos or videos and an optional feeling; the horse and feeling are chosen in the phone's own menu. Replaces 'video only' | Accepted |
| [0084](./0084-face-id-question-after-sign-in.md) | After the first password sign-in the app asks once, "Use Face ID next time?" (on Android: fingerprint or face), with Not now and Turn on. Once for each person on each phone | Accepted |
| [0086](./0086-comment-replies.md) | A comment can have replies, one level only: a reply to a reply is refused (also by the database); removing a comment hides its replies and restoring brings them back; the count on an update includes replies; a reply tells the writer of the comment it answers | Accepted |
| [0087](./0087-horse-details.md) | A trainer can give a horse a breed (Thoroughbred, Arabian, Quarter Horse or Other), a colour, a sire and a dam, all optional; the database repeats every limit; the server is built, the app is planned | Accepted |
| [0088](./0088-trainer-wins.md) | A trainer adds, edits and removes the wins of the horses they added, in a record of their own (`horse_wins`) that never feeds the public Wins page; at most 200 per horse; a horse with a win keeps its name; Arabic of trainer content postponed to the end; the server is built, the app is planned | Accepted |
| [0089](./0089-horse-and-profile-photos.md) | A horse gets one photo, set by the trainer who added it, and every member one photo of their own: the phone uploads straight to private storage with a short link, then our server checks the file and keeps its name; reads show a one-hour `photoUrl`; the database keeps each photo inside its owner's folder; old files wait for the clean-up job; the server is built, the app is planned | Accepted |
| [0091](./0091-updates-stay-when-a-horse-is-removed.md) | An update stays visible when its horse is removed, with no horse name (replaces point 2 of 0077) | Accepted |
| [0092](./0092-cms-for-public-content.md) | A CMS for public content: the system admin adds, edits, hides and orders the wins, the Team trainers, the stable's horses and the stable numbers; the app reads them from one public `GET /content`, with a bundled offline snapshot, both languages typed by the admin, live at once with hide, and 1-hour signed photo links | Accepted |
| [0093](./0093-app-builds-per-environment.md) | The app is built three ways (development, preview, production) from one `APP_VARIANT` setting, preview is its own app, and a build stops when it is given the wrong server or sign-in pool | Accepted |
| [0094](./0094-network-and-database-as-code.md) | The network (two zones, isolated database rooms, no NAT Gateway, S3 shortcut, least-privilege doors) and the PostgreSQL 18 database (encrypted, TLS only, backups, second copy in production) are written as code in `infra/` | Accepted |
| [0095](./0095-sign-in-pool-as-code.md) | The sign-in pool is written as code in `infra/` (same settings as the hand-made development one; SES for production waits in Frankfurt) | Accepted |
| [0096](./0096-media-bucket-as-code.md) | The private photo and video bucket is written as code in `infra/`; files stay on short-lived S3 links, with no CloudFront for files yet | Accepted |
| [0097](./0097-how-an-account-is-deleted.md) | How a member's own account is deleted: the app makes them type the password again through Cognito, our server checks it was typed in the last 5 minutes, erases their data in one database step, then deletes the Cognito account and their files; the last system admin is refused | Accepted (server and app built) |
| [0098](./0098-server-as-code.md) | Our server is written as code: a small x86 Fargate container with a placeholder image, in the public rooms behind its own door, no NAT Gateway and no private-link endpoints (about 80 a month saved); production database db.t4g.small with a second copy | Accepted (part 1) |
| [0099](./0099-deploy-pipeline.md) | GitHub deploys the server with a one-hour AWS pass (OIDC, no stored keys) limited to this repository, one workflow, `main` and the place's own role; `cdk deploy` and app builds stay with the owner | Accepted |
| [0100](./0100-sample-data-only-in-preview.md) | Sample data and test accounts live only in preview: every server says which place it is (`APP_ENV`), and the one command that makes sample members, horses, races and updates refuses to run anywhere else; it never makes a sign-in account | Accepted |
| [0101](./0101-two-database-users.md) | Three database users: the master only makes the other two at each release, an owner runs the change files, and the running server uses a user that cannot build, change or empty anything and can only read and add to the admin record | Accepted |
| [0102](./0102-real-push-notifications-iphone-first.md) | Real push notifications, iPhone first, tried in development through Apple's own push address and Amazon SNS; the Test notifications page was deleted first, at the owner's request | Accepted |
| [0104](./0104-preview-in-stockholm-on-the-credits.md) | Preview (for testers) runs in its own AWS project in Stockholm on the free credits, made before "Activate advanced features"; production stays in the UAE; the app checks each build's sign-in Region and reads `api-preview` as a preview address |
| [0103](./0103-popup-cards-match-the-input-boxes.md) | The cards under choice, year, date and time boxes have the fill and thin edge of the input boxes, on every phone, light and dark; dialogs such as the Face ID question stay Liquid Glass | Accepted |
| [0035](./0035-aws-only.md) | AWS only: Cognito, NestJS on ECS Fargate behind API Gateway (lean), RDS PostgreSQL, S3 + CloudFront, AppSync Events, SNS push, SES; no Supabase | Accepted, partly built (Cognito sign-in and our API in development; Supabase removed 2026-12-16) |

## Template for a new decision

Copy into `NNNN-short-name.md`. Keep it under one screen, in plain words, and add a row above. Every new tool or pattern needs one **before or while it is added**, and the project owner is told the same pros and cons in chat.

```
# NNNN — Title
**State:** Proposed | Accepted | Replaced by NNNN   **Date:** YYYY-MM-DD

**In plain words:** one to three sentences anyone can follow.

## What we decided
## Pros (what we gain)
## Cons and risks (what it costs)
## Other options we turned down, and why
## Reconsider when
```
