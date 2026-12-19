# Races screen (members)

**In plain words:** the members' **Races** tab. **There is no calendar any more** (owner, 2026-11-09). A **trainer** sees and adds only their own races. An **owner or the admin** sees every trainer's upcoming races in one list, read only, and narrows it with the search and the Filter and sort sheet ([decision 0043](./decisions/0043-owner-races-all-trainers.md), which updates [0037](./decisions/0037-owner-races.md) and [0039](./decisions/0039-one-filter-sheet.md)). For everyone, a race card opens **that race on its own page** (since 2026-12-16, [decision 0073](./decisions/0073-race-page.md), see [One race](#one-race)).

## An owner's Races

1. **"Races"**, the title alone. Until 2026-12-15 a line under it said "Every trainer's upcoming races. Read only."; the owner removed it to keep the words short.
2. **"Search races, horses or trainers"**: typing narrows the list at once. It looks at the trainer, the horse, the race and the racecourse.
3. **The round Filter button** beside it (a small number shows how many choices are on: each trainer ticked, plus a sort other than Soonest first). It opens the **Filter and sort** sheet: **Clear all**, **Sort** (Soonest first, Latest first, By trainer A to Z), **Trainer** (tick several; only the trainers who have upcoming races, A to Z, each with their photo or the logo), and **"Show 12 races"** at the bottom, which applies and closes. Ticking every trainer, or none, means every trainer. Swipe down (or Back on Android) closes it unchanged. A trainer account is not the public Team page ([decision 0063](./decisions/0063-public-content-and-app-accounts-apart.md)), so the sheet lists the trainers found in the races, not the team.
4. **One line under the bar** says what is shown: "12 races · Soonest first", or "3 races · 2 trainers · Latest first". The count shows once our server has answered. With no races, no match or a failed load, the line says only "No races", as the canvas draws it. A ticked trainer whose races are gone is dropped from the choice (and the Filter badge), and trainers are sorted by the app's language. The Horses tab does the same.
5. **The races**, soonest first to begin with, with the same cards as the trainer sees plus the trainer's full name above the horse. No Add. They fade in where the shapes were. A tap on a card opens [the race's page](#one-race).
6. **Empty:** a note over the latest win's photo, "No upcoming races yet." when no trainer has added one, or "No race matches your choice." when the search or filter leaves nothing.

**Where the races come from (2026-12-15, issue #156):** our server, `GET /race-entries`, in pages of 50 (at most 10 pages). The server decides who sees what: owners and the admin get every trainer's races. The app keeps the answer in memory for 30 seconds before asking again, and wipes it at sign-out ([decision 0067](./decisions/0067-server-data-tanstack-query.md)).

- **Waiting:** nothing for the first 0.3 seconds, then race-card shapes with a soft shine that sweeps across them (the shimmer, [decision 0064](./decisions/0064-skeleton-loading.md)). Once shown, the shapes stay at least 0.5 seconds so they do not flicker. With Reduce Motion on, the shapes stay still. A screen reader hears "Loading" once.
- **No answer:** the app tries twice more (after 1 and 2 seconds) when the network or the server is down, then shows "Could not load races", "Check your connection, then try again." and **Try again**.
- **A refresh that fails** keeps the races already shown and adds one line: "Could not update, pull down to try again."
- **Pull down** asks our server again.

| Part | File |
|---|---|
| Which Races tab (trainer, or owner and admin) | `src/app/members/(home,races,trainers,horses,account)/races.tsx` |
| The owner's screen | `src/features/races/owner-races-screen.tsx` |
| Loading the races from our server (with tests; shared with the trainer's list) | `src/lib/api/races.ts` |
| The race-card shapes while waiting | `src/features/races/race-card-placeholder.tsx` |
| The shimmer, the problem card and the 0.3 s / 0.5 s timing (shared) | `src/components/ui/skeleton.tsx`, `src/components/ui/load-problem.tsx`, `src/hooks/use-slow-wait.ts` (with tests) |
| The owner's choices (sort, trainers, search) | `src/features/races/use-owner-races.ts` |
| The search, filter and sort rules (with tests) | `src/features/races/race-filter.ts` |
| The owner's bar and the Filter and sort sheet | `src/features/races/races-filter.tsx` |
| The bar, the sheet and its trainer rows (shared with Updates and Horses) | `src/features/trainer-filter/` (`filter-bar.tsx`, `filter-sheet.tsx`, `filter-rows.tsx`, `filter-summary.ts` with tests) |
| The empty and no-match notes (the shared empty block, muted, since 2026-12-19: a calendar for "No upcoming races yet.", a magnifier for "No race matches your choice."; the photo note is gone) | `src/features/races/owner-races-screen.tsx`, `src/components/ui/empty-block.tsx` |
| Words | `src/messages/en.json`, `ar.json` (`ownerRaces.*`, `races.cantLoad`, `trainerFilter.*`, `loadProblem.*`, `common.loading`) |

```mermaid
flowchart LR
  tab["Owner taps Races"] --> server["Our server: GET /race-entries"]
  server -->|"slower than 0.3 s"| shapes["Race-card shapes with the shimmer"] --> server
  server -->|"no answer after 3 tries"| problem["Could not load races + Try again"] -->|"Try again"| server
  server -->|"answer"| races["Every trainer's races, soonest first, read only (built)"]
  races -->|"pull down"| server
  races -->|"tap a card"| one["The race's page (built 2026-12-16)"]
  races -->|"type in Search"| races
  races -->|"Filter"| sheet["Filter and sort sheet: Sort, Trainer (tick several), Clear all (built)"]
  sheet -->|"Show N races"| races
  sheet -->|"swipe down or Back"| races
```

**The website's race days** (`src/lib/data/race-days.json`, a copy of `client/src/lib/race-calendar.ts`) are no longer shown on Races. The Notifications screen still uses them for "the next race days". The calendar screen, its day cards and the month squares were removed on 2026-11-12.

## A trainer's Races

1. **"Your races"**, the title alone. Until 2026-12-15 a line under it explained which races are listed; the owner removed it to keep the words short. A race still leaves the list after its day.
2. **The races, soonest first** (earlier time first on the same day), from our server. Each card has a date tile (44 wide, 14 corners, month in small capitals over a 26 Fraunces day, as in the flow canvas), the horse in bold, "race · racecourse", and the time, distance and class when the trainer gave them. A screen reader hears it as one sentence, and as a button. The cards fade in where the shapes were. Since 2026-12-16 each card has a small 18-point arrow at the end, dims while pressed, and opens [the race's page](#one-race).
3. **One "Add race" on the screen at any time.** When there are races, while they load and after a failed load, it is the outlined "+ Add race" pill at the top. When the list has loaded with no race, the pill is gone and the empty note holds a filled "Add race" button instead. Either one opens **Add a race**: a sheet that slides up, with Cancel and Add. Until 2026-12-15 a dashed "+ Add a race" also sat under the list; the owner removed it so each screen has one Add ([decision 0032](./decisions/0032-trainers-add-their-races.md)).
   - **Horse** opens our own page inside the sheet: the trainer's horses with their photos, a search box, "Use …", and Back. Since 2026-12-15 these are the horses linked to the trainer's account on our server, the same list as their Horses tab (issue #156). While they load the page shows two tile shapes and no count; if they cannot load, "Could not load horses" with Try again. A trainer with no horses yet sees the horse sign, "No horses yet." (the same words as their Horses tab since 2026-12-15, issue #240) and an **Add horse** button (since 2026-12-19, issue #285), all in the shared empty block: it shows the Add horse form in the same sheet, and when the horse is added the page comes back with it in the list. The search box is 46 high; the line under the title counts the horses that match the search, and says "No horses" with a muted magnifier and "No horse has that name." when none does. The bottom button is hidden while there are no horses. The Horse box ends with the same up-and-down arrows as every choice box.
   - **Race name**, **Racecourse**, **Date** (the phone's own date picker; past days cannot be picked).
   - **Time** (optional) sits beside Date, half a row each; a chosen day or time shows as a grey pill (also in Edit race, owner's choice 2026-12-19) and Time has a Remove button. Then **Distance in metres** and **Class**, each optional.
   - **Add** checks everything first. A problem turns its box red and says what to fix, for example "The race day cannot be in the past.", and nothing is sent.
   - **When all is right, Add sends the race to our server** (`POST /race-entries`, since 2026-12-15, issue #156). The server checks every box again and that the horse is the trainer's own, and keeps the race for the trainer who is signed in. The Add button shows a spinner while it waits and ignores a second tap. Once kept, the sheet closes, a short "Race added" toast slides down at the top ([decision 0071](./decisions/0071-saved-toast.md)), and the list loads again with the new race.
   - **The same horse, day and race name** (whatever the capitals) is refused the second time: one line at the top of the sheet says "This race is already added." and the boxes keep what was typed. Whenever a line like this appears, the sheet scrolls back to the top so it is seen with the keyboard up, and a screen reader reads it at once. The list loads again too, in case an earlier try was kept while its answer was lost.
   - **If saving fails,** one line at the top of the sheet says why (no connection, sign-in ended, not accepted, or not available right now, which also covers too many tries in a minute) and nothing is lost from the boxes. After no connection or a busy server the list loads again too, since our server may have kept the race. A horse our server does not know as the trainer's own turns the Horse box red ("Choose one of your horses.") and the horse list loads again. An answer that arrives after Cancel changes nothing on the sheet.
   - Until 2026-12-15 Add said "This needs our server, which is being built. Nothing was changed."; before that the race was kept on the phone while the app was open.
   - The sheet measures its own safe area, so on iPhone the space under the last box and under "Use …" is the home bar only. Before 2026-11-14 it also counted the tab bar the sheet covers, leaving a large empty gap (the same fix as the Filter sheet).
4. With no races yet: the latest win's photo with "No races yet." and one light **Add race** button, the same in light and dark so it stands out on the dark fade (the same photo note as the owner's Races). It shows only once our server has answered, never while waiting or after a failure.

**Where the races come from (2026-12-15, issue #156):** our server, `GET /race-entries`, the same address as the owner's list. The server gives a trainer only their own races, from today on (UAE), soonest first. The app keeps the answer in memory under the trainer's own account, so another person on the same phone never sees it, and wipes it at sign-out ([decision 0067](./decisions/0067-server-data-tanstack-query.md)).

- **Waiting:** nothing for the first 0.3 seconds, then race-card shapes with the shimmer, as on the owner's list ([decision 0064](./decisions/0064-skeleton-loading.md)).
- **No answer:** two more tries, then "Could not load races", "Check your connection, then try again." and **Try again**.
- **A refresh that fails** keeps the races already shown and adds one line: "Could not update, pull down to try again."
- **Pull down** asks our server again. A list left open past midnight drops yesterday's races at once.

| Part | File |
|---|---|
| Which Races tab (trainer or not) | `src/app/members/(home,races,trainers,horses,account)/races.tsx` |
| The trainer's list, and its one Add | `src/features/races/trainer-races-screen.tsx` |
| Where the one Add sits, at the top or in the empty note (shared with Horses, with tests) | `src/features/members/add-place.ts` |
| What the list shows while it loads, fails or is empty (with tests) | `src/features/races/own-races.ts` |
| One race card (it opens the race's page) | `src/features/races/trainer-race-card.tsx` |
| The card's line of time, distance and class (`raceExtras`), dates and Arabic plurals (with tests: `race-extras.test.ts`) | `src/features/races/race-text.ts` |
| Add a race | `src/features/races/add-race-sheet.tsx`, `race-fields.tsx`, `use-race-form.ts` |
| What Add does with our server's answer (with tests) | `src/features/races/race-form-outcome.ts` |
| Loading the trainer's races and sending Add a race (with tests) | `src/lib/api/trainer-races.ts` (uses `loadUpcomingRaces` in `src/lib/api/races.ts`) |
| Choosing a horse | `src/features/horses/horse-picker.tsx` |
| Date and time box | `src/components/ui/date-field.tsx` |
| The checks on the phone and soonest first (with tests) | `src/lib/data/trainer-races.ts` |
| The line saying why a save failed (shared) | `src/components/ui/save-problem-text.tsx` |
| Words | `src/messages/en.json`, `ar.json` (`trainerRaces.*`, `races.cantLoad`, `horsePicker.*`, `saveProblem.*`, `loadProblem.*`) |

```mermaid
flowchart LR
  tab["Trainer taps Races"] --> server["Our server: GET /race-entries (own races only)"]
  server -->|"slower than 0.3 s"| shapes["Race-card shapes with the shimmer"] --> server
  server -->|"no answer after 3 tries"| problem["Could not load races + Try again"] -->|"Try again"| server
  server -->|"answer"| list["Your races, soonest first (built)"]
  list -->|"pull down"| server
  list -->|"tap a card"| one["The race's page (built 2026-12-16)"]
  server -->|"answer, no race"| empty["No races yet. + Add race button (built)"]
  list -->|"+ Add race pill at the top"| form["Add a race"]
  empty -->|"Add race"| form
  form -->|"Horse"| picker["Choose a horse (own horses, from our server)"] --> form
  form -->|"Add, a problem"| fix["Red box + what to fix, nothing sent"] --> form
  form -->|"Add, all correct"| post["Our server: POST /race-entries (built)"]
  post -->|"kept"| server
  post -->|"same horse, day and race name (409)"| twice["This race is already added.; the races load again"] --> form
  post -->|"not the trainer's own horse (404)"| horse["Horse box red; the horses load again"] --> form
  post -->|"no connection or busy"| lost["One line saying why; the races load again"] --> form
  post -->|"sign-in ended or refused"| why["One line saying why"] --> form
  form -->|"Cancel"| list
```

## One race

Built 2026-12-16 from design A, the race ticket, chosen by the owner on the design canvas ([Race page](https://claude.ai/artifact/T9q72H8x9QbG1yrc373ubE#page-racepage), [decision 0073](./decisions/0073-race-page.md)).

**Two ways in:** a race card on Races, or the notification about a new race ("Karl Burke entered Sample Star in Test Stakes at Meydan, …"). The page's address is `/members/race/<id>`.

1. **Back**, floating at the top as a white pill with the arrow and the word "Back" (as the canvas draws it; the horse page keeps its round arrow, as its canvas does). It returns to the page the race was opened from (the list, or Notifications). Opened from a link or a phone notification, with nothing under it, it lands on the Races list.
2. **The race ticket**, in our navy: the racecourse, the race name, the long date ("Wednesday 23 December 2026"), and a small "Today", "Tomorrow" or "In 7 days" while the race is still ahead, counted on the UAE calendar. Under a dashed, torn edge: **Time**, **Distance** and **Class**, each "Not added yet" when the trainer left it out. A screen reader reads the race, racecourse, date and how soon in one line.
3. **Horse**: a 76-tall white card (22 corners, hairline edge) with a 44 round icon, the caption "Horse", the horse's name and a 16-point arrow, as on the flow canvas; the Trainer row below shares the card; it opens the horse's page (`/members/horse/<slug>`).
4. **Trainer** (owners and the system admin only): the trainer's full name with an arrow, like the Horse row. Since 2026-12-16 it opens that trainer's profile (`/members/member/<account id>`, the trainer's account from our server) inside Races, so the menu stays and Back returns to the race. Only the row reacts to a tap, and it dims while pressed. If a race ever comes without the trainer's account id, the row only names the trainer, with no arrow. A trainer does not get this row: the race is their own.

**Who sees what:** our server answers `GET /race-entries/<id>` only for a race this person may see. Owners and the admin may open any trainer's race; a trainer only their own (rule R3).

- **Waiting:** nothing for the first 0.3 seconds, then the ticket's shape with the shimmer ([decision 0064](./decisions/0064-skeleton-loading.md)).
- **No answer:** "Could not load this race" with **Try again**.
- **Not found:** a removed race, another trainer's race, or an address that is not a race id: "This race could not be found." with Back.
- **Pull down (since 2026-12-18, issue #290):** pulling a race's page down asks our server for that race again. If asking fails, the page stays as it was and shows "Could not update, pull down to try again." above the ticket.

**Races has its own page history (2026-12-16):** `races.tsx` moved into the shared tab folder, renamed `src/app/members/(home,races,trainers,horses,account)/`. So a race opened from a card opens inside Races: the menu stays and Back returns to the list. A link to `/members/races` or `/members/race/<id>` opens in the Races tab. The menu's + still opens New update over Updates when the trainer is on Races.

**The trainer's "…" (since 2026-12-16, [decision 0074](./decisions/0074-trainer-edits-and-removes-a-race.md)):** on their own race, a round "…" opposite Back opens the phone's own menu next to it (SwiftUI's pull-down menu on iPhone, Material 3's drop-down menu on Android; the shared More menu). **Remove race** (in red) asks "Remove this race?" ("Owners will no longer see it."), then our server hides the race, the page returns to where it was opened from, and "Race removed" shows at the top. There is no Undo: only the system admin can bring a race back. If it fails, the alert says why and the race stays. Owners and the system admin get no "…". **Edit race** opens the Add a race form, titled "Edit race" and filled in, with Save off until a box changes; Save keeps the change on our server and the page shows it after "Race updated". A race whose day has passed offers only Remove race (our server refuses a past date).

| Part | File |
|---|---|
| The page's address | `src/app/members/(home,races,trainers,horses,account)/race/[id].tsx` |
| Loading, the shimmer, the problem and "not found" | `src/features/races/race-screen.tsx` |
| The ticket and the torn edge | `src/features/races/race-page.tsx` |
| The Horse and Trainer rows | `src/features/races/race-page-row.tsx` |
| The pages the Horse and Trainer rows open, or none (with tests) | `src/features/races/race-links.ts` |
| The floating Back (lands on Races from a link) | `src/features/races/race-back.tsx` |
| The trainer's "…" with Edit race and Remove race | `src/features/races/race-actions.tsx` |
| The race form filled in from a race, and "nothing changed" (with tests) | `src/features/races/race-form-values.ts` |
| Editing a race on our server (`editRace`, with tests) | `src/lib/api/trainer-races.ts` |
| Removing a race on our server (with tests) | `src/lib/api/remove-race.ts` |
| "Today", "Tomorrow", "In N days" on the UAE calendar (with tests) | `src/features/races/race-when.ts` |
| Loading one race from our server (`useRace`, `loadRace`, with tests) | `src/lib/api/races.ts` |
| Which tab a link opens in (with tests) | `src/features/launch/link-tab.ts` |
| Words | `src/messages/en.json`, `ar.json` (`race.*`; "not found" is `report.notFound`; "Not added yet" is `horses.notAdded`) |

```mermaid
flowchart LR
  card["Tap a race card on Races"] --> page["/members/race/id, inside Races"]
  notice["Tap a new-race notification"] --> page
  page --> server["Our server: GET /race-entries/id"]
  server -->|"slower than 0.3 s"| shapes["The ticket's shape with the shimmer"] --> server
  server -->|"no answer"| problem["Could not load this race + Try again"] -->|"Try again"| server
  server -->|"not found (removed, another trainer's, or not a race id)"| missing["This race could not be found. + Back"]
  server -->|"answer"| ticket["Race ticket, Horse row, Trainer row for owners and the admin (built)"]
  ticket -->|"Horse"| horse["The horse's page"]
  ticket -->|"Trainer (owners and the admin)"| trainer["The trainer's profile, /members/member/account id, inside Races (built)"]
  ticket -->|"Back"| list["The Races list"]
  ticket -->|"… › Remove race › Remove (the trainer's own race)"| removed["Our server: DELETE /race-entries/id, then back with Race removed"]
```

## Good to know

- The phone's JavaScript engine (Hermes) has no `Intl.PluralRules`, so Arabic plural words are chosen by our own small rule, `pluralForm` in `race-text.ts`, with tests.
- Dates are read as written, with no time-zone shift, so a race day never moves to the day before.

## What was checked, and what was not

- **Checked (2026-12-16), the "…" opens a menu next to it ([decision 0074](./decisions/0074-trainer-edits-and-removes-a-race.md), update):** `npm run check` (new tests for how our choices become the iPhone's menu and for Android's menu colours). `trainer-races.yaml` now taps the "…" by its id `race-more`. The owner's check: on the iPhone simulator the pull-down menu, symbols, red Remove race, Edit and the Remove question are right; on the Android emulator the menu worked and Remove race was red, but the menu was Material's lavender, so Android's menu now uses our colours. **Not checked yet:** Android's menu in our colours (light and dark), VoiceOver and TalkBack, Arabic, and the updated `trainer-races.yaml`.
- **Checked (2026-12-16), the Trainer row opens the trainer's profile:** `npm run check` (926 tests, new ones for the trainer and horse links, an id kept inside one part of the address, and no link without an id). `owner-races.yaml` now taps the Trainer row, waits for the profile, and comes back. **Not checked yet:** on a phone or simulator (the owner checks it), the updated `owner-races.yaml`, Arabic, Android.
- **Checked (2026-12-16), Edit race ([decision 0074](./decisions/0074-trainer-edits-and-removes-a-race.md)):** `npm run check` (894 tests, new ones for the edit call and its answers, the form filled in from a race, "nothing changed", and a saved edit closing the form). iPhone 17 Pro Max simulator, signed in as Karl Burke, against the local API with `PATCH /race-entries/<id>` (#289): the menu shows Edit race and Remove race; Edit race opens filled in (horse, name, racecourse, date, distance, class) with Save off; changing the class turns Save on; Cancel keeps the race unchanged. `trainer-races.yaml` now edits the class of the race it added, then removes it. **Not checked yet:** a saved edit on a phone (it changes data, so it waits for the owner's go), Android, Arabic, dark mode.
- **Checked (2026-12-16), Remove race ([decision 0074](./decisions/0074-trainer-edits-and-removes-a-race.md)):** `npm run check` (841 tests, new ones for the removal call and its answers, a DELETE with no body, the menu's choices and who owns a race). iPhone 17 Pro Max simulator, signed in as Karl Burke: the "…" sits opposite Back, opens the iPhone's menu with the race name and a red Remove race, then asks "Remove this race?"; Cancel keeps the race. `trainer-races.yaml` now removes the race it added. **Not checked yet:** the removal itself on a phone (it changes data, so it waits for the owner's go), Android's dialog, Arabic, dark mode.
- **Checked (2026-12-16), one race and tappable cards ([decision 0073](./decisions/0073-race-page.md)):** `npm run check` (827 tests, with new ones for "Today", "Tomorrow" and "In N days" on the UAE calendar, links to Races and to one race opening in the Races tab, a new-race notification opening the race, which page a race shows while it loads, and a list link switching tabs). `owner-races.yaml` opens a race card and checks the horse, trainer and time rows. iPhone 17 Pro Max simulator, signed in as the owner: a card opens the race and Back returns to the list; a notification that leads to the list switches to the Races tab. The owner's iPhone: a card and a new-race notification open the race. **Not checked yet:** the ticket in dark mode on a phone, Arabic, larger text, Android and tablets; the trainer's part of `trainer-races.yaml` (it adds a race, so it waits for the owner's go).
- **Checked on the iPhone 17 Pro Max simulator, 2026-12-15 (one Add per screen):** Races with items and empty (light and dark); one Add in every state. `npm run check` passes, with tests for where the one Add sits (`add-place.test.ts`: waiting, shimmer, problem, items, empty, and an empty saved copy). **Not checked yet:** Arabic, larger text, Android, tablets; the screen tests wait for sign-in (issue #226).
- **Checked (2026-12-15), a trainer's races from our server (issue #156):** `npm run check` (652 tests, 36 new: sending a race with the horse's server id, "already added", a horse our server does not know, why a save failed, which lists load again (the races also after a lost answer), the chosen horse's server id from the check, the list labelled with the trainer's own account, and what the list shows while it loads, fails or is empty). `.maestro/trainer-races.yaml` now signs in with a development trainer account passed in (like `owner-races.yaml`), adds a race for the trainer's first horse, finds its card, and adds it again to see "This race is already added." iPhone 17 Pro Max simulator, signed in as Karl Burke, against the local API with the "already added" rule (PR #233): the steps of `trainer-races.yaml` after sign-in pass (the race is saved and its card appears; the same race again says "This race is already added."); three fast taps on Add send one save (the server saw one request; one row in the database); through a test relay: a failing server shows "Could not load races" with Try again, and Try again brings the races back; a slow server shows the shimmer; a save while the server fails says "Saving is not available right now. Try again in a few minutes." and keeps what was typed; Cancel during a slow save leaves an empty form when it opens again, and the race fades into the list once it is kept. **Not checked yet:** the whole flow with its sign-in (the owner types the password, issue #226), the owner's Races after this change on a phone (covered by tests), Android, Arabic, dark mode, tablets and larger text.
- **Checked (2026-12-15), an owner's Races from our server (issue #156):** `npm run check` (539 tests, 20 new: loading the races and stopping when the load is cancelled, the 0.3 s / 0.5 s timing, the trainers found in the races). iPhone 17 Pro Max simulator, signed in as the development admin, through a small test relay in front of the local API that could answer with sample races, wait 20 seconds, or fail: 4 sample races and "4 races · Soonest first"; the shimmer in light and dark; three tries, then "Could not load races" and Try again; Try again loads the races; the sheet lists Antonio Cintra, Doug Watson and Karl Burke with initials and "Show 4 races". Against the real local API (no race in the database yet): "No races · Soonest first" and the empty note, and the Races part of `.maestro/owner-races.yaml` passes. **Not checked yet:** the whole flow with sign-in (it now takes the account's email and password, like `sign-in.yaml`), Android, Arabic (the shine should sweep right to left), Reduce Motion on a phone, and the trainer ticks with real races (the development database holds none until trainers add races through our server).
- **Checked (2026-12-15), the horse list from our server (issue #156):** iPhone 17 Pro Max simulator, signed in as Karl Burke, after he added Sample Star in Horses: Add a race's Choose a horse says "1 horse" and lists Sample Star. Add a race itself still ends with "This needs our server" until the next step connects it.
- **Checked (2026-12-15), a trainer's own account (issue #200):** iPhone 17 Pro Max simulator, signed in as Karl Burke: "Your races" with "No races yet", Add with nothing filled in says "Choose one of your horses.", and Choose a horse says "No horses have been added to this account yet." until our server lists his horses (issue #156). **Not checked yet:** Android, tablets; the screen tests wait for Cognito sign-in (issue #226).
- **Checked (2026-11-10), a trainer's Races:** `npm run check` (213 tests, 13 new for races). iPhone 18 Pro simulator, English, light, signed in as Karl Burke: empty list, Add with nothing filled in (every required box says what is missing), the horse page (his 4 horses), a message clears once its box is fixed, the phone's date picker, a race added and shown in the list. Maestro `.maestro/trainer-races.yaml` (new) passes. **Not checked yet:** Arabic, dark mode, Android's date dialog, tablets.

- **Checked (2026-11-12), an owner's Races:** `npm run check`. iPhone 18 Pro simulator, English, light: Karl Burke adds a race, then the owner Khadija sees "Choose a trainer", opens the list (round buttons, no All trainers), chooses Karl Burke, Apply, and sees "Karl Burke's races" with his race and no Add. Maestro `.maestro/owner-races.yaml` (new, runs `trainer-races.yaml` first) passes.
- **Built (2026-11-14), design C:** the Filter sheet replaces the chips and the full-screen list; Races start on Karl Burke; "+ Add race" replaces the small +. `npm run check` passes and `owner-races.yaml` and `trainer-races.yaml` are updated. **Not checked yet:** the simulator run and the Maestro flows (the lead runs them next).
- **Built (2026-11-14), all trainers ([decision 0043](./decisions/0043-owner-races-all-trainers.md)):** Races open on every trainer's races; typed search; "Filter and sort" with Clear all, sorts and trainer ticks. `npm run check` passes (new `race-filter.test.ts`) and `owner-races.yaml` is updated. **Not checked yet:** the simulator run and the Maestro flow (the lead runs them next).
- **Checked (2026-12-14), the screen tests again:** `owner-races.yaml` had failed since the sign-in safety work (PR #100), which wipes a trainer's races from the phone at sign-out. It now signs in as Khadija directly and checks her list, search and Filter and sort without a trainer's race. Seeing a trainer's race as the owner comes back to the flow once races are kept on our server. `owner-races.yaml` and `trainer-races.yaml` pass on the iPhone 17 Pro Max simulator.
- **Not checked yet:** dark mode, Arabic, larger text, Android and tablets.
