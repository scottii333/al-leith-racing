# Horses, profiles and the Trainers list

**In plain words:** in the members' area, **Horses** shows the horses the stable gave you, each with its own page. For a **trainer**, **Account** is their own profile, like Instagram, made from their account: the Al Leith brand background, their initials, the counts, name and role (no bio), then their **Updates** and **Horses**. For owners and the admin, Account is their **settings**, shown directly, with their profile card on top. On Updates, owners see the **Trainers** row; tap a trainer to see their profile. Designs chosen by the owner on 2026-11-07 (previews: https://claude.ai/artifact/Dg5pCDRza9mhYwXYZtNouc).

## Who may change what

| Thing | Who sets it | Can a member change it? |
|---|---|---|
| A trainer's horses | The owner's list, then the trainer | **Trainers: yes**, they add horses with "+ Add horse" ([decision 0033](./decisions/0033-trainers-add-their-horses.md)). Owners and the admin: no, their Horses tab has no Add. Until 2026-12-15 it also had a lock line, "(number of horses) · Added by Al Leith Racing"; the owner removed it to keep the words short. |
| Each horse's details (breed, colour, sire, dam) | The trainer who added the horse, when adding or editing it (since 2026-12-19, rule R9) | **Trainers: yes**, all optional, with the country, year foaled and sex. Owners and the admin only read them. |
| Name | The system admin | No. Edit profile says so. |
| Profile photo | The member | Yes, in Edit profile. |
| Cover (the top background of a profile) | Al Leith Racing | No. Everyone has the same Al Leith brand background ([decision 0038](./decisions/0038-account-is-settings.md)). |
| Bio | Nobody | There is no bio ([decision 0027](./decisions/0027-trainer-and-owner-roles.md)). |

## Horses tab

