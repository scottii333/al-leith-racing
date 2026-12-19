# Updates (posts), notifications, New update and Settings

**In plain words:** in the members' area, a post opens on its own page with its likes and comments, as on Instagram. The bell on Home shows what is new, the + on Home makes a new post, and Settings is the Account tab itself for owners and the admin, or the gear on a trainer's Account. The owner chose these designs on 2026-11-07 (previews: https://claude.ai/artifact/WDYhwNxj3rU45c65Ku7aBz). **The screens work, but saving needs our server**: until then they say so honestly.

## A post, its likes and its comments

- **In the feed and on a profile:** tapping a post's photo (or a square in a profile's Posts) opens the post on its own page, which slides in. The tab bar stays.
- **Pull down (since 2026-12-18, issue #290):** pulling a post's own page down asks our server for that update again. If asking fails, the page keeps the post and shows "Could not update, pull down to try again." under the header.
- **Several photos or videos:** swipe sideways, in the feed and on the post's page. "1/2" and dots show where you are, and they change while you swipe ([decision 0031](./decisions/0031-page-dots.md)). A video never plays by itself: a still and a Play button show first. Tap Play to watch with sound (the speaker mutes it), tap the video to pause, tap ⤢ for full screen with the phone's own player, where the phone may turn sideways. Only one video plays at a time, and it pauses when you swipe or leave. On the update's page a bar lets you jump in the video ([decision 0030](./decisions/0030-tap-to-play-videos.md)). Updates hold photos and videos and come from our server (`GET /updates`, the update's page `GET /updates/<id>`; photos since 2026-12-19, decision 0085); the older development test updates play free-licence Mixkit clips. A photo shows edge to edge with no player, and the feeling and words show under it. A file our server has no link for is left out, and an update with none shows a plain block with the horse sign. On the update's page, one tap plays or pauses a video and a **double-tap** likes it with a big heart ([decision 0025](./decisions/0025-in-app-motion.md)).
- **Above every post (owners only):** a "…" beside the trainer's name with **Report update**. It opens the Report sheet (a reason, and an explanation needed only for "Something else"); a sent report shows "Report sent", and a second one "Already reported". Trainers and the admin do not see it.
- **Above a trainer's own update, in the feed (built 2026-12-19, rules R25 and R26):** the same "…" with **Edit update** and **Remove update** (in red). It is not on the update's own page. Remove asks "Remove this update?" ("It will no longer show to anyone.", Cancel or Remove), then a toast says "Update removed" and the feed asks again. An update the trainer changed says " · edited" after the time, for everyone.
- **Under every post:** ❤️ Like with its number and 💬 Comment in one row, then "View all 3 comments" (or "Add a comment…" when there are none). The number beside the heart opens Likes, and is hidden with no likes.
- **Seen by (the trainer's own updates only):** "Seen by 2 members" with their initials, or "No one has watched yet". It counts owners and the admin who pressed Play, each once. Tapping it opens a sheet with each member and how long ago, newest first. Nobody else sees it ([decision 0034](./decisions/0034-seen-by.md)). **Kept on our server since 2026-12-16 (issue #156):** an owner's or the admin's Play is sent with `POST /updates/<id>/views` (a trainer's Play is never sent, and our server would not count it either, rule R5); the trainer who posted reads the list with `GET /updates/<id>/views`, which our server refuses to anyone else. In the feed the list is asked for only while the update is on screen. While it loads slowly, the line and the sheet show shimmer shapes; if it cannot load, "Could not load who watched" with "Try again"; for a removed update the sheet says "This update could not be found." with no Try again, and a refusal shows nothing. A new view shows after a refresh (pulling the feed down, or coming back to the app after 30 seconds); live updates come later ([decision 0008](./decisions/0008-realtime.md)). `src/lib/api/update-views.ts`.
- **Comments:** a sheet slides up over the post with every comment (photo, name, how long ago) and a box at the bottom that says "Comment". Send appears once something is typed; a comment can be up to 500 characters.
- **Likes:** a sheet with everyone who liked the update, newest first, from our server (`GET /updates/<id>/likes`, 2026-12-17): the logo avatar, name and role ("Trainer", "Al Leith Racing Member" or "System admin"). The trainer who posted sees every name too. It shows person-row shapes while loading, "Could not load who liked this" with Try again, and "No likes yet." when there are none. A trainer's row closes the sheet and opens their account's profile, for the trainer themself (rule R3); other rows open nothing (`opensProfile` in `src/lib/person.ts`, with tests, 2026-12-16).
- **Who likes and comments is whoever is signed in** (`src/lib/person.ts`): their account, with its id, full name and role (decision 0063). In comments, the comment box, likes and notifications everyone shows the Al Leith logo avatar until accounts have photos (issue #199), as on the flow canvas (since 2026-12-19); Seen by and the profiles still show initials; there are no Team page portraits in the members' area since 2026-12-16.
- **Likes are kept on our server** since 2026-12-16 (issue #156, `src/lib/api/likes.ts`): the heart and double-tap send `PUT /updates/<id>/like` (and `DELETE` to take it away). The heart turns red at once; if our server refuses or cannot be reached it goes back and a toast says "Like not saved. Try again." (no toast when the update was removed). Quick taps reach our server one at a time, in order. A like counts once per person (rule R6). Everyone who may see an update may like it, the trainer who posted it too. Other people's likes show when the updates are asked again: when a screen opens and its saved copy is more than 30 seconds old, when the app comes back to the front, or on a pull down; live likes come with realtime (decision 0008, planned).
- **Comments** are kept on our server (since 2026-12-17, `src/lib/api/comments.ts`): the sheet lists them oldest first, 30 at a time, with the writer's name and how long ago. Send shows a spinner and keeps your words if our server did not take them, with the reason. A "…" on a comment offers **Edit** and **Delete** to the writer, and **Delete** alone to the system admin. Owners and trainers also see **Report comment** on someone else's comment, which opens the Report sheet ("Report sent" shows as an alert there, as a toast would hide behind the sheet). The menu is titled "Your comment" on your own comment and "Comment by {name}" on someone else's. Nobody else sees the "…". Edit puts the words back in the box with the keyboard open ("Editing your comment", Cancel, Save), and the comment then says "edited". Delete asks first ("Delete this comment?"); our server hides it, it does not erase it. The number under the update ("View all 3 comments") comes with the update. With no comments the sheet shows an 88 point circle with a chat bubble and "No comments yet." in the middle of the free space. The comment box is a pill 50 high (corners 25), as on the Design canvas (2026-12-19), and the "…" menu opens the iPhone's own action sheet (an alert on Android, which has none) (`src/features/post/comment-menu.ts`). A reply's words are one size smaller than a comment's. In Likes a person's name is 16 and their role 14; in Seen by the name is 16 in bold and the time 14. No comments are invented: a post starts with none.
- **Replies to comments** (one level only, rule R27, built in the app 2026-12-19 against the agreed server contract; not yet tried together with the server): under each comment a small **Reply** link opens the box with a bar above it, "Replying to {name}", and a close X. Send adds the reply under that comment (`POST /updates/<id>/comments` with the comment's id as `parentId`); the box keeps the one keyboard and the same limit of 500 characters. A comment that has replies says "View 3 replies" (or "View 1 reply") under it, with a short line before it; tapping opens its replies, indented under the comment with a smaller photo, oldest first, 20 at a time ("More replies" when there are more, `GET /updates/<id>/comments/<commentId>/replies`), and the link then says "Hide replies". A just-sent reply opens its comment so it shows at once. A reply has a "…" like a comment: its writer chooses **Edit** (it then says "edited") or **Delete**, the system admin **Delete**, and owners and trainers **Report comment** on someone else's. Removing a comment takes its replies along (our server hides them). The number under the update counts comments and replies together. **Deviation from the Design canvas:** the canvas boards also show a Reply link under a reply; the app has none, because nobody replies to a reply and our server refuses it. A reply to someone's reply is a new reply under the same comment. If the comment answered was removed meanwhile, the failed send says "This update could not be found." (the same word as a missing update).

## Notifications (the bell on Home)

- **Members read theirs from our server** since 2026-12-16 (issue #263, step 2): the newest 50, newest first (`GET /notifications`). What the server sends today: a new win, a race day added, a like or comment on your update, and, for owners and the admin, a trainer's new horse ("Karl Burke added Sample Star.") or new race ("Karl Burke entered Sample Star in Test Stakes at Meydan, Wednesday 23 December 2026.", since 2026-12-16). Nobody is told about their own action (rule R10, the database refuses it). The system admin also gets a member's report ("Khadija reported a comment.", since 2026-12-16, [decision 0075](./decisions/0075-reports.md)); it opens that report's page (since 2026-12-17; the Account tab if the link is missing). **An update about no horse** (since 2026-12-19, decision 0085) leaves the horse out: "posted an update.", "liked your update.", "commented on your update." (`serverNoticeWords`, with tests). **A reply** (kind `newReply`, since 2026-12-19) says "replied in the comments." and opens the update; our server sends it to the writer of the comment answered and to the trainer who posted the update, and the same neutral words show for both (they are true for each), since the notice carries no comment text to tell them apart (`readServerNotice` needs only who replied).
- **Opening the list marks everything read** (`POST /notifications/read-all`), so the red number on the bell goes away at once. The rows that were new stay under **New** while the person looks at the list, as in Instagram. **A row the person opens loses its tint and red dot at once** (since 2026-12-18) and moves to **Earlier**, so coming Back shows it already seen; the others keep theirs until the next visit. If marking fails, the next visit tries again, and an opened row never turns new again meanwhile (`isNewRow`, `notifications.ts`).
- **While it loads:** shimmer rows after a short wait (decision 0064). **If it cannot load:** "Could not load notifications" with Try again. **Nothing yet:** "Nothing new yet."
- **Pull down to ask again** (since 2026-12-18, issue #290): a member's list asks our server again with the phone's own spinner. A row that arrives new joins **New** at once and is marked read as before. If asking fails, the list stays as it was and shows "Could not update, pull down to try again." A visitor's list has nothing to ask, so it has no pull down.
- **Who did it:** the club's logo, for everyone (34 inside a 56 cream circle with a thin hairline edge), because accounts have no photo yet (issue #199).
- **Each opens its page:** a race day opens the Races tab (the app switches to that tab, since 2026-12-16), a trainer's new race opens that race's page (since 2026-12-16; Races if the link is missing, [decision 0073](./decisions/0073-race-page.md)), a trainer's new horse opens that horse's page (since 2026-12-16; Horses if the link is missing), a win opens its race report when the app has it, and an update, like or comment opens that update's page (since 2026-12-16; Updates if the link is missing). Each page opens on top of Notifications, so Back returns to the list.
- **Flat rows, like a phone's own list:** no rounded cards and no gap at the sides. An unread row has a sand tint that reaches both edges of the screen, with square corners, and an 8-point dot in the bell's red (`badge`). A read row is plain. A thin line (`hairline`) sits under every row. The row is `src/features/notifications/notice-row.tsx`; the list is `notice-list.tsx` and its states are `notifications-screen.tsx`.
- **Visitors (not signed in)** have a bell on the public Home too. Their list shows only the stable's five newest wins, because wins are public. Members' updates and horses never appear there (a test checks this). Each win opens its race report. The newest three start unread; opening one marks it read (visitors have no account to remember it). Route: `src/app/notifications.tsx`.
- The words of a server row come from `serverNoticeWords` (`src/features/notifications/server-notice-words.ts`, with tests); the visitors' list and the test notifications below use `noticeWords` (`notifications.ts`). Both use the same sentences (`notifications.*`).

## Test notifications (development builds only)

Since 2026-11-14 ([decision 0046](./decisions/0046-local-test-notifications.md)). It lets the owner see on his own phone what each notification looks like on the lock screen and as a banner, before our server can send real ones.

- **Where:** Settings › For testing › Test notifications, at the bottom of Settings, just above the version. It shows only in a development build (`__DEV__`); a store build has no row, and its address goes back to Settings.
- **What it does:** the first tap asks for permission. Then one row per kind shows that notification at once: a new win, a race day added, a trainer's new update, a horse added, someone liked your update, a new comment. Each row shows the exact title and words underneath. **Send all** sends all six, 5 seconds apart, the first after 5 seconds, so you can lock the phone and watch them arrive.
- **The words:** the title is who it is from ("Al Leith Racing", or the trainer's full name), the body is the Notifications list's sentence starting with a capital, for example "Posted an update about Ezz Al Leith." It follows the app's language, Arabic too. The data is real (the newest win, the next race day, a real horse and update).
- **Tapping one** opens the same page as its row in the list: Races, the update, the horse, the race report, or the update's likes or comments. The page is checked first (`src/lib/notifications/in-app-path.ts`): only a page of this app is opened.
- **Nothing leaves the phone:** these are local notifications. The app does not ask Apple for push and collects no push token. If notifications are turned off, it says so and offers to open the phone's Settings.
- **After installing this change**, the development build must be rebuilt and reinstalled, because the library has native code.

## New update (the + in the middle of the bottom menu, trainers only)

Since 2026-11-14 the + sits in the bottom menu, not the Updates header ([decision 0040](./decisions/0040-icon-menus-and-trainer-plus.md)). It opens this page over the tab the trainer is on (over Updates from Races).

- **Add media:** photos or videos together, up to 5 ("3 of 5" says how many), chosen with the phone's own picker ([decision 0085](./decisions/0085-updates-with-photos-videos-and-a-feeling.md)). A photo must be under 10 MB (JPEG, PNG or HEIC), a video under 100 MB (MP4 or MOV); the server will set the final limits. The big preview shows the first photo or plays the first video. Tap a small one to remove it.
- **Which horse is it about? (optional):** a box with the phone's own menu of your horses; the first row, "No horse", clears it.
- **Feeling (optional):** a box with the phone's own menu of eight feelings (Happy, Excited, Proud, Thankful, Hopeful, Calm, Worried, Sad), each with a small drawing; an x takes the choice back.
- **Description:** up to 2,200 characters.
- "Only Al Leith Racing members can see it."
- **Post** is ready once there is a photo or a video (built 2026-12-19, decision 0085). It shows a spinner and locks the form. Each file gets a short-lived link from our server (`POST /updates/uploads`) and goes straight to private storage (S3); then the update is made (`POST /updates`, with the horse, feeling and words if chosen), and our server checks each file again: its own folder, used once, right type and size. The phone's picker keeps photos at 80 % quality and, on iPhone, videos at most Full HD, so files are smaller. If anything fails it says "Could not post. Try again." and keeps every choice; if it works, a toast says "Update posted." and the page closes. The new update is first in the feed.

## Edit update (the "…" on a trainer's own update in the feed)

Built 2026-12-19 ([decision 0085](./decisions/0085-updates-with-photos-videos-and-a-feeling.md), rule R25). It slides up over the feed like New update, with the same four fields already filled in, and the title "Edit update".

- **Media:** the photos and videos the update holds show in the same row as New update's (a video with its still and a play mark). The x takes one off; **Add more** (the "+") adds new ones from the phone's picker up to 5 in all, with the same checks and the same smaller files as New update. "3 of 5" says how many.
- **Horse, feeling, description:** as in New update, with the update's own choices in them. "No horse" and the x on the feeling take a choice back; an emptied description is taken away.
- **Save** (top right) is ready while at least one photo or video is left. It shows a spinner and locks the form and Cancel. New files go to private storage first (a link from `POST /updates/uploads`, then the file), and then the whole update is saved with one call, `PATCH /updates/<id>`: the horse, the feeling, the words and the full list of files (each old one by its id, each new one by the name our server gave). Our server checks again that the update is the trainer's own and that each new file arrived, and answers with the update and `editedAt`.
- **If it fails:** the alert "Could not save. Try again." with OK, plus our server's reason when it gave one. Every choice stays, so Save can be tried again. **If it works:** back to the feed with the toast "Updated", and the card says " · edited" after the time.
- **Who:** only the trainer who posted it. Anyone else who reaches the address goes back to Updates, and our server refuses them too.

## Settings (the Account tab for owners and the admin; the gear on a trainer's Account)

For owners and the admin (since 2026-11-14, [decision 0038](./decisions/0038-account-is-settings.md)) this screen **is** the Account tab: the title "Account" and no Back. For a trainer it opens from the gear on their profile, with Back and the title "Settings". Both use the same screen (`src/features/settings/settings-screen.tsx`).

| Row | What it does now |
|---|---|
| Profile card: your photo (or initials), name, "(your role) · Edit profile" and an arrow | The whole card opens Edit profile |
| Admin › Members, Admin record (system admin only) | The admin's tools ([admin.md](./admin.md)) |
| Change password | The current password, then the new one twice. Checked on the phone (at least 12 characters, the rule of our Cognito account list, [aws-setup.md](./aws-setup.md); the two must match; it must differ from the current one). Changing it needs our server. |
| Sign in with Face ID (iPhone) / Sign in with fingerprint or face (Android) | An on/off switch, named the way each phone names it. Turning it on asks for one scan first; with no Face ID or fingerprint set up on the phone, it says so and stays off. With it on, the app asks for the face or fingerprint each time it opens ([sign-in.md](./sign-in.md#opening-the-app-with-face-id-or-fingerprint), decision 0013). |
| Notifications | Opens the phone's own settings for this app |
| Language | Same as my phone, English or العربية. A switch between English and Arabic reloads the app once and comes back here, still signed in, and Back still returns to Settings; any other change shows at once ([decision 0044](./decisions/0044-language-switch-keeps-session.md)). |
| Contact us | WhatsApp, email and Instagram, the same as the website (`src/lib/data/contact.ts`). Each row shows only the number, address or handle |
| Privacy policy, Terms of use | Open the website's pages in the app's language |
| Sign out | Asks first, then returns to the public app |
| For testing › Test notifications (development builds only) | Opens Test notifications (above) |
| At the bottom | The logo and "Version 1.0.0", read from the app's own settings |

Since 2026-12-15 the rows carry no explanation lines (the owner's choice: short words, [conventions.md](./conventions.md) rule 9). Gone are "No need to type your password" under Face ID, the line under Test notifications, the note under Language, and the opening lines of Contact us and Change password.

There are no passkeys, no "Blocked members" list and no Delete account (the owner's choice). The system admin creates and removes accounts, and members cannot sign up in the app, so the App Store's account-deletion rule (5.1.1) does not apply; a member who wants their account removed asks through Contact us. Members do not block each other: Report on a trainer's profile goes to the system admin, and the admin removing an abusive member covers the App Store's rule 1.2 (owner's choice, issue #206).

## Flow (what a tap does)

```mermaid
flowchart LR
  server["Our server: GET /updates/<id> (built 2026-12-16)"] --> post
  feed["Home feed"] -->|"a photo or video"| post["Post page"]
  profile["A profile's Posts"] -->|"a tile"| post
  post -->|"Comment, View all comments"| comments["Comments sheet"]
  comments -->|"Reply: Replying to name, Send (POST /updates/id/comments with parentId, built 2026-12-19)"| server
  comments -->|"View 3 replies (GET /updates/id/comments/id/replies, built 2026-12-19)"| server
  post -->|"the number beside the heart"| likes["Likes sheet"]
  post -->|"heart, double-tap: PUT or DELETE /updates/<id>/like (built 2026-12-16)"| server
  post -->|"Seen by (its trainer only)"| seen["Seen by sheet"]
  views["Our server: POST and GET /updates/<id>/views (built 2026-12-16)"] --> seen
  post -->|"Play (owners and the admin)"| views
  likes -->|"a trainer's own row"| person["Their profile"]
  home["Home header"] -->|"bell"| notifications["Notifications"]
  menu["Bottom menu (trainers)"] -->|"+"| newpost["New update"]
  newpost -->|"Post: POST /updates/uploads, files to S3, POST /updates (built 2026-12-19)"| server
  feed -->|"the trainer's own update: ... Edit update (built 2026-12-19)"| editpost["Edit update"]
  editpost -->|"Save: new files to S3, then PATCH /updates/id"| server
  feed -->|"the trainer's own update: ... Remove update, then Remove (built 2026-12-19)"| remove["Remove this update?"]
  remove -->|"DELETE /updates/id"| server
  notifications -->|"a race day"| races["Races"]
  notifications -->|"a new race (built 2026-12-16)"| race["The race's page"]
  notifications -->|"an update, like, comment or reply (built 2026-12-16)"| post
  notifications --> horse["Horse page"]
  account["Account (trainer)"] -->|"gear"| settings["Settings"]
  ownerAccount["Account (owner, admin) = Settings"] -->|"profile card"| edit["Edit profile"]
  ownerAccount -->|"Admin (system admin only)"| admin["Members, Admin record (admin.md)"]
  settings -->|"profile card"| edit
  settings --> password["Change password"]
  settings --> language["Language (English to Arabic reloads the app)"]
  language -->|"Back, also after the reload"| settings
  settings --> contact["Contact us"]
  settings -->|"Sign out"| public["Public Home"]
  settings -->|"Test notifications (development builds only)"| test["Test notifications"]
  test -->|"one kind, or Send all"| phone["Lock screen or banner (on this phone only)"]
  phone -->|"tap"| check{"A page of this app?"}
  check -->|"yes"| page["Same page as the row in Notifications"]
  check -->|"no"| ignore["Nothing opens"]
```

## Parts and where they live

| Part | File |
|---|---|
| Routes (inside the Home, Races, Trainers, Horses and Account stacks) | `src/app/members/(home,races,trainers,horses,account)/post/[key].tsx`, `comments/[key].tsx`, `likes/[key].tsx`, `seen/[key].tsx`, `notifications.tsx`, `new-post.tsx`, `settings.tsx`, `change-password.tsx`, `language.tsx`, `contact.tsx` |
| Post page, the footer under a post, comments, likes, Seen by, the comments store (with tests) | `src/features/post/` |
| Liking and unliking on our server, the like shown at once and put back on a failure (with tests) | `src/lib/api/likes.ts` |
| Who watched each update: sending a Play and reading the list from our server (with tests) | `src/lib/api/update-views.ts` |
| Notifications and how they are built (with tests) | `src/features/notifications/` |
| Test notifications page and its one-of-each list (with tests), route | `src/features/notifications/test-notifications-screen.tsx`, `test-notices.ts`; `src/app/members/(home,races,trainers,horses,account)/test-notifications.tsx` |
| Permission, showing a notification, opening a tapped one, the page check (with tests) | `src/lib/notifications/` (the only place that uses `expo-notifications`); taps are handled in `src/app/_layout.tsx` |
| New update, its media chooser and the horse and feeling boxes | `src/features/new-post/`, `src/lib/pick-photo.ts` (checks, with tests), `src/lib/data/update-feelings.ts` |
| Edit update (its screen, the "…" menu with Edit and Remove, the Remove question) and the route | `src/features/edit-update/`, `src/app/members/(home,races,trainers,horses,account)/edit-update/[key].tsx` |
| Saving an edit (new files first, then the whole update) and removing an update, with tests | `src/lib/edit-update.ts`, `src/lib/api/edit-update.ts`, `src/lib/api/remove-update.ts` |
| Settings, its rows, password check (with tests), language, contact, where each person's Settings page is (`settings-href.ts`, with tests) | `src/features/settings/` |
| Back and title at the top of a page | `src/components/ui/page-header.tsx` |
| Saved language, layout direction | `src/lib/language-choice.ts`, `src/hooks/use-language-direction.ts`, `src/i18n/index.ts` |
| "How long ago" | `src/lib/time-ago.ts` (with tests) |
| Words | `src/messages/en.json`, `ar.json` (`members.post.*`, `comments.*`, `likes.*`, `notifications.*`, `newPost.*`, `editUpdate.*`, `settings.*`, `language.*`, `contact.*`, `password.*`, `testNotifications.*`) |

## What was checked, and what was not

- **Checked (2026-11-07):** `npm run check` (160 tests, 22 new), `npx expo-doctor` 20/20. iPhone 18 Pro simulator, English, light: every screen above opened and screenshotted. Switching to العربية restarts the app in Arabic with the layout right to left, and switching back works. Maestro `.maestro/posts-and-settings.yaml` (new), `members-home.yaml` and `horses-and-profiles.yaml` pass.
- **Found and fixed while checking:** the half-height sheet pushed its list out of view, so Comments and Likes use the phone's page sheet instead; icon names were read out by VoiceOver on several buttons, so they now have plain labels.
- **Known:** after a language change the development build restarts on the welcome screen (there is no saved sign-in yet).
- **Not checked yet:** dark mode, Arabic on every new screen, larger text, Android, tablets, and choosing real photos or a video.
- **Checked (2026-11-12), Seen by:** `npm run check` (224 tests, 5 new). iPhone 18 Pro simulator, English, light: as the owner Khadija, Play on Karl Burke's update records a view and shows no "Seen by"; signed in as Karl Burke on the same phone, the update shows "Seen by 1 member" with "K", and the sheet lists Khadija, "now". Maestro `.maestro/seen-by.yaml` (new), `members-home.yaml` and `posts-and-settings.yaml` pass. **Not checked yet:** Arabic, dark mode, Android, tablets.
- **Checked (2026-11-12), likes and comments by whoever is signed in:** `npm run check` (232 tests). iPhone 18 Pro simulator, English, light: the owner Khadija likes Karl Burke's update ("Liked by Khadija") and comments as herself; then Karl Burke, on the same phone, opens Likes and sees "Khadija, Al Leith Racing Member" with no profile to open. Maestro `.maestro/owner-reactions.yaml` (new) and `posts-and-settings.yaml` pass.
- **Checked (2026-12-14), the screen tests again:** likes, comments and "seen" marks are wiped from the phone at sign-out (PR #100), so one account can no longer see another's on the same phone. `owner-reactions.yaml` now checks the owner's side only (her like, her comment, and the Likes list naming her with no profile to open). `seen-by.yaml` checks that the owner never sees "Seen by" and that Karl Burke sees the watched line. Seeing another account's reactions comes back once our server keeps them ([#156](https://github.com/scottii333/al-leith-racing/issues/156)). New update: Post stays off without a video (rule R4), and `posts-and-settings.yaml` now checks that instead of posting words alone. All 19 flows pass on the iPhone 17 Pro Max simulator.
- **2026-12-16, Seen by from our server (issue #156):** `npm run check` passes with the new tests in `src/lib/api/update-views.test.ts`. `seen-by.yaml` now checks that the owner's Play reaches Karl Burke's "Seen by" sheet as "now" after signing in as him, and `owner-feed.yaml` checks Unseen, which reads `seenByMe` from our server. **Still to do:** see it on a phone (owner's iPhone), run `seen-by.yaml` and `owner-feed.yaml`, Arabic, dark mode, Android.

- **Built (2026-12-19), posting an update (decision 0085):** the tests in `src/lib/post-update.test.ts`, `src/lib/api/post-update.test.ts`, `src/lib/pick-photo.test.ts`, `src/lib/api/updates-media.test.ts` and `src/features/members/feed-post.test.ts` cover the links, the files in order, nothing made unless every file arrived, a failure that keeps the choices, photos and videos read, and an update with no horse. `.maestro/new-update.yaml` is added (result in [testing.md](./testing.md)). **Not checked yet:** a long video on a weak signal, Android, Arabic, dark mode, and the owner's check on his own phone.
- **Built (2026-12-16), likes on our server:** `npm run check` passes, with tests for the like calls, the like shown at once and put back on a failure, quick taps sent in order with one refresh after the last, nothing sent when signed out, (`src/lib/api/likes.test.ts`). `owner-reactions.yaml` and `posts-and-settings.yaml` now take the like off first when the development test data already has it, since likes stay on our server between runs. **Not checked yet:** the flows on a simulator, and the owner's check on his own phone.

## Planned (needs our server)

Sending likes and comments live; real notifications (push, through Amazon SNS, with a paid Apple account: decision 0046); changing the password; editing a posted update.
- **Checked (2026-12-17), comments on our server:** `npm run check` passes (1135 tests, 14 new for reading, paging and sending). On the iPhone simulator, the owner posted comments in `owner-reactions.yaml` and `posts-and-settings.yaml`, they were in the database, and after signing in again `owner-reactions.yaml` found its comment still there; both flows ran twice, and `seen-by`, `owner-feed` and `members-home` still pass. **Not checked yet:** the failure messages on a phone (no connection, update removed), more than 30 comments (paging), Android and Arabic.
- **Checked (2026-12-17), edit and delete a comment:** `npm run check` passes (14 + 9 new tests for edit, remove and who may). On the iPhone simulator `.maestro/comments.yaml` passes twice in a row: the owner writes a comment, edits it (it says "edited"), the system admin sees Delete but no Edit and deletes it, and the row disappears (hidden in the database). **Not checked yet:** the failure messages on a phone, a comment removed by someone else while it is open, Android and Arabic.
- **Built (2026-12-19), replies to comments:** `npm run check` passes with 18 new tests: `src/lib/api/comment-replies.test.ts` (the replies page and its cursor, bad ids never sent, the replies saved under the comments so one renewal covers both, the parent id sent with a reply), `src/features/post/reply-view.test.ts` (View or Hide words with the Arabic plurals, which replies show, the box's key), `src/lib/api/notifications-reply.test.ts` and `src/features/notifications/server-notice-words.test.ts` (the reply notification in both languages). The Maestro flow `.maestro/comment-replies.yaml` is **written, not yet run** (the server was not merged); the screens were not yet seen on a simulator. Sending, editing and removing a reply renew the comments list, the replies below it and the update's comment number.
- **Checked (2026-12-18), an opened notification loses its tint:** `npm run check` passes, with tests for the rule (`src/features/notifications/notifications.test.ts`, `isNewRow`: a row new when the list opened stays new, an opened row never does, the others are not touched; the opened-row test fails on the old rule). The members' list now does what the visitors' list already did. Maestro `reports.yaml` checks it on the iPhone 17 Pro Max simulator (English, light): the admin's new notification says Unread, and after opening it and going Back it no longer does. **Not checked yet:** Android, Arabic, dark mode, larger text.
