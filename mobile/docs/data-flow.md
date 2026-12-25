# Data flow: what happens when someone taps

**In plain words:** pictures that show, step by step, what happens after someone taps something and where their data goes. Each picture says whether it is **built** or **planned**.

**Keep it true:** when a feature's behaviour changes, update its diagram here and in its own doc, in the same change.

## 1. App start (built)

```mermaid
flowchart TD
  open["Person opens the app"] --> layout["_layout.tsx runs once"]
  layout --> css["Loads global.css (styling on)"]
  layout --> nav["Navigation uses brand colours<br/>use-navigation-theme"]
  layout --> vars["Root view sets light or dark colours<br/>from the phone's setting"]
  layout --> rotate["Phones are locked upright<br/>(a full-screen video may turn)"]
  layout --> restore["Restores sign-in from the pass in secure storage<br/>(features/launch/start-up.ts, at most 3 s)"]
  restore -->|"still signed in"| members["Members' area /members/home<br/>(or Language, after a language reload)"]
  restore -->|"signed out"| welcome["Welcome screen (src/app/index.tsx)"]
  welcome --> tabs["Bottom tab bar (src/app/(tabs)/_layout.tsx)"]
  tabs --> home["Home tab (src/app/(tabs)/home.tsx)"]
  home --> words["Words picked by the phone's language<br/>Arabic, otherwise English"]
```

## 2. Tapping "Sign in" in the public menu (built)

```mermaid
flowchart LR
  tap["Tap Sign in in the menu"] --> router["Expo Router opens /sign-in"]
  router --> screen["sign-in.tsx"]
  screen --> layout["SignInScreen: latest win photo from the public content"]
  layout --> form["SignInForm shows Email, Password, Sign in"]
```

Typing, the "next" key and Show/Hide password work on the phone. Sign in checks the details for real (picture 3).

## 3. Signing in with email and password (built 2026-11-09; Cognito and our API since 2026-12-15)

```mermaid
sequenceDiagram
  actor P as Person
  participant F as SignInForm (features/sign-in)
  participant V as Validation
  participant A as lib/auth
  participant S as Amazon Cognito
  participant K as Secure storage
  participant API as Our API (GET /me)
  participant R as Router

  P->>F: Taps "Sign in"
  F->>V: Check email and password shape
  alt Not valid
    V-->>F: Plain-language error (from messages)
    F-->>P: Shows the error under the box
  else Valid
    F->>A: signIn(email, password)
    A->>S: Proves the password over HTTPS without sending it (SRP)
    S-->>A: Sign-in pass, "choose a new password", or "wrong details"
    alt Wrong details, too many tries, or offline
      A-->>F: Safe error kind (no details leaked)
      F-->>P: Shows a plain message
    else Invited person's first sign-in
      F->>R: Opens Set your password
    else Pass received
      A->>K: Saves the pass (Keychain / Keystore)
      A->>API: GET /me with the pass
      API-->>A: Profile: name, email, role, status (from our database)
      alt Active profile with a role
        A->>A: Ends any earlier session, starts the session from the profile
        A-->>F: Signed in
        F->>R: Open the members' area (what it shows depends on the role)
        opt Rules to accept (rulesToAccept in the profile, decision 0076)
          R-->>P: Community rules instead of the tabs
          P->>A: Taps I agree
          A->>API: POST /me/community-rules with the version shown
          API-->>A: The profile, no rules to accept
          A->>A: Updates the session, so the tabs open
        end
        opt Our server refuses a post: 403 community_rules_not_agreed (issue #318)
          A->>API: GET /me again, once, however many calls were refused
          API-->>A: The profile, rules to accept
          A->>A: Updates the session, so the Community rules show
        end
      else No profile, removed, or no role yet
        A->>S: Signs out on this phone
        F-->>P: Shows "This account does not have access yet"
      end
    end
  end
```

