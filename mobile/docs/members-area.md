# Members' area (after sign-in)

**In plain words:** what members and owners of Al Leith Racing Club see after they sign in. It has its own bar at the bottom with five items, shown as icons only (screen readers still say each name). Owners and the admin: **Updates, Races, Trainers, Horses, Account** (Trainers built 2026-11-14, [decision 0045](./decisions/0045-owner-trainers-tab.md)). A trainer: **Updates, Races, +, Horses, Account**, where the + opens New update (built 2026-11-14, [decision 0040](./decisions/0040-icon-menus-and-trainer-plus.md)). (Updates was called Home; posts are now called updates, 2026-11-09.) All tabs are built. Horses, Account (your profile) and the Trainers list are described in [horses-and-profiles.md](./horses-and-profiles.md). Only a signed-in account with a role gets in: sign in with a development account from [local-accounts.md](./local-accounts.md) while our API runs ([decision 0028](./decisions/0028-real-sign-in.md)).

**Community rules first:** until a member agrees to the community rules, this area shows the Community rules screen instead of its menu and tabs, for every role ([sign-in.md](./sign-in.md#community-rules-before-the-members-area), [decision 0076](./decisions/0076-community-rules.md), built 2026-12-16).

## Who sees what (roles)

Three roles, approved by the owner on 2026-11-09 ([decision 0027](./decisions/0027-trainer-and-owner-roles.md), preview: https://claude.ai/artifact/LQPjd43qYSqJbwNg57neay):

| Role | Sees | Status |
|---|---|---|
| **Trainer** | Only their own updates (photos and videos), races and horses, which they add themselves, and who watched each update | Updates, Races, Horses, Account and "Seen by" built |
| **Owner** ("Al Leith Racing Member") | Every trainer's updates, races and horses, with a trainer filter | Updates (search, Filter sheet with Unseen), Races and Horses (search, Filter sheet, sort) built |
| **System admin** | The same as an owner, plus the admin tools in Account: Members, invites, name corrections, removals, reports, public content and the admin record ([admin.md](./admin.md)). Never adds horses or races | As the owner; admin screens built and saving to our server |

**Built now:** the roles in the database, the session that remembers who is signed in (`src/lib/session.ts`), the rule that nobody enters this area without signing in, and **real sign-in** (2026-11-09): the role comes from the account itself (test accounts: [local-accounts.md](./local-accounts.md)). Account follows the role (a trainer's profile, or an owner's name and "Al Leith Racing Member"), Horses shows a trainer's own horses or every horse for an owner, and Settings shows who is signed in. **Built since:** the trainer screens, Seen by, and the owner's Trainers row, feed filter and Races (2026-11-12). Likes, comments, notifications and new updates are saved on our server for whoever is signed in.

## Updates (was Home)

**A trainer (built 2026-11-09):** only their own updates (photos and videos), newest first. They post with the **+** in the middle of the bottom menu (it replaced the header's New update button on 2026-11-14); it opens New update over the tab they are on, or over Updates when they are on Races. No Trainers row: a trainer sees only their own things. With no updates yet, the feed says "No updates yet." in the shared empty block, with a New update button under it (since 2026-12-19; before, a note over the latest win's photo; shortened 2026-12-15, it used to tell everyone to tap a + that only trainers have). An owner or the admin sees the same without the button. Owners and the admin do not get the +; only trainers post.

**An owner or the admin (approved owner view, 2026-11-09, preview https://claude.ai/artifact/LQPjd43qYSqJbwNg57neay, owner screen 1):** every trainer's updates and the **Trainers** row. "Community" is now "Trainers" and the "Next race" card is gone (built 2026-11-12). **Search and the Filter sheet (built 2026-11-12, redesigned 2026-11-14 as design C, [decision 0039](./decisions/0039-one-filter-sheet.md)):** a search bar ("Search trainers or horses") with one round **Filter** button beside it (a small number shows how many choices are on), and one line under it saying what is shown ("26 updates", "2 updates · Unseen · Karl Burke", "50+ updates" while there are older ones not loaded yet; "No updates" when they could not load, as the canvas's Error board shows). Filter opens one sheet: **Show** (All or Unseen) and **Trainer** (tick several: every trainer account, A to Z, with their photo or the logo). **Clear all** turns everything off; **"Show 2 updates"** applies and closes; nothing changes before that. Swiping the sheet down (or Back on Android) closes it unchanged. Unseen hides the updates already watched when it was turned on (or when an older page brings them), so a video never disappears while it plays. While a search or filter finds little, the app loads older updates by itself until five show or there are none left. Since 2026-12-16 "watched" comes from our server (`seenByMe` on each update, issue #156), so it holds across days and phones; a Play our server kept counts at once. The **Trainers row** (checked against the canvas 2026-12-19) shows each trainer as a 96 square tile with rounded corners (photo, or the logo when there is none), the name below, and "See all" in the dark text colour; with no trainer accounts it shows one empty tile and "No trainers yet."; it hides when the updates could not load. "No updates yet." and "No updates match your choice." use the muted sign for owners and the admin (navy only beside a trainer's New update button). While a filter or search is on, the Trainers row hides, and "No updates match your choice." shows when nothing matches. **Look (checked against the canvas 2026-12-19):** search bar 46 high with a 20 icon, Filter button a 44 circle with a 22 icon, 10 between them; the line under them starts at the same edge as the bar; a filter being on turns the button navy with a red number badge. In the sheet "Clear all" is 15 regular in the dark text colour, each trainer's name is 17 semibold beside a 40 photo, rows are 48 apart and the tick box has corners 5 round. The same sheet serves Races and Horses (both "Filter and sort": a sort and trainers). The rest of the design below still applies.


The design the owner chose ("option B", 2026-11-07, previews: https://claude.ai/artifact/Vqa9Yb2iLy4DSiT7ppCvxx):

1. **Header:** the stable's logo and name, **Public pages** (a globe, since 2026-12-21, issue #583: opens the public Home on top, and its Account tab or Back returns) and **Notifications** (the bell). New update moved to the menu's + (trainers only, 2026-11-14). See [posts-notifications-settings.md](./posts-notifications-settings.md).
2. **Trainers (owners and the admin):** every trainer account from our server (`GET /trainer-accounts`, since 2026-12-16) as cards with their photo (or the Al Leith logo) and full name, that swipe sideways, and "See all N", which switches to the Trainers tab (2026-11-14). Hidden when there is no trainer account. See [horses-and-profiles.md](./horses-and-profiles.md).
3. **The feed:** the club's internal updates. Each post shows:
   - who posted it: the trainer's account as photo (or the Al Leith logo) and full name, then "Trainer · 16 Dec 2026, 6:42 pm" (the day and time it was posted, 12-hour, in the phone's own time zone and language, so a member in the UK sees their own local time); tapping it opens their profile, and " · edited" after the time once the trainer has changed the update, for everyone (built 2026-12-19, rule R25); on a trainer's own update a "…" opens Edit update and Remove update (feed only, built 2026-12-19, rules R25 and R26),
   - the photo or video from edge to edge, or several that swipe sideways with "1/2" and dots (built 2026-12-19, [decision 0085](./decisions/0085-updates-with-photos-videos-and-a-feeling.md)); while our server has no link for a file yet, a plain block with the horse sign,
   - **Like** and **Comment**, the number of likes beside the heart, and "View all comments". There is no Share and no link out: updates stay inside the club,
   - tapping the photo or video opens the update on its own page,
   - the horse's name in bold, when the update has one, the trainer's feeling with its small drawing, and their words, shortened to 3 lines in the feed.

**From our server (2026-12-16, issue #156):** the feed is the updates our server sends (`GET /updates`), 50 at a time, newest first; a trainer gets only their own. Older ones load as the reader nears the end, with a small spinner; if they do not come, "Could not load more" with "Try again" stands under the last update, and after the very last one there is nothing (2026-12-24, issue #440). There are no sample updates any more ([decision 0029](./decisions/0029-sample-video-updates.md) is replaced). The first load with nothing saved shows update-card shapes with a shimmer after 0.3 seconds ([decision 0064](./decisions/0064-skeleton-loading.md)); a failed load shows "Could not load updates" with "Try again"; pulling the feed down asks again, and a failed refresh keeps the saved copy with a short note. Likes are kept on our server since 2026-12-16 ([posts-notifications-settings.md](./posts-notifications-settings.md)); Seen by too, since 2026-12-16; comments too, since 2026-12-17.

**The number of new updates (owners and the admin, built 2026-12-16, issue #296, rule R24):** a red number on the Updates tab icon, the same as the bell's ("option A"): white figures on red, "99+" above 99, nothing at 0, mirrored in Arabic. It counts the updates posted since the person last opened Updates; a screen reader says "Updates, 3 new". Opening Updates asks the feed again; once that fresh answer shows, the app tells our server (`POST /updates/seen`) and the number goes away. An old copy shown while the refresh loads, or after it failed, never counts as seen, so a new update is never missed. A newer update that loads while Updates stays open (pulling down, or coming back to the app) is marked too, and the same newest update is never sent twice. A failed call only leaves the number up until the next time. The number is asked again when the app comes back to the front; it is not live yet ([decision 0008](./decisions/0008-realtime.md): realtime comes later). Trainers never get it: the app never asks for them, and our server refuses them. On iPhone with iOS 26 or newer, Apple's own bar draws the number in the bell's red and reads it out itself, so it gets the plain name "Updates"; that needs a new development build, since the bar's native code changed.

## Races, Trainers, Horses, Account

- **Trainers (owners and the admin, built 2026-11-14):** the middle tab. Every trainer account from our server (since 2026-12-16, never the public Team page) with a search box, and no Back because it is a tab's first page; a trainer opens their profile inside the tab, and Back returns to the list. Trainers do not get this tab. See [horses-and-profiles.md](./horses-and-profiles.md).
- **Races:** a trainer sees only the races they add, from our server since 2026-12-15 ([decision 0032](./decisions/0032-trainers-add-their-races.md)); owners and the admin see every trainer's upcoming races in one list, soonest first, read only, with no calendar, and narrow it with the search and the Filter and sort sheet ([decision 0037](./decisions/0037-owner-races.md), [decision 0043](./decisions/0043-owner-races-all-trainers.md)). A race card opens that race on its own page, inside Races (since 2026-12-16, [decision 0073](./decisions/0073-race-page.md)). See [races-screen.md](./races-screen.md).
- **Horses:** a trainer sees their own horses, from our server since 2026-12-15, and adds one with "+ Add horse" ([decision 0033](./decisions/0033-trainers-add-their-horses.md)); owners and the admin see every listed horse, read only. See [horses-and-profiles.md](./horses-and-profiles.md).
- **Account:** a trainer sees their own profile, made from their account (the Al Leith background, their photo or the Al Leith logo, name, Updates and Horses), Edit profile, and the gear for Settings. Owners and the admin see the settings directly, with their profile card on top (opens Edit profile) and Sign out ([decision 0038](./decisions/0038-account-is-settings.md)). See [horses-and-profiles.md](./horses-and-profiles.md).

## Flow (what a tap does)

```mermaid
flowchart LR
  signin["Sign in with email and password"] -->|"role from our server (GET /me) starts the session"| rules{"Community rules agreed?"}
  rules -->|"yes"| home["Updates tab"]
  rules -->|"no: Community rules, I agree (built 2026-12-16)"| home
  home -->|"trainer"| own["Only their own updates"]
  bar["Bottom menu"] -->|"+ (trainers only, built)"| newpost["New update, over the current tab"]
  newpost -->|"Post: upload link, files to S3, then the update (built 2026-12-19)"| server
  home -->|"a trainer's own update: ... Edit update (built 2026-12-19)"| editpost["Edit update, over the current tab"]
  editpost -->|"Save: new files to S3, then PATCH /updates/id"| server
  home -->|"a trainer's own update: ... Remove update, then Remove (built 2026-12-19)"| server
  bar -->|"Trainers (owners and the admin, built)"| trainers["Trainers tab: every trainer account, search"]
  accounts["Our server: GET /trainer-accounts (built 2026-12-16)"] --> trainers
  home -->|"See all (owners)"| trainers
  trainers -->|"a trainer"| tprofile["Their profile, inside the Trainers tab; Back returns"]
  home --> races["Races: every trainer's races (owners) or your races (trainers)"]
  races -->|"a race card"| race["The race's page, inside the Races tab; Back returns (built 2026-12-16)"]
  home --> horses["Horses: every horse (owners) or your horses (trainers)"]
  home --> account["Account: a trainer's profile; owners and the admin, the settings"]
  home -->|"Trainers card"| profile["The trainer account's profile: GET /updates?trainerId= (built)"]
  server["Our server: GET /updates (built 2026-12-16)"] -->|"50 at a time, a trainer's own only"| home
  home -->|"tap an update"| post["The update's page: GET /updates/<id> (built)"]
  home -->|"tap who posted"| account2["The trainer account's profile (built)"]
  unseen["Our server: GET /updates/unseen-count (built 2026-12-16)"] -->|"owners and the admin"| bar
  home -->|"opened: POST /updates/seen (owners and the admin)"| unseen
  home -->|"Filter (owners)"| sheet["Filter sheet: Show (All, Unseen), Trainer (built)"]
  sheet -->|"Show N updates"| home
  account -->|"Settings, Sign out"| public["Public Home"]
  released["A released app, or a link to /members/... while signed out"] -->|"sent back"| public
```

## Parts and where they live

| Part | File | Job |
|---|---|---|
| Who is signed in and their role (with tests) | `src/lib/session.ts` | Kept while the app is open; real sign-in fills it later |
| The gate (signed in only) and Android Back | `src/app/members/_layout.tsx` | Android Back on Updates closes the app ([where Back goes](./navigation.md#where-back-goes)) |
| The tabs, the trainer's +, the owners' Trainers | `src/features/members/members-navigator.tsx`, the same floating menu as the public pages on both phones ([decision 0069](./decisions/0069-members-menu-floats.md)) | Icons only; a new tab also gets its picture in the file's `pictures` list |
| The + tab's empty page, and where the + opens New update (with tests) | `src/app/members/new-update.tsx`, `src/features/new-post/new-update-href.ts` | The phone never shows the page; the tap opens New update |
| Edit update and the "…" menu on a trainer's own update (with tests) | `src/features/edit-update/`, `src/features/members/post-meta.ts` | Opens over the current tab as `/members/edit-update/<id>`; see [posts-notifications-settings.md](./posts-notifications-settings.md#edit-update-the--on-a-trainers-own-update-in-the-feed) |
| Which menu items a role gets (with tests) | `memberTabs` in `src/features/members/member-tabs.ts` (uses `postsUpdates` and `seesAllTrainers` in `src/lib/session.ts`) | The + for trainers; Trainers for owners and the admin |
| One history for each of Home, Races, Trainers, Horses and Account | `src/app/members/(home,races,trainers,horses,account)/_layout.tsx` | A horse, a race or a profile opens inside its tab, so the bar stays (Races since 2026-12-16, [decision 0073](./decisions/0073-race-page.md)) |
| The tab pages | `home.tsx`, `races.tsx`, `trainers.tsx`, `horses.tsx`, `account.tsx` in `src/app/members/(home,races,trainers,horses,account)/` | Show the screens. Nothing else. |
| Home | `src/features/members/members-home.tsx` | Header, search and Filter (owners), Trainers row (owners), the feed |
| The number of new updates (with tests) | `src/lib/api/updates-seen.ts` (count and "seen"), `src/features/members/updates-tab.ts` (the figures and the screen reader's words), `src/features/members/use-mark-updates-seen.ts` (marks seen when the feed opens), `src/components/ui/count-badge.tsx` (the red number, shared with the bell) | Owners and the admin only; Apple's bar draws its own in `modules/glass-tab-bar` |
| Owner feed: choices, search, Unseen from `seenByMe` (with tests) | `src/features/members/use-owner-feed.ts`, `feed-filter.ts`, `updates-filter.tsx` (the bar and the sheet) | |
| Older updates as the reader nears the end (with tests) | `src/lib/api/updates-feed.ts` (the pages), `src/lib/api/saved-updates.ts` (changing one update on any page), `src/features/members/use-older-updates.ts` (when to ask), `feed-end.tsx` (the spinner and the problem) | `GET /updates?after=` |
| The search bar with Filter beside it, the one Filter sheet, its rows, and the line saying what is on (with tests); shared with Races and Horses | `src/features/trainer-filter/` (`filter-bar.tsx`, `filter-sheet.tsx`, `filter-rows.tsx`, `filter-summary.ts`) | |
| Ticking trainers; every trainer or none means "every trainer" (with tests) | `src/lib/trainer-choice.ts` | |
| Reading updates from our server (with tests) | `src/lib/api/updates.ts` | `GET /updates` and `GET /updates/<id>`; checks every field and drops bad rows. A file with no link stays in what was read, so an edit keeps it; `feed-post.ts` leaves it out of what is shown |
| A post, its author and the feed as posts (with tests) | `src/features/members/feed-post.ts` | Turns a server update into the card's shape; the trainer accounts for the Filter sheet |
| One post | `src/features/members/post-card.tsx` | Author (photo or logo, name, "Trainer · date"), photos and videos, Like, Comment, horse, feeling and words (`post-caption.tsx`) |
| The feed's loading shapes | `src/features/members/post-card-placeholder.tsx` | Shimmer while the feed or one update loads |
| Menu colours | `src/components/navigation/floating-tab-bar.tsx` (both menus) | Navy chosen icon on both phones (navy for every icon on Android) |
| Menu icons, shared with the public tabs | `src/constants/tab-icons.ts`, `src/assets/icons/tabs/` (drawn by `scripts/make-tab-icons.mjs`) | Phosphor on both phones ([0048](./decisions/0048-phosphor-icons.md)); filled icon for the chosen tab; the always-navy + |
| Every word | `src/messages/en.json`, `ar.json` (`members.*`) | See [translations.md](./translations.md) |

## What was checked, and what was not

- **Checked (2026-11-07):** `npm run check` (100 tests, 7 new). iPhone 18 Pro simulator, English, light: Sign in with empty boxes opens Home, posts show Like and Comment only, the four tabs work, Sign out returns to the public app. Maestro `.maestro/members-home.yaml` passes.
- **Checked (2026-11-12), owner search and filter:** `npm run check` (234 tests, 11 new). iPhone 18 Pro simulator, English, light, as the owner Khadija: the search bar and chips, the filter page (All trainers, Karl Burke ticked, Apply, "Filter, 1 on", only his updates, Trainers row hidden), a Karl Burke chip, Unseen hiding the update just watched, All bringing everything back, search for Rakaan. Maestro `.maestro/owner-feed.yaml` (new), `members-home.yaml`, `seen-by.yaml` and `horses-and-profiles.yaml` pass. **Not checked yet:** Arabic, dark mode, Android, tablets, larger text.
- **Built (2026-11-14), design C:** one Filter button beside the search bar and one sheet replace the chips and the full-screen trainer list; the line under the bar says what is shown. `npm run check` passes; `owner-feed.yaml` is updated. **Not checked yet:** the simulator run and the Maestro flows (the lead runs them next), Arabic, dark mode, Android, tablets, larger text.
- **Built (2026-11-14), the owners' Trainers tab:** `npm run check` passes (new `member-tabs.test.ts`); `horses-and-profiles.yaml` and `members-home.yaml` are updated. **Not checked yet:** the simulator run and the Maestro flows (the lead runs them next), Arabic, dark mode, Android, tablets.
- **Built (2026-12-16), the feed from our server:** `npm run check` passes (new `updates.test.ts`, `feed-post.test.ts`, `visible-post.test.ts`). **Not checked yet:** a run on the owner's phone with the development trainer's 6 test updates, the Maestro flows (updated to the development data, not run), Arabic, dark mode, Android, tablets.
- **Built (2026-12-16), the number of new updates:** `npm run check` passes (new `updates-seen.test.ts`, `updates-tab.test.ts`); `horses-and-profiles.yaml` checks the number goes away when Updates opens (passes, 2026-12-19). **Not checked yet:** a run on the owner's phone (needs a new development build for Apple's bar), Arabic, dark mode, Android, VoiceOver and TalkBack.
- **Not checked yet:** dark mode, Arabic, larger text, Android and tablets.

## Planned (needs our server)

Reactions and comments that appear live (realtime is not built).
