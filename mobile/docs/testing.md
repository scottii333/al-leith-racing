# Testing and "done"

**In plain words:** we check in steps. The fast checks (about 7 seconds) run on every change. The slow checks (screen tests that tap through the app, and the full set of phones) run when a feature is finished or before a release, not after every small edit. A change is **not finished** until the checks for its step pass. If something fails, we say so plainly instead of hiding it. Many small fast checks catch most mistakes; a few slow checks that tap through the real app catch the rest (the "test pyramid").

## Before you test

Everything tested on a phone is written down in one log, so nobody repeats a test that is still good. From `mobile/`:

1. **Look first:** `node scripts/what-to-test.mjs` lists what is still good, what to test again (with the changed files that caused it) and what was never tested. `--since main` lists only what your branch touches.
2. **Test only what it says.** Never repeat what is still good.
3. **Write every result down, a fail too:** `node scripts/what-to-test.mjs --record sign-in android pass "a short note"`. The phones are `ios26`, `ios27`, `android` and `real`. It notes today and the commit you are on, so commit first and record from the version that was on the phone. Then commit the log and the page.
4. **"Shared parts changed"** (the menu, sign-in, colours, packages, phone settings) means one full round before a release, not a full round after every change.

The page to read is [test-status.md](./test-status.md). The log is `.maestro/test-log.json`: a new screen test, or a new check that only a person can do, gets its entry there, with the files whose change means "test again" (`covers`) and the phones it must pass on. A logic test fails when an entry or a file is missing. Why: [decision 0124](./decisions/0124-a-log-of-what-was-tested.md).

## The layers of checking

| Layer | What it catches | Command | State |
|---|---|---|---|
| Type, rule and style checks | Wrong types, broken structure rules, hard-coded colours or words, long or tangled functions, comments over 2 sentences, stale diagrams | `npm run check` (includes the next row) | Built |
| Logic tests (Jest) | Wrong answers in logic: translations, colour readability, sizes, the full-screen video rotation, later sign-in checks and data handling | `npm test` | Built: 256 test files (2026-12-23) |
| Automatic check on GitHub | The same as the first row, on every push to `main` and every pull request that touches the app, so nobody can forget. Skipped when only `.md` files change | Runs by itself (`.github/workflows/mobile-check.yml`, started by `checks.yml`) | Built ([decision 0018](./decisions/0018-automatic-checks-on-github.md), [0119](./decisions/0119-one-check-before-a-merge.md)) |
| Package health | Wrong versions, bad settings | `npx expo-doctor`, `npm run deps:check` | Built |
| Screen flows (Maestro) | What a person sees and does, in both languages | `maestro --device <simulator-id> test .maestro/` (development build installed, `npx expo start` running) | Installed (v2.12.1). When each one last passed: [test-status.md](./test-status.md) |
| Live check by the coding assistant (agent-device) | Whether a change looks and works right on the running app while it is being built: what is on screen, one tap through, logs, speed | `agent-device snapshot -i --platform ios --device "iPhone 17 Pro Max"` (reads the screen already open, launches nothing), or the `agent-device` tools in `.mcp.json` | Installed (0.22.4, pinned), first read of the screen **passed on the iPhone 17 Pro Max simulator, 2026-12-15**. It does not replace a Maestro flow ([decision 0019](./decisions/0019-ai-tools.md)) |
| Look on devices | Layout on the smallest and the largest phone, light/dark, Arabic | Simulators and emulators. See [responsive.md](./responsive.md). | Manual |

## Some of what the logic tests check

- **Translations:** English and Arabic words come back right, and a missing word shows its name instead of a blank.
- **Colours:** every text and background pair in light **and** dark meets the accessibility contrast level (WCAG AA, at least 4.5 to 1; box edges at least 3 to 1).
- **Sizes:** buttons and fields are at least 44 points tall, and the form stops at 480 wide.

## Testing the app on the server's own answers

The server's tests save its real answers in `backend/samples/`, and the tests in `src/lib/api/samples/` give those files to the app's readers and senders. So a box that is renamed on one side only fails here. Why: [decision 0120](./decisions/0120-the-app-is-tested-on-the-servers-own-answers.md).