Amazon Cognito checks the password ([decision 0035](./decisions/0035-aws-only.md)). The role is not in the pass: our API reads it from our database on every request, so nobody can change it from an app, and a change by the system admin takes effect at once ([decision 0050](./decisions/0050-api-sign-in-and-permissions.md)). The app only uses the role to choose what to show. When the app opens again, or comes back to the front, it signs the person back in from the pass on the phone if it is still good and asks our API again. See [decision 0028](./decisions/0028-real-sign-in.md).

## 4. Opening the app with Face ID or fingerprint (built 2026-12-05)

```mermaid
flowchart TD
  start["App opens"] --> restore["Sign back in from the pass in secure storage"]
  restore --> signed{"Signed in?"}
  signed -- No --> welcome["Welcome screen"]
  signed -- Yes --> on{"Face ID turned on,<br/>and not a language reload?"}
  on -- No --> inside["Open the members' area"]
  on -- Yes --> lock["Unlock screen: phone asks for Face ID or fingerprint"]
  lock -- Success --> inside
  lock -- "Cancelled" --> again["Stays on the unlock screen: try again"]
  lock -- "Faces or fingerprints changed" --> off["Unlock turned off; signed out"]
  lock -- "Use another account" --> off
  off --> pw["Sign in with email and password"]
```

The unlock screen sits in front of the app; the pass stays in secure storage that only this app can read. The password is always available instead. See [decision 0013](./decisions/0013-sign-in-and-biometrics.md).

## 5. Showing a list from our server, for example the owner's Races (built 2026-12-15)

```mermaid
sequenceDiagram
  actor P as Person
  participant Sc as Screen (owner-races-screen.tsx)
  participant H as Hook (src/lib/api/races.ts)
  participant Q as Copy in memory (TanStack Query)
  participant N as Our NestJS API (AWS, ECS Fargate)
  participant B as PostgreSQL (RDS when deployed)
  P->>Sc: Opens Races
  Sc->>H: useUpcomingRaces()
  H->>Q: Races for this person?
  alt A copy younger than 30 seconds
    Q-->>Sc: The copy, drawn at once
  else No copy, or an older one
    Q->>N: GET /race-entries over HTTPS with the sign-in pass
    N->>N: Check the pass and who may see what
    N->>B: Read the rows
    B-->>N: Rows
    N-->>Q: Races in our shape (pages of 50), or a safe error
    Q-->>Sc: waiting, races, or failed (after two more tries)
  end
  Sc-->>P: Shapes with a shimmer after 0.3 s, then the races, the empty note or Try again
```

Every screen must draw all four situations: loading, empty, error and data. The copy lives only in memory and is wiped at sign-out ([decision 0067](./decisions/0067-server-data-tanstack-query.md)); the waiting shapes follow [decision 0064](./decisions/0064-skeleton-loading.md).

The system admin's Members list works the same way (built 2026-12-15, `src/lib/api/members.ts`): `GET /members` gives every account in one answer, A to Z, and a member's page asks `GET /members/<id>` only for an id of the shape our server makes. Opened from the list, the page starts from the list's copy, so it shows at once. A sent invite marks the Members copy and the trainer accounts as old, so the new person appears, in Trainers too for a trainer; a corrected name also marks the updates as old, so the new name shows everywhere (since 2026-12-16); Remove access marks the Members copy, the trainer accounts, the reports and the admin record as old (since 2026-12-18); Send invite again marks the Members copy and the admin record as old (since 2026-12-24).

```mermaid
sequenceDiagram
  actor A as System admin
  participant Sc as Members screens (src/features/admin)
  participant H as Hooks (src/lib/api/members.ts)
  participant Q as Copy in memory (TanStack Query)
  participant N as Our NestJS API
  A->>Sc: Opens Members
  Sc->>H: useMembers()
  H->>Q: Accounts, labelled with this admin's account
  Q->>N: GET /members (only the system admin is answered)
  N-->>Q: Every account: id, full name, email, role, status
  Q-->>Sc: Bad rows left out; shapes, the list, or Try again
  A->>Sc: Taps a person
  Sc->>H: useMember(id from the link)
  alt Not an id our server makes
    H-->>Sc: "This account was not found."
  else A real id
    H->>Q: Starts from the list's copy
    Q->>N: GET /members/id when the copy is old
    N-->>Q: The account, or 404, shown as "not found"
  end
  A->>Sc: Sends an invite
  Sc->>N: POST /members
  N-->>Sc: Sent
  Sc->>Q: Mark Members as old, so it loads again
```