- Big photo cards, one per row on a phone, two on a tablet. Tapping one opens the horse: on iPhone the card grows into the page, on Android the page slides in ([decision 0025](./decisions/0025-in-app-motion.md)). Each card has the horse's name on a glass bar, with the trainer and the number of wins.
- **No photo yet:** the card shows the Al Leith swirl with the logo on a cream circle near the top, as in the flow canvas. (The logo has black parts, so it always sits on cream, also in dark mode.) Look and sizes: [design-system.md](./design-system.md), "A horse with no photo".
- The photo is the horse's newest win photo, from the wins list (matched by the horse's name, also for a trainer's horse from our server). A trainer does not choose a photo when adding a horse: that waits until our server can keep photos (owner's choice 2026-12-15, [decision 0033](./decisions/0033-trainers-add-their-horses.md)).
- **A trainer** sees the title **"Your horses"**, how many ("1 horse") once they are in, and **one Add at any time**: the outlined **"+ Add horse"** at the top (it was a small + until 2026-11-14) while the list loads, after a failed load and when there are horses. With no horse yet the pill is gone and the latest win's photo says "No horses yet." with one light **Add horse** button (`src/features/members/add-place.ts` picks the one place, with tests). Until 2026-12-15 a dashed "+ Add a horse" also sat under the cards and the count line said "· Add more with Add horse"; the owner removed both so each screen has one Add ([decision 0033](./decisions/0033-trainers-add-their-horses.md)). **The list comes from our server since 2026-12-15 (issue #156):** only the horses linked to the trainer's own account, so a new trainer starts with "No horses yet." While it loads for more than 0.3 seconds, card shapes shimmer ([decision 0064](./decisions/0064-skeleton-loading.md)); if it cannot load, "Could not load horses" with **Try again**; pulling down loads it again, and a saved copy stays on screen with a short note when a refresh fails.
- **Add a horse** slides up with these boxes in this order: **Name** (required), **Sex** (round chips), **Breed** (the phone's own menu with Thoroughbred, Arabian, Quarter Horse and Other, a "No breed" row and an x to take it back), **Colour** (up to 40 letters), **Year foaled**, **Bred in** (round chips), **Sire** and **Dam** (up to 80 letters each). Everything but the name is optional; a blank box is not sent, so our server keeps nothing for it (built 2026-12-19, rule R9). The same form is Edit horse, with the boxes filled in; clearing a box and saving clears it on our server. There is no photo box until our server can keep photos. Add checks the name (registered name in English letters, up to 30, not already in the trainer's list) and the year (a whole year, within the last 25 years); a message clears once its box is fixed. **When all is right, Add sends the horse to our server**, which checks the same rules again, links the horse to the trainer's own account, and refuses a name another trainer already uses ("This horse is already in the stable."). The Add button shows a spinner while it waits and ignores a second tap. If saving fails, one line at the top of the sheet says why (no connection, sign-in ended, not accepted, or not available right now, which also covers too many tries in a minute) and nothing is lost from the boxes. An answer that arrives after Cancel changes nothing on the sheet. After a save the sheet closes, a short "Horse added" toast slides down at the top ([decision 0071](./decisions/0071-saved-toast.md)), and the list loads again with the new horse. Until 2026-12-15 Add said "This needs our server"; before that an added horse was kept on the phone while the app was open. The sheet measures its own safe area, so on iPhone the space under the last box is the home bar only, not the tab bar it covers (fixed 2026-11-14, as in the Filter sheet). Files: `trainer-horses-screen.tsx`, `add-horse-sheet.tsx`, `use-horse-form.ts`, `src/lib/data/horse-input.ts` (checks, with tests), `src/lib/api/horses.ts` (loading and sending, with tests).
- **Edit horse and Remove horse** (built 2026-12-19, issue #285, rule R9, [decision 0077](./decisions/0077-trainer-edits-and-removes-a-horse.md)): on a horse's page, only the trainer who added the horse sees a "…" at the top, opposite Back (our server sends who added it, `addedBy`, and the phone compares it with the signed-in account; owners and the admin never see it, and our server checks again). It offers **Edit horse** and **Remove horse** in red. **Edit horse** opens the Add horse form filled in, titled "Edit horse", with Cancel and Save: Save stays off until a box changes, shows a spinner while it saves, and sends the whole horse (a box cleared is cleared on our server). The same name checks run, except that the horse is not a clash with its own name. A name the stable already has is refused ("This horse is already in the stable."). A horse with wins keeps its name: the Name box says "A horse with wins keeps its name." before anything is sent (the phone knows the wins from the wins list, so a win our server has and the phone does not shows the "already in the stable" line instead, because our server answers both with the same 409). After a save the sheet closes, the toast "Horse updated" shows, and a new name opens the horse's new link. **Remove horse** asks "Remove this horse?" with "Its races and updates go with it." and the buttons Cancel and Remove; Remove goes back to the Horses list with the toast "Horse removed". Our server hides the horse with its races and updates, so the system admin can bring them back; a horse already gone counts as removed, and a failure shows the alert "Could not remove this horse" with the reason. After either, the horses, races and updates are asked again. Files: `horse-actions.tsx`, `horse-editing.ts`, `use-remove-horse.ts`, `src/lib/api/edit-horse.ts`, `src/lib/api/remove-horse.ts` (with tests).

### An owner's Horses: search, filter and sort (built 2026-11-12, redesigned 2026-11-14, from our server since 2026-12-16)

Owners and the admin see the title **"Horses"**, alone, and every trainer's horse from our server (`GET /horses`), read only. A horse a trainer just added shows there (after a pull down, or within 30 seconds); its notification opens Horses for now, and will open the horse's own page next (issue #263). While the list loads, card shapes shimmer after a short wait; if it cannot load, "Could not load horses" with Try again; pulling down asks again. With no horses at all it says "No horses yet." Above the cards (design C, `Owner-iPhone-11-Horses` and `12-HorsesFilter` on the UI canvas, [decision 0039](./decisions/0039-one-filter-sheet.md)):

- **"Search horses or trainers"** finds a horse by its name or its trainers' names as you type.
- **The round Filter button beside it** opens the **Filter and sort** sheet: **Sort** (Name A–Z, Name Z–A, By trainer, Recently added) and **Trainer** (the trainer accounts of the horses, A to Z, with their initials; ticking every trainer is the same as none). **Clear all** goes back to A–Z and every trainer; **"Show 4 horses"** applies and closes. The button shows a small number: each trainer ticked, plus 1 for a sort other than A–Z.
- **One line under the bar** says what is shown: "53 horses · A–Z", or "4 horses · Karl Burke · Z–A".
- "No horse matches your choice." when nothing matches.
- **Fixed on the way:** on a phone the cards used to pile on top of each other on the first open (the card's box was squashed to no height). The box now takes equal widths only on a tablet, where there are two columns.

## A horse's page

**Pull down (since 2026-12-18, issue #290):** pulling a horse's page down asks our server for the horses again. If asking fails, the page stays as it was and shows "Could not update, pull down to try again." above the tabs. **Not working yet when a card opened the page on an iPhone (iOS 18 and later):** the card grows into the page ([decision 0025](./decisions/0025-in-app-motion.md)), and iOS's own swipe down at the top closes that page before the refresh can start. A page opened another way, for example from a race, does refresh.

- A tall photo (or the logo) with the horse's name on it, the trainer above the name, and a Back button. Once the photo scrolls away, a bar fades in behind Back with the horse's name, covering the clock ([decision 0042](./decisions/0042-buttons-over-a-scrolling-cover.md)).
- Two tabs:
  - **Overview:** Age and Sex always show and read **"Not added yet"** until they are known. Breed, Colour, Sire and Dam, in that order, show only once they are entered, so an empty one has no row (since 2026-12-19). A server horse brings its four from our server; a listed horse of the owner's list has none, so it shows none. With no photo, the page cover shows the same swirl and cream logo circle as the card, only bigger (152 across). **Bred in** comes from the country code in the owner's horse list (for example "(IRE)" is Ireland). **Trainer** comes from the same list. For owners and the admin, the page shows the horse from our server; a horse our server does not know may be one of the Trainers tab's listed horses, which then shows from the list, only once our server has answered or could not. For a server horse, Bred in, sex, year foaled and the trainer come from our server and the trainer's account. For a trainer, the page shows their own horse from our server (sex, year foaled, country and their own name), with its wins from the wins list by name; a horse that is not theirs says it was not found. While it loads, Back and the photo's shape show; if it cannot load, "Could not load horses" with Try again.
  - **Record:** wins and Group wins counted from the wins list, the best win (the highest Group race), and every win. Tapping a win opens its race report. A horse with no wins says "No wins on record yet."
- There is no Pedigree tab (the owner's choice).

## Account tab (every role)

Built from the approved preview (screen 8 for trainers, 5 for owners), 2026-11-10:

- **A trainer (changed 2026-11-12, owner's choice; made from the account since 2026-12-15):** their own **profile**: the brand background, their **initials on navy** (the photo comes with issue #199), the counts, their name from the account and "Trainer", then the **Updates** and **Horses** tabs. **No bio.** **Edit profile** on the page and the gear for **Settings**. The **Horses** count and grid come from our server (the horses linked to the account, since 2026-12-15). Until they load there is no horse count and the grid shows two tile shapes; if they cannot load, the grid says "Could not load horses" with Try again, never "No horses". The **Updates** count and tiles come from our server too (since 2026-12-16, the feed, which holds only their own updates): until they load there is no update count and the tab shows two tile shapes; if they cannot load, "Could not load updates" with Try again; with none, "No updates yet." The account is not linked to the public Team page, so the Team page's photo and country are not used ([decision 0063](./decisions/0063-public-content-and-app-accounts-apart.md); owner's choice B on the design canvas, 2026-12-15). (Until 2026-12-15 it was the trainer's Team page profile; until 2026-11-12 it was name, label and three rows: Updates, Races, Horses.)
- **An owner or the admin (changed 2026-11-14, owner's choice, [decision 0038](./decisions/0038-account-is-settings.md)):** the **settings, shown directly**. No cover, no gear, no profile page. At the top the title "Account", then the **profile card**: their photo (or their initials on navy), their name, "Al Leith Racing Member · Edit profile" (or "System admin · Edit profile") and an arrow. The whole card opens Edit profile. Below it the Sign-in, App and Help groups, Sign out, the logo and the version. (Until 2026-11-14 it was the stable's latest win as a cover, initials, name and label, and a gear for Settings.)
- Files: `src/app/members/(home,races,trainers,horses,account)/account.tsx`, `src/features/profile/own-profile-screen.tsx` (a trainer's, from the account), `src/features/profile/profile-view.tsx` (the page itself, shared with other people's profiles), `src/features/settings/settings-screen.tsx` (owners and the admin, the same screen as Settings without Back).

## Profiles (other people's, and yours from a post)

- The **cover** runs from edge to edge, under the clock, with no rounded corners. It is **one Al Leith brand background, the same for everyone**, and nobody can change it ([decision 0038](./decisions/0038-account-is-settings.md)). Since 2026-12-05 it is the **Al Leith silk wave** (`src/assets/profile/cover.jpg`): a silk ribbon in the logo's crimson, black and emerald on brand navy, the same in light and dark. Navy shows behind it while it loads, and screen readers skip it because it is decoration. Until then it was plain navy.
- The **profile photo** sits on top of the cover, never under it.
- Back, More or the gear float over the cover. Once the cover scrolls away, a bar fades in behind them with the person's name, covering the clock ([decision 0042](./decisions/0042-buttons-over-a-scrolling-cover.md)).
- Counts ("2 updates", "4 horses"; "50+ updates" when a full page of 50 came back, since only the newest 50 are asked), name and role. **No bio** (removed 2026-11-12, so a trainer's profile looks the same to everyone).
- Tabs **Updates** (every update as a square photo, three to a row; tapping one opens the post) and **Horses** (two to a row; each opens the horse's page).
- **Your own profile** (a trainer's Account tab): Edit profile, and the gear that opens Settings. See [posts-notifications-settings.md](./posts-notifications-settings.md).
- **A trainer account's profile** (built 2026-12-16, opened by tapping who posted an update, a Trainers card or a row of the Trainers tab): initials, full name and "Trainer", their newest 50 updates (`GET /updates?trainerId=`) and their horses (`GET /horses`, the ones linked to their account), both from our server. It is the only profile in the members' area: one per trainer account, never a Team page trainer (decision 0063), so a Team page key in the link says "This profile could not be found." Owners and the admin open any account among the trainer accounts; a trainer only their own (rule R3). While the account is not known yet, a cover-sized shimmer; if the trainer accounts cannot load, "Could not load this profile" with Try again. Each tab then has its own shimmer or problem. Older updates past the first 50 come with paging (planned).
- **Back:** every profile opened from another page (the Trainers tab, Updates, a post) has Back, so you return to where you were. Only the Account tab has no Back.
- **Someone else's profile:** Back, and a "•••" button with **Report** (the App Store requires it wherever people post, Guideline 1.2). Members do not block each other; a report goes to the system admin (owner's choice, issue #206). Report opens a sheet where the member picks a reason and may explain; it is sent to our server (since 2026-12-17). Only owners and trainers see it, never the system admin, and not on your own profile.

## Edit profile

- Opens from a trainer's own profile, or from the profile card at the top of Settings (for owners and the admin, the top of Account). It is for **whoever is signed in**, and shows their initials until photos come (issue #199). Only the **profile photo** can be changed, with the phone's own photo picker ([decision 0022](./decisions/0022-photo-picker.md)). There is no bio and no cover to change (since 2026-11-14). The name is read only, with a note that only Al Leith Racing can change it. An owner or the admin without a photo sees their initials, never an empty circle.
- A photo must be a JPEG, PNG or HEIC and smaller than 10 MB; otherwise the member is told why. Our server will check the same rules again, because the app is never trusted.
- **Save needs our server.** For now it says "Not available yet. Nothing was saved."

## Trainers (was "Community", renamed 2026-11-12)

- **Who is listed (since 2026-12-16, issue #156):** the trainer accounts from our server (`GET /trainer-accounts`, A to Z; an invited trainer who has not signed in yet is listed, a removed one is not), never the trainers of the public Team page (decision 0063). Accounts have no photo yet (issue #199), so each shows their initials on navy, in the same card and row shapes. Only owners and the admin ask; our server refuses a trainer.
- **The Trainers tab (owners and the admin, built 2026-11-14, [decision 0045](./decisions/0045-owner-trainers-tab.md)):** the middle item of their menu. The title "Trainers", a search box ("Search trainers", by full name) and every trainer account as a list with their initials, "Trainer" and, once the horses are in, their number of horses. Shimmer rows while slow; "Could not load trainers" with Try again; pulling down asks again; with no trainer account, "No trainers yet." No Back: it is a tab's first page. No chips: everyone on it is a trainer. A trainer's row opens their profile inside the Trainers tab, and Back returns to the list. Trainers do not get this tab; a link to it sends them to Updates.
- **On Updates (owners and the admin):** a **Trainers** row of cards with each trainer's initials and full name (cards, not circles, so they are not mistaken for stories) and "See all N" (the real count), which switches to the Trainers tab. Card shapes while slow; "Could not load trainers" with Try again; with no trainer account the row is hidden. Trainers do not see it.
- The code keeps the old name (`src/features/community/`). The tab's page is `trainers.tsx`; the old address `/members/community` still works and opens the Trainers tab.

## Flow (what a tap does)

```mermaid
flowchart LR
  home["Updates (owners)"] -->|"Trainers card"| profile["Someone's profile"]
  home -->|"See all (switches tab)"| community["Trainers tab (owners, admin)"]
  menu["Bottom menu: Trainers"] --> community
  community -->|"a trainer"| profile
  home -->|"who posted"| profile
  api["Our server: GET /horses (a trainer's own, or every horse for owners and the admin)"] --> horses["Horses tab"]
  horses -->|"a card"| horse["Horse page: Overview / Record"]
  horses -->|"Filter (owners)"| sheet["Filter and sort sheet (built)"] -->|"Show N horses"| horses
  horses -->|"+ Add horse pill, or the Add horse button when empty (trainers)"| add["Add a horse (built)"] -->|"Add, all correct"| server["Our server checks and keeps the horse (built)"] -->|"saved"| horses
  add -->|"Add, a problem"| fix["Red box + what to fix"] --> add
  server -->|"name already used, or could not save"| add
  profile -->|"Horses tab, a horse"| horse
  account["Account (trainer: your profile)"] -->|"Horses tab, a horse"| horse
  account -->|"Edit profile"| edit["Edit profile (photo only)"]
  account -->|"Settings, Sign out"| public["Public Home"]
  ownerAccount["Account (owner, admin: the settings)"] -->|"profile card"| edit
  ownerAccount -->|"Sign out"| public
  horse -->|"a win"| report["Race report"]
  profile -->|"•••"| more["Report (a sheet, sent to our server)"]
  accounts["Our server: GET /trainer-accounts (owners, admin)"] --> home
  accounts --> community
  updates["Our server: GET /updates?trainerId="] --> profile
```

Home, Trainers, Horses and Account each keep their own history, so a horse or a profile opens **inside** the tab and the tab bar stays.

## Where the data comes from

| Data | From | Later |
|---|---|---|
| A trainer's own horses (Horses tab, horse page, Account, Add a race) | **Our server** (`GET /horses`, `POST /horses`) through `src/lib/api/horses.ts`; kept by the list keeper (TanStack Query, [decision 0067](./decisions/0067-server-data-tanstack-query.md)) | Built 2026-12-15 |
| Every trainer's horses, as owners and the admin see them (Horses tab, horse page) | **Our server** (`GET /horses`) through `src/lib/api/horses.ts` (`useHorses`) | Built 2026-12-16 |
| A trainer account's profile: their updates | **Our server** (`GET /updates?trainerId=`) through `src/lib/api/updates.ts` (`useTrainerUpdates`) | Built 2026-12-16 |
| A horse's record and photo | The wins list (`src/lib/data/wins-2025.ts`, `wins-2026.ts`) | Our server |
| Who is in the Trainers row and tab, and whose profile opens | **Our server** (`GET /trainer-accounts`) through `src/lib/api/trainer-accounts.ts` (`useTrainerAccounts`) | Built 2026-12-16 |
| A person's posts | **Our server** (`GET /updates`) through the feed (`useFeedPosts` in `src/features/members/feed-post.ts`), filtered by the account in `src/features/profile/profile-data.ts` | Built 2026-12-16 |
| Checking a chosen photo | `src/lib/pick-photo.ts` | Checked again on our server |

## Parts and where they live

| Part | File | Job |
|---|---|---|
| The tab stacks (Home, Races, Trainers, Horses, Account) | `src/app/members/(home,races,trainers,horses,account)/_layout.tsx` | Lets a horse, a race or a profile open inside its tab |
| Routes | `.../horses.tsx` (picks the trainer's or the owner's Horses), `horse/[key].tsx`, `account.tsx`, `member/[key].tsx`, `trainers.tsx` (the Trainers tab), `community.tsx` (old address, opens Trainers), `edit-profile.tsx` | Show the screens. Nothing else. |
| A trainer's Horses (from our server) | `src/features/horses/trainer-horses-screen.tsx`, `add-horse-sheet.tsx`, `use-horse-form.ts`, `horse-card-placeholder.tsx` (the shimmer shapes) | Loads, adds, shows loading and problems |
| An owner's or the admin's Horses (from our server) | `src/features/horses/owner-horses-screen.tsx` | Search, filter and sort, read only |
| The cards both roles share | `src/features/horses/horses-list.tsx`, `horse-card.tsx`, `horse-photo.tsx` | One list, one card |
| Horse page, Overview and Record | `src/features/horses/horse-screen.tsx` (finds the horse from our server; for owners and the admin, a sample horse when our server does not know it), `horse-page.tsx` (the page itself), `horse-panels.tsx`, `horse-facts.ts` (with tests) | |
| Talking to our server about horses (with tests) | `src/lib/api/horses.ts`, `src/lib/api/save-problem.ts`, `src/lib/api/load-state.ts`, `src/components/ui/save-problem-text.tsx` | Reads the answer safely, sends Add, names why a save failed, and picks loading, problem or content |
| The rules of the horse page and of Add's answer (with tests) | `src/features/horses/horse-view.ts`, `horse-form-outcome.ts` | A horse our server did not send is "not found" for a trainer; owners and the admin may get a sample horse instead; what the sheet does after our server answers |
| A profile's Updates or Horses before they load | `src/features/profile/profile-tab-not-loaded.tsx` | Tile shapes, or the problem with Try again |
| Profile | `src/features/profile/profile-screen.tsx` (a trainer account, from our server; what it shows is chosen in `account-profile-view.ts`, with tests), `profile-view.tsx` (the page itself), `profile-header.tsx`, `profile-content.tsx`, `profile-data.ts` (with tests) | |
| Edit profile | `src/features/profile/edit-profile-screen.tsx` | |
| The signed-in person's round photo (or initials) | `src/features/profile/signed-in-avatar.tsx` | Used by Edit profile and the profile card in Settings |
| Owner Horses: search, filter, sort (with tests) | `src/features/horses/horse-filter.ts`, `use-owner-horses.ts`, `horses-filter.tsx` (the bar and the Filter and sort sheet) | |
| Trainers row and page | `src/features/community/community-row.tsx`, `community-screen.tsx`, `src/hooks/use-trainer-list.ts` (the trainer accounts and where they stand, also used by the profile), `community-people.ts` (search and horse count, with tests) | |
| Words | `src/messages/en.json`, `ar.json` (`horses.*`, `profile.*`, `community.*`) | |

## What was checked, and what was not

- **Checked on the iPhone 17 Pro Max simulator, 2026-12-15 (one Add per screen):** Horses with one horse showed only the top pill (light). Where the one Add sits is covered by `src/features/members/add-place.test.ts`. **Not checked yet:** Horses empty on a phone, dark, Arabic, larger text, Android, tablets.
- **Checked (2026-11-07):** `npm run check` (all tests pass, 23 new). iPhone 18 Pro simulator, English, light and dark: Horses tab, a horse with a photo and one without, Overview and Record, the Community row and page with search, Antonio Cintra's profile with Back and More (Report, Block), Karl Burke's Account, Edit profile. Maestro `.maestro/horses-and-profiles.yaml` and `.maestro/members-home.yaml` pass.
- **Not checked yet:** Arabic, larger text, Android, tablets, and choosing a real photo in the picker (the simulator has only Apple's sample photos).

- **Checked (2026-12-15), a trainer's horses through our server (issue #156):** `npm run check` (616 tests). iPhone 17 Pro Max simulator, signed in as Karl Burke, against the local API and database: Horses starts with "No horses have been added to this account yet."; Add with no name says what to write; Sample Star with Great Britain, 2023 and Colt is saved (the database row shows the name, GB, colt, 2023 and Karl Burke as the trainer) and the list says "1 horse"; the horse's page shows Age 3, Colt, Great Britain and Trainer Karl Burke inside the Horses tab; the same name again ("sample  star") says "This horse is already in the stable."; Account says "1 horse" and its Horses grid shows it; Add a race's Choose a horse lists it; the Horses tab and the horse page in dark, and the Horses tab in Arabic (mirrored). Then, with our server made slow or failing on purpose: the trainer's Horses, Account's Horses grid and a horse's page show the shimmer while waiting and "Could not load horses" with Try again when it fails, never "No horses" (Account hides its horse count until the list arrives); Add a race's Choose a horse shows the same problem card; a horse's page keeps Back; Try again brings the horse back. **Not checked yet:** the save-problem lines on a phone (covered by tests), Android, tablets, larger text; the screen test `trainer-horses.yaml` waits for Cognito sign-in (issue #226).
- **Checked (2026-12-15), a trainer's own account (issue #200):** `npm run check` (544 tests). iPhone 17 Pro Max simulator, signed in as Karl Burke, invited as a trainer in development: Account is his profile made from the account ("KB" initials, Karl Burke, Trainer, "No updates · No horses", Edit profile, the gear to Settings), in English and Arabic, light and dark; Settings shows "Karl Burke, Trainer · Edit profile"; Horses shows "No horses · Add more with Add horse"; Add a horse with Sample Star, Great Britain and Colt says "This needs our server, which is being built. Nothing was changed." and nothing is added. **Not checked yet:** Android, tablets, larger text; the screen tests wait for Cognito sign-in (issue #226).
- **Checked (2026-11-10), a trainer adding horses:** `npm run check`. iPhone 18 Pro simulator as Karl Burke: "4 horses · Add more with +", Add with no name, a name already in the stable, a new horse with Great Britain and Colt, its page (Trainer Karl Burke, Colt, Great Britain, logo without a photo), and the horse offered in Add a race. Maestro `.maestro/trainer-horses.yaml` (new) and `trainer-races.yaml` pass. **Not checked yet:** choosing a photo (the simulator has no library photos set up for tests), Arabic, dark mode, Android, tablets.

- **Checked (2026-11-12), an owner's Horses:** `npm run check`. iPhone 18 Pro simulator, English, light, as the owner Khadija: the cards no longer pile up on the first open, sort Name Z–A from the menu, the filter with Karl Burke only ("Filter, 1 on", his horses, his chip), All, search for Vercors. Maestro `.maestro/owner-horses.yaml` (new), `trainer-horses.yaml` and `horses-and-profiles.yaml` pass. **Not checked yet:** Arabic, dark mode, Android, tablets.

- **Built (2026-11-14), design C:** the Filter and sort sheet replaces the chips and the sort menu, the owner's title is "Horses", and a trainer's "+ Add horse" replaces the small +. `npm run check` passes; `owner-horses.yaml` and `trainer-horses.yaml` are updated. **Not checked yet:** the simulator run and the Maestro flows (the lead runs them next), Arabic, dark mode, Android, tablets.
- **Checked (2026-12-16), owners and the admin from our server:** `npm run check` passes. iPhone 17 Pro Max simulator as the development owner: Horses lists the development trainer's horses, the filter and search work (`owner-horses.yaml` passes, updated for our server's horses), Sample Star opens from our server, and Vercors still opens from Antonio Cintra's profile on the Trainers tab; `horses-and-profiles.yaml` and `links-back.yaml` pass, updated for our server's horses. As the development trainer, Horses and Sample Star's page still work, and a link to Vercors says "This horse could not be found." (rule R3). **Not checked yet:** Arabic, dark mode, Android, tablets, larger text, and the owner's Horses offline.

- **Built (2026-11-14), the owners' Trainers tab:** `npm run check` passes; `horses-and-profiles.yaml` now checks "See all" switching to the tab (no Back), a profile and Back inside it, and the menu's Trainers item. **Not checked yet:** the simulator run and the Maestro flows (the lead runs them next), Arabic, dark mode, Android, tablets.
- **Built (2026-12-16), trainers from their accounts (issue #156):** `npm run check` passes (new tests for `trainer-accounts.ts`, `loadTrainerUpdates`, `trainerUpdatesQuery`, the Trainers search and horse count, and `accountProfileChoice`). `horses-and-profiles.yaml`, `owner-feed.yaml` and `members-home.yaml` now expect the development data (one trainer account, Karl Burke). **Not checked yet:** a phone run, the Maestro flows, Arabic, dark mode, Android, tablets.

## Planned (needs our server)

Saving Edit profile, a horse's photo (needs our photo storage), the admin entering a horse's details, accounts' photos (issue #199), paging a profile's updates past the newest 50.