- **A sample test fails after a server change:** the answer is right and the app is behind. Change the reader or the sender, never the file in `backend/samples/`: only the server's tests write it ([how](../../backend/docs/testing.md#samples-for-the-app)).
- **It fails after an app change:** the app now asks for something the server does not take. Fix the app, or change the server first.
- **A new address:** add its sample on the server side, then read it here. `sampleBook(file).ask('name', ({ call }) => loadHorses(call))` answers with the sample, and fails unless the app asked for exactly that address with that body.
- Write the expected values in full, so a box that is no longer read is seen. The last test of each file, "reads every sample", fails when one is not used.

Run them alone with `npx jest samples`. They need no server and no database.

## Testing realtime and push notifications while developing

| What | How we test it in development | Needs |
|---|---|---|
| **Realtime** | Use the AppSync Events channel in the development AWS account, open the app on two simulators, publish a test message (our API or the AppSync console), and watch the other screen update. Also test: lose the connection, go to the background and come back. | Development AWS account |
| **Push: the app's reaction** (permission asked, token saved, tapping opens the right screen) | On the iOS simulator, a test message dropped in with `xcrun simctl push` | Development build, no Apple account |
| **Push: the full trip** server to phone (our API → Amazon SNS → Apple or Google) | **Android emulator with Google Play** plus a free Firebase project (FCM, which SNS sends through) works end to end. **iOS needs a real iPhone and a paid Apple Developer account**, or Expo's docs list the iOS Simulator (Xcode 14+) as a test target: we will check which parts work when we build it. | `expo-dev-client`, `expo-notifications`, and Firebase for Android |

Realtime is planned, not built. Push is built for iPhone, with logic tests in the app and server; new-win and new-horse pushes reached a real iPhone in Preview on 2026-12-25 (a tap opening its page is not tried yet), and Android push is not built. Maestro can check what appears on screen after the event arrives. When testing by adding a horse, use a new name each time: the same trainer adding the same name within 24 hours is not announced.

## When each check runs

| When | What must pass | About how long |
|---|---|---|
| **Every change** | `npm run check` (types, lint, format, comment length, short words, logic tests, generated docs). Seen working on one simulator (iPhone 18 Pro) in the themes and languages it touches. New or changed **logic** gets its logic tests in the same change. | Seconds |
| **A feature is finished** (it works from start to end) | Everything above, plus: its Maestro flow is written or updated and passes; its docs and **Flow** diagram are updated; `npx expo-doctor` passes. | Minutes, once per feature |
| **Before a release, at a milestone, or when the owner asks** | Everything above, plus: all Maestro flows pass and the full device set in [responsive.md](./responsive.md) is checked. | About an hour |

**Never deferred:** sign-in, security, permissions, money and anything that saves or deletes data get their logic tests in the same change as the code, not later. These are the mistakes that hurt people.

**Why not test only at the very end?** Bugs pile up, and it gets hard to tell which change caused which one. The fast checks cost seconds now and save hours later. The slow checks wait because screens change a lot while they are being built, so a screen test written too early has to be rewritten again and again.

## Definition of done

**A change is done** when:

1. `npm run check` passes.
2. New or changed logic has logic tests.
3. It was seen working on one simulator (iPhone 18 Pro), in light **and** dark, and in Arabic if it shows words. The code follows the layout rules in [responsive.md](./responsive.md) (safe areas, no fixed widths, token styling) so other phones do not break.
4. Anything that failed or was skipped is reported honestly, not hidden. Each report says which slower checks are still to do.

**A feature is done** when its changes are done and:

5. Its Maestro flow in `.maestro/` is written or updated and passes, its result is written down ([Before you test](#before-you-test)), and `npx expo-doctor` passes.
6. The docs and diagrams are updated: the feature doc, its **Flow** diagram, `data-flow.md` and `system-overview.md` if data or parts moved, `docs/README.md`, and [spec.md](./spec.md) if a feature, rule or permission changed (a new rule gets its number and the test that checks it). Then run `npm run docs:generate`.

**A release is ready** when every feature is done and:

7. All Maestro flows pass and the full device set in [responsive.md](./responsive.md) was checked in light and dark, Arabic and larger text.

## Rules for tests

- Tests sit next to the file they test and end in `.test.ts`. Write them in plain words: the name says what should happen ("shows the key itself when a word does not exist").
- Test what a person can see and do, not how the code is arranged inside.
- A bug fix starts with a test that fails because of the bug.
- Never delete or weaken a test just to make it pass. If a rule was wrong, change it on purpose and explain why.

## Device checklist for a screen

- Smallest phone and large phone: nothing overlaps, nothing is cut off, no sideways scrolling.
- Larger system text size: still readable and usable.
- Screen reader: every control has a role and a spoken label.
- Reduced motion: animated things show a still state.
- Touch targets at least 44×44.

## Working beside Midline Hub on one Mac

The company's two apps are often open on this Mac at the same time, each with its own Claude session. To keep them apart (agreed 2026-12-12):

| | Al Leith Racing | Midline Hub |
|---|---|---|
| iPhone simulator | iPhone 17 Pro Max | iPhone 17 Pro |
| Android emulator | `Pixel_8_API_35_ALR` (emulator-5556) | `Pixel_8_API_35` (emulator-5554) |
| Dev server (Metro) | `npx expo start --port 8082` | port 8081, and its API on 4000 |

- **Also look on the newest iOS:** a change to turning, keyboards, sheets or the bottom menu is checked on an iOS 27 simulator too. The game's double turn (2026-12-24) did not show on iOS 26.5.
- **Open the app on the 8082 server:** `alleithracing://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8082`, after `adb -s emulator-5556 reverse tcp:8082 tcp:8082` on Android. Always name the device (`adb -s emulator-5556`, the simulator's ID). Never stop the other app's server or devices.
- **A new route file** (for example a new `_layout.tsx`) is only seen after the dev server restarts with `--clear`. If a new file still "cannot be resolved", reset the file watcher for this folder: `watchman watch-del <repo>` then `watchman watch-project <repo>`.
- **Maestro flows** open the 8082 server by default. To use another server, pass it in, URL-encoded: `maestro test -e DEV_SERVER=http%3A%2F%2Flocalhost%3A8081 .maestro/wins.yaml`. The welcome slide is dragged slowly (`start: 13%`, `end: 97%`, `duration: 1500`), which works on iPhone and on emulator-5556.
- **Each flow starts from a known state:** it signs out whoever is signed in before signing in as its own account, so flows pass in any order. Every flow that signs in uses the shared steps in `.maestro/shared/sign-in-as.yaml` (or `sign-in-form.yaml` when it signs in partway through) with a development account (issue #226). Those steps also pass the Community rules screen when it shows, by scrolling to I agree and tapping it (`.maestro/shared/agree-to-rules.yaml`), which our server keeps; an app left open on that screen is signed out instead. The flow names the account's email, and the development password is passed in when the tests run (`-e PASSWORD=…`), never written in a file. `sign-in.yaml` checks the form itself and takes the email too (`-e EMAIL=…`). `forgot-password.yaml` needs no account at all: a made-up email reaches step 2 of Forgot password, and the flow checks the 60-second wait on Send a new code (about 2 minutes). On an iPhone the first sign-in of each account also shows "Get notifications?", which the shared sign-in steps dismiss with Not now (`.maestro/shared/dismiss-push-question.yaml`). These flows need our API running. The feed comes from our server since 2026-12-16, so the flows that read updates (`members-home.yaml`, `posts-and-settings.yaml`, `owner-reactions.yaml`, `seen-by.yaml`, `owner-feed.yaml`) need the development trainer's 6 test updates, added once with `npm run db:seed:dev` in `backend/`. They name no horse of those updates, only Karl Burke. Comments are on our server since 2026-12-17 and stay between runs, so the flows tap "Add a comment…" or "View all N comments", and `owner-reactions.yaml` signs in again to see its comment is still there. Views are on our server since 2026-12-16, so in `seen-by.yaml` the owner's Play shows up in Karl Burke's Seen by sheet as "now" after he signs in, and `owner-feed.yaml` checks Unseen from `seenByMe`. Likes are on our server since 2026-12-16 and stay between runs, and the test data already likes some updates, so `posts-and-settings.yaml` and `owner-reactions.yaml` like through the shared steps in `.maestro/shared/like-update.yaml`, which take an earlier like off first (updated, not run yet). These five were updated for our server's updates on 2026-12-16 but not run yet. `trainer-horses.yaml` adds a horse with a new made-up name on every run and our server keeps it, so the other flows never expect an exact number of horses (and `edit-remove-horse.yaml` removes the one it adds). `trainer-races.yaml` likewise adds a race with a new made-up name for the trainer's first horse on every run (since 2026-12-15), so the trainer needs at least one horse of their own, and no flow expects an exact number of races.
- **Community rules flow (development only):** `.maestro/rules-reset/community-rules.yaml` checks the Community rules screen itself, so it needs an account that has not agreed yet. Our server keeps an agreement for good, and the other flows agree on the way in, so this flow sits in its own folder (and carries the tag `rules-reset`): `maestro test .maestro/` runs only the flows at the top of the folder, as with `shared/`, and never runs it. Before each run, clear the development admin's agreement in the practice database on this computer, with our API's Docker database running:

  ```sh
  docker exec alr-backend-db-1 psql -U alr -d alr -c "update app.profiles set rules_accepted_at = null, rules_version = null where email = 'appdev@midline-investment.com';"
  ```

  It must answer `UPDATE 1`. Development only: never run it against any deployed database. Then run the flow on its own (the command is at the top of the file).
- **"Enable Dictation?" over the app:** a flow tapped the menu while the keyboard covered it, and hit the keyboard's microphone key. Close the keyboard first (tap plain words such as the page title), then tap the menu. Every flow after it fails until Not Now is tapped on that simulator.
- **The Updates tab's red number (issue #296):** owners and the admin may see "Updates, 3 new" as the tab's name, so a flow taps the tab with `'Updates(, .+ new)?'`, never `'Updates'` alone. `horses-and-profiles.yaml` checks the number goes away once Updates is open.
- **Known emulator quirk:** `Pixel_8_API_35_ALR` uses Gboard's floating keyboard, where Maestro's `hideKeyboard` acts as Back. `posts-and-settings.yaml` then closes the comments sheet one step too far.
- **agent-device** finds every simulator and phone on this Mac, including Midline Hub's and the owner's own iPhone, so always name ours (`--platform ios --device "iPhone 17 Pro Max"`, or `--device Pixel_8_API_35_ALR` on Android). It never signs in with a real password, never taps anything that saves data without the owner's go, and its screenshots stay outside the repository. `agent-device close` ends its session and leaves the app running.
- **A real iPhone:** see "Try it on your own iPhone" in [releasing.md](./releasing.md).

## Notes

- The app now runs as a development build, so the real right-to-left Arabic layout can be checked. Screens built before 2026-11-06 were made in Expo Go and still need that check.
- Maestro flows use the app's own ID, `appId: com.alleithracing.app`. They open the development build on the dev server (`DEV_SERVER`, URL-encoded, default `http://localhost:8082`) with Expo's floating tools button hidden (`__expo_disable_fab=1`), because it sits over the Sign in button, and close Expo's developer menu if it appears.
- **Screen test gotchas (2026-11-08):** pages under the current one stay loaded, so a label that repeats (for example "Open Karl Burke's profile" on Home and in the Community) can match a hidden copy: tap by `id` (`testID`) instead. The phone ignores taps while a page slides, so wait (`waitForAnimationToEnd`) after Back. Going back to a page whose search box was in use reopens the keyboard over the tab bar: `hideKeyboard` before tapping a tab. Maestro's `doubleTapOn` taps more than 400 ms apart, too slow for our 300 ms double-tap, so the double-tap like is checked by hand.
- **Android gotchas:** Cognito's password check takes over 10 seconds on the emulator (the wait is 30 seconds), `hideKeyboard` already acts as Back there, a tap puts the cursor mid-text (so `sign-in.yaml` reopens a fresh form), some labels differ ("Clear query" for the search X, "Sign in with fingerprint or face"), and the floating menu can cover a card at the bottom (so `trainer-horses.yaml` centres it first). Run `adb reverse` for ports 8082 and 3000 again after each restart of the emulator. It starts with no photos: `adb -s emulator-5556 push <photo>.jpg /sdcard/Pictures/` adds some.
- **What a flow leaves in the development data:** `admin-record.yaml` adds two lines to the Admin record, which cannot be erased. `cms-horses.yaml` leaves one new hidden horse, whose name can be used again. `new-update.yaml` adds one real update and two files. `cms-wins.yaml` never adds a win (a new win of a recent race is told to every member, and no win can be deleted), but a run that stops half way can leave the Prix de l'Abbaye de Longchamp win hidden: bring it back by hand.
- **Gotchas of the four Content flows (2026-12-20):** the label of a box and the box carry the same words, so a flow taps the second match (`index: 1`). The phone's own Hermes engine has no `Intl.Segmenter`, which crashed the trainer and win editors until PR #489. The question asking to hide or restore shows over a form that has a row with the same words ("Hide win", "Hide horse"): the flow taps the button by its place (`index: 0`, or below the question's own words). Bring the keyboard down before opening a choices card, and tap its rows by `option-<id>`. Run the four flows one after the other, never two at once, as they share one simulator and one development database.
- **Flows with photos** (`new-update.yaml`, `photos.yaml`) need our API with the media bucket set (`MEDIA_BUCKET`), the AWS development profile signed in, and at least two photos on the phone. **`edit-remove-update.yaml` removes the update it edits**, so run `new-update.yaml` just before it.
- **Delete account in `delete-account.yaml`** never sends a right password, which would delete the shared development account. The real deletion is tried by hand on an account made for it (an invite cannot be accepted by a flow, because the password is chosen from an emailed link).
- **Change password in `posts-and-settings.yaml`** never sends the right current password, because a success would change the shared development password. Each run counts as one wrong try toward Cognito's lock-out for the trainer's account.
- **Flows that read the development feed** (`owner-feed`, `owner-horses`, `owner-reactions`, `seen-by`) scroll to what they need, and `shared/open-video-update.yaml` opens an update that has a video. A video is paused by tapping it, not by a screen position, as that moves with scrolling.

## Photos (rule R29, 2026-12-19)

- **Jest:** the link readers and the fallback choice (`src/lib/photo-url.test.ts`, `src/lib/api/photo-reads.test.ts`), the addresses and failures (`src/lib/api/photo.test.ts`), the order link, file, key (`src/lib/change-photo.test.ts`), the photo spot (`src/lib/photo-choice.test.ts`), PUT with a body (`src/lib/api/client.test.ts`) and the own photo in the session (`src/lib/session.test.ts`). The server is mocked: no test sends a real file.
- **Maestro:** `.maestro/photos.yaml`. Its ids: `edit-profile-change-photo`, `edit-profile-remove-photo`, `edit-profile-save`, `horse-photo-add`, `horse-photo-change`, `horse-photo-remove`, `add-horse-save`, `horse-more`. The picker's crop step is tapped by its words "Choose" or "Done" when they show.

## Popups under their box (rule R30, 2026-12-19)

- **Jest:** `wheel-placement.test.ts` (under, above, keyboard, too little room, Arabic, a wider card, a box measured from the host's corner), `dropdown-layout.test.ts` (the card's height, the chosen row, the first scroll) and `wheel-math.test.ts` (which row is in the middle, how rows fade, hour and minute).
- **Maestro:** the choice cards are plain rows, so a flow taps the box by its id and then the row by its words, as before. The date and time cards stay open under the box until a tap outside: `.maestro/shared/close-popup.yaml` does that tap (iPhone only) and `trainer-wins.yaml` and `trainer-races.yaml` run it after the date.
- **Seen on the owner's iPhone in a screenshot: the Bred in card gap.** In the Add horse sheet (which starts 68 pt below the top of the screen) every card opened about 68 pt too high: the gap to the box was about 77 pt instead of 8, and the Sex card covered the top of its box. Full-screen pages showed no offset, so tests and the first simulator checks missed it. Fixed by `PopupHost`. By eye in a sheet: Add horse (Bred in, Sex, Breed, Year foaled), Add race (Date, Time), Add win (Country, Date), New update (Horse, Feeling): the card is 8 pt under its box, never over it; scrolling the form closes the card.
- **Glass:** it cannot be seen in Jest or on the simulator run headless: the owner checks it on an iOS 26 iPhone. Jest covers only the choice between glass and solid (`popup-card-look.test.ts`). By eye on that iPhone: every card (choices, feelings, year, time, calendar) looks like the old iPhone menu, the words and the check are readable in light and dark, the chosen feeling tile and the wheel band still show, the corners and shadow are unchanged. With "Reduce Transparency" on, the card is solid.
- **Motion:** it is seen by the owner on the phone, not in Jest or on a headless simulator. Jest covers only the numbers and the choices (`popup-motion.test.ts`: the spring, the corner it grows from, the frame at start and end, Reduce Motion). By eye on the iPhone: every card (choices, feelings, year, time, calendar) grows out of its box in about a quarter of a second, from the corner next to the box (top when under it, bottom when above), in a sheet and on a full page, with no second fade; it closes at once; with Reduce Motion on it just appears; nothing jumps in size or place while it opens.
- **By eye, on a phone:** every box (Year foaled, Sex, Breed, Bred in, Country, Level, Surface, Date, Time, Horse, Feeling) opens its card under the box with the box fully visible; the long lists scroll; the card is never over another box above; in Arabic the card lines up with its box; a box low on the screen or with the keyboard up opens its card above.