One race's page works the same way (built 2026-12-16, `useRace` in `src/lib/api/races.ts`): it asks `GET /race-entries/<id>` only for an id of the shape our server makes. Our server answers only a race this person may see; a removed race or another trainer's race comes back as "not found" and shows "This race could not be found." Its saved copy sits with the race lists, so adding a race refreshes it too. See [races-screen.md](./races-screen.md#one-race).

The Updates feed works the same way (built 2026-12-16, `useFeed` in `src/lib/api/updates-feed.ts`): `GET /updates?limit=50` gives the newest 50 updates the person may see, newest first; a trainer gets only their own (rule R3). Our server also says where the next 50 start (`next`), and the phone asks for them (`&after=`) as the reader nears the end, one request at a time, until `next` is empty (since 2026-12-24, issue #440). Pulling the feed down lets the older pages go and asks for the newest one only; every other refresh (after a like, a comment, or coming back) asks again for each page loaded so far. Each update names the trainer's account (decision 0063), the horse (an update may have none), its photos and videos with a link, a video's still, and the trainer's feeling and words (since 2026-12-19, decision 0085). A file with no link is not shown, but the app keeps its id, so an edit sends it back and never takes it off (issue #651). A link that is not `https://` is never shown or played. An update's page asks `GET /updates/<id>` only for an id of the shape our server makes; opened from the feed, it starts from the feed's copy, so it shows at once, and the phone checks again that a trainer sees only their own. Each update also carries how many members like it and whether the person does (liking it: picture 6). Each update also carries how many comments it has, and the Comments sheet reads them from our server (`GET /updates/<id>/comments`, 30 at a time, oldest first, the next page as the list nears its end; a new one is sent with `POST` and the list is asked again); Seen by is on our server (below). See [members-area.md](./members-area.md).

Posting an update goes through our server and private storage (built 2026-12-19, `src/lib/post-update.ts`, decision 0085). The phone never holds a storage key: our server signs a short link for each file. Nothing is made unless every file arrived.

```mermaid
sequenceDiagram
  actor T as Trainer
  participant A as New update (features/new-post)
  participant N as Our API
  participant S as Private S3 bucket
  participant DB as Database

  T->>A: Chooses up to 5 photos or videos, a feeling, words, Post
  loop each file, one after another
    A->>N: POST /updates/uploads (type and size)
    N-->>A: A short-lived link, under updates/<trainer id>/
    A->>A: Takes the place where it was taken out of its copy
    A->>S: PUT the file with that link, streamed from the phone's storage
  end
  A->>N: POST /updates (file names, horse, feeling, words)
  N->>S: Checks each file: own folder, used once, right type and size
  N->>DB: Makes the update and its media
  N-->>A: The new update's id
  A-->>T: "Update posted." and back; or "Could not post. Try again." with every choice kept
```

A profile photo or a horse's photo goes the same way (built 2026-12-19, rule R29, `src/lib/change-photo.ts`): one photo, not a list, and the key is attached to the person or the horse instead of to an update. Nothing is attached unless the file arrived. Our server then sends the photo as a 1-hour link on every read that draws a person or a horse; the phone saves the picture under its link without the signature, so each new link finds the same saved picture.

```mermaid
sequenceDiagram
  actor P as Member or trainer
  participant F as Edit profile or Edit horse
  participant N as Our API
  participant S as Private S3 bucket
  participant L as Lists (comments, likes, horses...)

  P->>F: Chooses a photo, Save
  F->>N: POST /me/photo/upload or /horses/<id>/photo/upload (type and size)
  N-->>F: A short-lived link and the key
  F->>S: PUT the file with that link
  F->>N: PUT /me/photo or /horses/<id>/photo (the key)
  N-->>F: The account or the horse, with its 1-hour photo link
  F->>L: Ask the lists that draw people or horses again
  F-->>P: Back; or an alert "The photo did not arrive. Try again." with the choice kept
  P->>F: Remove photo, Save
  F->>N: DELETE /me/photo or /horses/<id>/photo
```

"Seen by" goes through our server too (built 2026-12-16, `src/lib/api/update-views.ts`). When an owner or the admin presses Play, the phone sends `POST /updates/<id>/views` and does not wait for the answer: a lost call never stops the video, and the next Play sends it again. A trainer's Play is never sent, and our server would not count it either (rule R5). Only the trainer who posted the update asks who watched (`GET /updates/<id>/views`); our server refuses everyone else. In the feed it asks only for the updates on screen, and saves each list under the trainer's own account, wiped at sign-out.

```mermaid
sequenceDiagram
  actor O as Owner or admin
  actor T as Trainer who posted
  participant V as Update video (features/post)
  participant L as lib/api/update-views
  participant N as Our API
  participant DB as Database (update_views)

  O->>V: Presses Play
  V->>L: recordView(update id), owners and the admin only
  L->>N: POST /updates/<id>/views (the video does not wait)
  N-->>L: Kept, so the saved update is marked seenByMe at once (Unseen)
  N->>DB: One row per person; watching again moves the time
  T->>L: Update on screen, or the Seen by sheet opens
  L->>N: GET /updates/<id>/views
  N-->>L: Who watched (id, full name, last time), newest first, or "refused" for anyone else
  L-->>T: "Seen by 2 members", or shimmer, or "Could not load who watched" with "Try again"
```

The owners' "Unseen" filter reads `seenByMe` on each update from our server (since 2026-12-16): true once this person's Play is kept. When our server answers the Play, the phone marks every saved copy of that update as watched at once, without asking again. Pulling the feed down also asks again for the Seen by lists on screen.

The trainers work the same way (built 2026-12-16, `src/lib/api/trainer-accounts.ts` and `useTrainerUpdates` in `src/lib/api/updates.ts`): `GET /trainer-accounts` gives every trainer account, A to Z, for the Trainers row on Updates, the Trainers tab and their profiles; only owners and the admin ask, under their own account, and our server refuses a trainer. A trainer account's profile asks `GET /updates?trainerId=<account id>&limit=50` for that trainer's newest updates, saved under the person and that trainer, and only for an id of the shape our server makes; a trainer asking for another gets none. Nothing in the members' area reads the public Team page any more (decision 0063). See [horses-and-profiles.md](./horses-and-profiles.md).

The number of new updates works the same way (built 2026-12-16, `src/lib/api/updates-seen.ts`, issue #296): `GET /updates/unseen-count` gives `{ count }`, the updates posted since the person last opened Updates, up to 100, for the red number on the Updates tab. Only owners and the admin ask, under their own account, and our server refuses a trainer. Opening Updates asks `GET /updates` again; once that answer shows (not an old copy, not a failed refresh, not an older page), the phone sends `POST /updates/seen`, which keeps "now" as the last time they looked, and sets its copy of the number to 0 (a failed call is only logged). The phone remembers the newest update it marked for each person until sign-out, so the same mark is never sent twice. The number is asked again when the app comes back to the front, never on a timer; it becomes live with realtime later ([decision 0008](./decisions/0008-realtime.md)). See [members-area.md](./members-area.md).

## 6. Saving something through our server, for example a trainer's Add a horse (built 2026-12-15)

Add a race works the same way (built 2026-12-15): `checkRace` on the phone, then `POST /race-entries` with the horse's server id, a 409 shown as "This race is already added." when the same horse, day and race name is already kept, and a 404 (not the trainer's own horse) shown on the Horse box. See [races-screen.md](./races-screen.md).

```mermaid
sequenceDiagram
  actor P as Trainer
  participant Sh as Sheet (add-horse-sheet.tsx, use-horse-form.ts)
  participant C as Checks on the phone (src/lib/data/horse-input.ts)
  participant H as Hook (src/lib/api/horses.ts)
  participant N as Our NestJS API (AWS, ECS Fargate)
  participant B as PostgreSQL (RDS when deployed)
  P->>Sh: Fills the boxes, taps Add
  Sh->>C: checkHorse (name, year, colour, sire, dam, not already in my list)
  alt A problem
    C-->>Sh: Which box, and why
    Sh-->>P: Red box and what to fix (nothing is sent)
  else All correct
    Sh->>H: addHorse (Add shows a spinner, a second tap is ignored)
    H->>N: POST /horses over HTTPS with the sign-in pass
    N->>N: Check the pass, that the caller is a trainer, and every box again
    N->>B: Insert the horse and link it to the caller's own account (one step)
    alt Saved
      B-->>N: The new row
      N-->>H: 201 with the horse
      H->>H: Mark the horse lists as old, so they load again
      Sh-->>P: The sheet closes, "Horse added" shows at the top, and the list shows the new horse
    else The name is already in the stable
      B-->>N: Refused (names are unique)
      N-->>H: 409
      Sh-->>P: "This horse is already in the stable."
    else No connection, sign-in ended, or the server cannot answer
      N-->>H: A safe error, or no answer
      Sh-->>P: One line saying why; the boxes keep what was typed
    end
  end
```

The phone's checks are only for quick answers. The server checks everything again and decides, because the app is never trusted ([security.md](./security.md)). The trainer is never sent in the request: the server takes it from the sign-in pass, so nobody can add a horse to another trainer's account.

The horse body holds the name, country, sex, year foaled and, since 2026-12-19, the breed (one of Thoroughbred, Arabian, Quarter Horse, Other), colour, sire and dam; a blank box is left out, and `GET /horses` gives the four back (null when not set). Edit horse and Remove horse (built 2026-12-19, issue #285) use the same path: the same sheet filled in, then `PATCH /horses/<id>` with the whole horse (a 409 for a taken name, or for a new name on a horse with wins), or `DELETE /horses/<id>` (204; a 404 counts as removed). Both are for the trainer who added the horse only: the phone shows the "…" when the horse's `addedBy` is the signed-in account, and our server checks again. Afterwards the horses, races and updates are marked as old, so they load again with the new name or without the horse.

### Liking an update (built 2026-12-16)

A like shows at once, before our server answers, because waiting for a heart feels broken (an "optimistic" change). Quick taps on one update reach our server one at a time, in order, so a fast on and off never lands the wrong way round. `useToggleLike` in `src/lib/api/likes.ts` sets it on every saved copy of that update the person has (the feed, the update's page, a trainer's profile), then asks our server. If our server refuses or cannot be reached, the like goes back and a short toast says "Like not saved. Try again."; if the update was removed, it goes back with no toast, and the refresh takes the update away. After the last answer the updates are asked again, so the count matches our server.

```mermaid
sequenceDiagram
  actor P as Member
  participant S as Heart or double-tap (src/features/post)
  participant H as useToggleLike (src/lib/api/likes.ts)
  participant Q as Saved updates in memory (TanStack Query)
  participant N as Our NestJS API
  P->>S: Taps the heart (or double-taps the video on its page)
  S->>H: Like on, or off
  H->>Q: Set on every saved copy: heart red, count + 1
  H->>N: PUT /updates/id/like (off: DELETE), only for an id of the shape our server makes
  N->>N: Check the pass and that the person may see this update (R3); a second like changes nothing (R6)
  alt Saved
    N-->>H: 204
  else Refused or no connection
    N-->>H: A safe error, or no answer
    H->>Q: Put the like back
    H-->>P: Toast "Like not saved. Try again."
  else The update was removed (404)
    H->>Q: Put the like back, no toast
  end
  H->>Q: After the last answer, ask for the updates again
```

The Likes sheet asks our server who liked the update (`GET /updates/<id>/likes`, 30 at a time, newest first, the next page as the list nears its end), and asks again after the person's own like or unlike. The number beside the heart comes with the update and opens the sheet. Other people's likes appear when the updates are asked again: when a screen opens and its saved copy is more than 30 seconds old, when the app comes back to the front, or on a pull down (there is no timer); showing them live is planned with realtime ([decision 0008](./decisions/0008-realtime.md)).

## 7. A live update arrives while the screen is open (planned)

```mermaid
sequenceDiagram
  participant N as Our API
  participant B as RDS PostgreSQL
  participant R as AppSync Events
  participant A as lib/realtime
  participant S as Screen
  N->>B: Saves a new race result
  N->>R: Publishes on the race channel
  R-->>A: Live message (read only, permission applies)
  A-->>S: Update the list on screen
  Note over A,S: App goes to the background: hang up.<br/>App returns: reload the latest data first.
```

See [decision 0008](./decisions/0008-realtime.md).

## 8. A push notification reaches a closed app (iPhone, built in code)

In the Preview app only (decision 0110). New-win and new-horse pushes reached a real iPhone on 2026-12-25, and Android push is not built.

```mermaid
sequenceDiagram
  participant N as Our API
  participant T as Devices table
  participant E as Amazon SNS (mobile push)
  participant O as Apple or Google
  participant Ph as Phone
  participant App as App
  N->>T: Who should hear about this?
  T-->>N: Their phone addresses (tokens)
  N->>E: Send the message
  E->>O: Pass it on
  O->>Ph: Deliver
  Ph->>App: Person taps it, the app opens the right screen
  Note over App: The link inside is checked before use. No private details in the message.
```

Realtime is for when the app is open. Push is for when it is closed.

## 9. Reading the public wins, team and horses (reading and the public screens built 2026-12-20)

**In plain words:** one address, `GET /content`, gives every phone the wins, the Team trainers, the stable's horses and the stable numbers, with no sign-in. The app asks for it when it opens, again when it returns (at most every 5 minutes) and after the admin saves. Until the first answer arrives, or with no internet, it shows the copy that ships inside the app, then the last good answer it holds ([decision 0092](./decisions/0092-cms-for-public-content.md), rule R32, contract [content-api.md](../../backend/docs/content-api.md)).

```mermaid
sequenceDiagram
  participant S as Public screen
  participant H as useContent
  participant L as contentLoader
  participant N as Our API (no pass)
  participant B as Bundled snapshot
  S->>H: Content, please
  H-->>S: At once: the last good answer, else the bundled snapshot
  H->>L: Ask again (opens, returns, 5 minutes, after a save)
  L->>N: GET /content (If-None-Match only while the copy is under 45 minutes old)
  alt Unchanged (304)
    N-->>L: Nothing new
    L-->>H: The copy it holds
  else A new answer (200)
    N-->>L: Answer and its tag
    L->>L: Check the shape, leave out bad rows
    L-->>H: The new answer, kept as the last good one
  else No internet, or a bad answer
    L-->>H: A problem: the screen keeps what it shows
  end
  B-->>H: Used only when nothing better is held
```

- **No pass is ever sent.** The call goes through `callPublic` (`src/lib/api/public-api.ts`, made by `createPublicClient` in `client.ts`), which has no Authorization header, so a visitor and a member get the same answer.
- **The checking** is in `src/lib/content/read-content.ts`: a trainer, horse or win with an unknown country, a bad date, a made-up address or a missing English or Arabic word is left out and never stops the rest. The answer's "empty" (`null`) becomes nothing in the app.
- **Pictures:** a link from our server lasts 1 hour. The app saves the picture under its name without the signature, so a new link does not download it again. When there is no link, the picture that ships in the app is used (`src/lib/content/photos.ts`).
- **The 45-minute rule:** the "unchanged" answer does not renew the picture links, so a copy older than 45 minutes is asked for in full.
- **The snapshot** (`src/lib/content/snapshot.json`) is a copy of the answer of `GET /content` of the development API, taken before each release with `npm run content:snapshot -- <API address>` (photo links are left out because they expire). The list of bundled pictures (`seed-photos.ts`) and the older keys of wins and trainers (`legacy-keys.ts`) are kept by hand. A test checks the snapshot with the app's own reader.
- **The public screens** (Home, Team, Wins, a race report, a trainer's sheet) read this content through `usePublicContent` (`src/features/public-content/`). It picks the English or Arabic text from the app's language (`*En` / `*Ar`), writes the race facts (the surface with its going, the field, the prize, the odds, the time) and gives the picture from our server's link, else the one bundled in the app. The screens look the same whether the snapshot or the server answers, and never show a loading or error state. A page address is the content's address (`/win/majd-al-leith-azizi-riviera-2026`); an older key (`/win/majd`) still opens the same page. Search (its results and its quick-pick chips), Sign in and the unlock screen (the latest win's photo and line) read the same content. The app asks for it as it opens (`LoadPublicContent` in `src/app/_layout.tsx`), so these screens hold the newest answer when they show. The Notifications list (visitors' wins, and the report a member's win notification opens) and the development test screen read it too. The horse page's Overview (trainer names) and Record (a listed horse's wins) read it too (`src/features/public-content/listed-horses.ts`). The old static files of wins, trainers, their horses and the stable numbers, and their words in `src/messages`, are deleted.

## Where each kind of data lives

| Data | Where | Who can read it | State |
|---|---|---|---|
| Sign-in pass | Phone, secure storage (Keychain / Keystore, in small pieces) | This app only (Face ID or fingerprint unlock in front of it, built 2026-12-05) | Built (2026-11-09) |
| Accounts and roles | Amazon Cognito (sign-in) and `profiles` in our database (PostgreSQL on this computer today, RDS when deployed). No link to the public Team page (decision 0063): the app knows every role, a trainer included, by their account. The trainer accounts (id and full name) are read through `GET /trainer-accounts` by owners and the admin for the Trainers row, tab and profiles (since 2026-12-16). The admin's Members list reads `GET /members`; a copy in the phone's memory under the admin's own account, wiped at sign-out | The person (own profile only); the system admin: every account (checked in our API). Roles set only by the server | Built for development; the admin's Members list and pages read our server since 2026-12-15 (issue #156) |
| User and racing data | RDS PostgreSQL, reached only through our API | By permission, checked in our API | Deployed to Preview; production not set up |
| Upcoming races | Our database (PostgreSQL on this computer today, RDS when deployed), read through `GET /race-entries` (one race for its page through `GET /race-entries/<id>`, since 2026-12-16) and added by a trainer through `POST /race-entries`; a copy in the phone's memory while the app is open, under the person's own account, wiped at sign-out | Owners and the admin: every trainer's; a trainer: only their own, and only for their own horses (checked in our API) | Built (2026-12-15): the owner's and admin's Races, and a trainer's Races with Add a race (issue #156) |
| A trainer's horses | Our database (`horses` and `horse_trainers`; PostgreSQL on this computer today, RDS when deployed), read through `GET /horses`, added through `POST /horses`, changed through `PATCH /horses/<id>` and removed through `DELETE /horses/<id>`; a copy in the phone's memory while the app is open, wiped at sign-out | A trainer: only the horses linked to their own account (checked in our API). Owners and the admin may read every horse through the API | Built for trainers (2026-12-15): Horses tab, horse page, Account and the Add a race picker; Edit horse and Remove horse (`PATCH` and `DELETE /horses/<id>`, only for the trainer who added it) since 2026-12-19. Owners and the admin since 2026-12-16: Horses tab and horse page |
| A horse's Record (its wins) | Our database (`horse_wins`; PostgreSQL on this computer today, RDS when deployed), read through `GET /horses/<key>/wins` (20 at a time, newest race first), added through `POST /horses/<id>/wins`, changed through `PATCH /horse-wins/<id>` and removed through `DELETE /horse-wins/<id>` (hidden, not erased); a copy in the phone's memory while the app is open, under the person's own account. Kept apart from the public Wins page (decision 0088, rule R28) | Everyone who sees the horse reads it; only the trainer who added the horse changes it | Built in the app 2026-12-19 (the Maestro flow passes against the server) |
| Trainers' updates | Our database (`updates` and `update_media`; PostgreSQL on this computer today, RDS when deployed), read through `GET /updates`, `GET /updates?trainerId=` (a trainer account's profile) and `GET /updates/<id>`; a copy in the phone's memory while the app is open, under the person's own account, wiped at sign-out | Owners and the admin: every trainer's; a trainer: only their own (checked in our API) | Built for reading (2026-12-16): the feed, an update's page and profiles' updates (issue #156). Likes (`update_likes`, `PUT` and `DELETE /updates/<id>/like`) built 2026-12-16. Who watched each update is on our server too (see below). Posting an update, with photos and videos, is built (2026-12-19, decision 0085); comments are on our server since 2026-12-17; replies to comments (`parentId` on `POST /updates/<id>/comments`, `GET /updates/<id>/comments/<commentId>/replies`, `replyCount` on each comment) are read and sent by the app since 2026-12-19 (rule R27), tried together by the Maestro flow |
| When each owner or admin last opened Updates | Our database (`profiles.updates_seen_at`), set through `POST /updates/seen` and counted through `GET /updates/unseen-count`; the number in the phone's memory, under the person's own account, wiped at sign-out | The person only; owners and the admin (checked in our API) | Built (2026-12-16, issue #296) |
| Profile and horse photos | The same private S3 bucket, under the person's or the horse's own folder; each read gives a 1-hour link (`photoUrl`) | Only the trainer who added a horse changes its photo; each member changes their own (checked in our API) | Built in the app (2026-12-19, rule R29); tried against the development bucket on the simulator |
| Photos and videos | Private S3 bucket (`alr-dev-media-<dev account number>` in development), files sent with short-lived links from our API (built 2026-12-19, decision 0085) and shown through short-lived signed links; the old development test clips use free Mixkit links. CloudFront in front of it is planned | By permission, checked in our API | Upload and reading built in development (2026-12-19); Preview has its own bucket; production is not set up and CloudFront is not built |
| Who watched each update ("Seen by") | Our database (`update_views`; PostgreSQL on this computer today, RDS when deployed): an owner's or the admin's Play is sent through `POST /updates/<id>/views`, the list read through `GET /updates/<id>/views`; a copy in the trainer's phone memory while the app is open, under their own account, wiped at sign-out | Only the trainer who posted the update (checked in our API) | Built (2026-12-16, issue #156, [0034](./decisions/0034-seen-by.md)). Live updates Planned |
| Phone addresses for push (tokens) | `devices` table in our database | Our API only | Built (iPhone); new-win and new-horse pushes reached a real iPhone on 2026-12-25 |
| Public wins, Team trainers, stable horses and stable numbers | Our database (schema `content`), read through `GET /content` (no sign-in, one answer). A copy in the phone's memory while the app is open, and a bundled snapshot in the app for the first start and no internet | Everyone | The reader, the loader and the snapshot are built (2026-12-20, section 9); the public screens read it since 2026-12-20 ([decision 0092](./decisions/0092-cms-for-public-content.md)) |
| Race days | A bundled file (`src/lib/data/race-days.json`) | Everyone | Bundled; no screen shows it today |
| Words | `src/messages/en.json`, `ar.json` | Everyone | Built |
| Colours and sizes | `src/constants/tokens.json` | Everyone | Built |
| Language and light/dark choice | The phone's own settings (not stored by us) | The phone | Built |
