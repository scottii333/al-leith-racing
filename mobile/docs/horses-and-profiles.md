# Horses, profiles and the Trainers list

**In plain words:** in the members' area, **Horses** shows the horses the stable gave you, each with its own page. For a **trainer**, **Account** is their own profile, like Instagram, made from their account: the Al Leith brand background, their initials, the counts, name and role (no bio), then their **Updates** and **Horses**. For owners and the admin, Account is their **settings**, shown directly, with their profile card on top. On Updates, owners see the **Trainers** row; tap a trainer to see their profile. Designs chosen by the owner on 2026-11-07 (previews: https://claude.ai/artifact/Dg5pCDRza9mhYwXYZtNouc).

## Who may change what

| Thing | Who sets it | Can a member change it? |
|---|---|---|
| A trainer's horses | The owner's list, then the trainer | **Trainers: yes**, they add horses with "+ Add horse" ([decision 0033](./decisions/0033-trainers-add-their-horses.md)). Owners and the admin: no, the Horses tab says so with a lock line: "(number of horses) · Added by Al Leith Racing". |
| Each horse's details (sire, dam, breed…) | The system admin (with our server) | No. A trainer gives country, year foaled and sex when adding a horse. |
| Name | The system admin | No. Edit profile says so. |
| Profile photo | The member | Yes, in Edit profile. |
| Cover (the top background of a profile) | Al Leith Racing | No. Everyone has the same Al Leith brand background ([decision 0038](./decisions/0038-account-is-settings.md)). |
| Bio | Nobody | There is no bio ([decision 0027](./decisions/0027-trainer-and-owner-roles.md)). |

## Horses tab

- Big photo cards, one per row on a phone, two on a tablet. Tapping one opens the horse: on iPhone the card grows into the page, on Android the page slides in ([decision 0025](./decisions/0025-in-app-motion.md)). Each card has the horse's name on a glass bar, with the trainer and the number of wins.
- **No photo yet:** the card shows the Al Leith logo on a cream circle. (The logo has black parts, so it always sits on cream, also in dark mode.)
- The photo is the one the trainer chose when adding the horse, otherwise the horse's newest win photo, from the wins list.
- **A trainer** sees the title **"Your horses"** and how many, "No horses · Add more with Add horse" until our server lists a trainer's horses (issue #156), an outlined **"+ Add horse"** at the top (it was a small + until 2026-11-14) and "+ Add a horse" under the cards. **Add a horse** slides up: an optional photo, the **Name** (required), **Country bred** and **Sex** as round chips, and **Year foaled**. Add checks the name (registered name in English letters, not already in the stable) and the year; a message clears once its box is fixed. **Until our server keeps horses (issue #156), Add then says "This needs our server, which is being built. Nothing was changed."** and nothing is added (owner's choice 2026-12-15). Until 2026-12-15 an added horse was kept on the phone while the app was open. The sheet measures its own safe area, so on iPhone the space under the last box is the home bar only, not the tab bar it covers (fixed 2026-11-14, as in the Filter sheet). Files: `add-horse-sheet.tsx`, `use-horse-form.ts`, `src/lib/data/horse-input.ts` (checks, with tests).

### An owner's Horses: search, filter and sort (built 2026-11-12, redesigned 2026-11-14)

Owners and the admin see the title **"Horses"** and every horse, read only. Above the cards (design C, `Owner-iPhone-11-Horses` and `12-HorsesFilter` on the UI canvas, [decision 0039](./decisions/0039-one-filter-sheet.md)):

- **"Search horses or trainers"** finds a horse by its name or its trainers' names as you type.
- **The round Filter button beside it** opens the **Filter and sort** sheet: **Sort** (Name A–Z, Name Z–A, By trainer, Recently added) and **Trainer** (tick several, in team order, Karl Burke first). **Clear all** goes back to A–Z and every trainer; **"Show 4 horses"** applies and closes. The button shows a small number: each trainer ticked, plus 1 for a sort other than A–Z.
- **One line under the bar** says what is shown: "53 horses · A–Z", or "4 horses · Karl Burke · Z–A".
- "No horse matches your choice." when nothing matches.
- **Fixed on the way:** on a phone the cards used to pile on top of each other on the first open (the card's box was squashed to no height). The box now takes equal widths only on a tablet, where there are two columns.

## A horse's page

- A tall photo (or the logo) with the horse's name on it, the trainer above the name, and a Back button. Once the photo scrolls away, a bar fades in behind Back with the horse's name, covering the clock ([decision 0042](./decisions/0042-buttons-over-a-scrolling-cover.md)).
- Two tabs:
  - **Overview:** Age, Sex, Breed, Sire, Dam always show; until the admin enters them they read **"Not added yet"**. Colour shows once it is entered. **Bred in** comes from the country code in the owner's horse list (for example "(IRE)" is Ireland). **Trainer** comes from the same list.
  - **Record:** wins and Group wins counted from the wins list, the best win (the highest Group race), and every win. Tapping a win opens its race report. A horse with no wins says "No wins on record yet."
- There is no Pedigree tab (the owner's choice).

## Account tab (every role)

Built from the approved preview (screen 8 for trainers, 5 for owners), 2026-11-10:

- **A trainer (changed 2026-11-12, owner's choice; made from the account since 2026-12-15):** their own **profile**: the brand background, their **initials on navy** (the photo comes with issue #199), the counts, their name from the account and "Trainer", then the **Updates** and **Horses** tabs. **No bio.** **Edit profile** on the page and the gear for **Settings**. A new trainer's counts say "No updates" and "No horses" and the grid says "No updates yet." until our server keeps their things (issue #156). The account is not linked to the public Team page, so the Team page's photo and country are not used ([decision 0063](./decisions/0063-public-content-and-app-accounts-apart.md); owner's choice B on the design canvas, 2026-12-15). (Until 2026-12-15 it was the trainer's Team page profile; until 2026-11-12 it was name, label and three rows: Updates, Races, Horses.)
- **An owner or the admin (changed 2026-11-14, owner's choice, [decision 0038](./decisions/0038-account-is-settings.md)):** the **settings, shown directly**. No cover, no gear, no profile page. At the top the title "Account", then the **profile card**: their photo (or their initials on navy), their name, "Al Leith Racing Member · Edit profile" (or "System admin · Edit profile") and an arrow. The whole card opens Edit profile. Below it the Sign-in, App and Help groups, Sign out, the logo and the version. (Until 2026-11-14 it was the stable's latest win as a cover, initials, name and label, and a gear for Settings.)
- Files: `src/app/members/(home,trainers,horses,account)/account.tsx`, `src/features/profile/own-profile-screen.tsx` (a trainer's, from the account), `src/features/profile/profile-screen.tsx` (the page itself, shared with other people's profiles), `src/features/settings/settings-screen.tsx` (owners and the admin, the same screen as Settings without Back).

## Profiles (other people's, and yours from a post)

- The **cover** runs from edge to edge, under the clock, with no rounded corners. It is **one Al Leith brand background, the same for everyone**, and nobody can change it ([decision 0038](./decisions/0038-account-is-settings.md)). Since 2026-12-05 it is the **Al Leith silk wave** (`src/assets/profile/cover.jpg`): a silk ribbon in the logo's crimson, black and emerald on brand navy, the same in light and dark. Navy shows behind it while it loads, and screen readers skip it because it is decoration. Until then it was plain navy.
- The **profile photo** sits on top of the cover, never under it.
- Back, More or the gear float over the cover. Once the cover scrolls away, a bar fades in behind them with the person's name, covering the clock ([decision 0042](./decisions/0042-buttons-over-a-scrolling-cover.md)).
- Counts ("2 updates", "4 horses"), name and role. **No bio** (removed 2026-11-12, so a trainer's profile looks the same to everyone).
- Tabs **Updates** (every update as a square photo, three to a row; tapping one opens the post) and **Horses** (two to a row; each opens the horse's page).
- **Your own profile** (a trainer's Account tab): Edit profile, and the gear that opens Settings. See [posts-notifications-settings.md](./posts-notifications-settings.md).
- **A Team page trainer's profile** (opened by owners and the admin from Trainers, Updates or a post) shows that trainer's Team page photo, name and role with their sample updates and horses, until our server lists the trainers' accounts (issue #156).
- **Back:** every profile opened from another page (the Trainers tab, Updates, a post) has Back, so you return to where you were. Only the Account tab has no Back.
- **Someone else's profile:** Back, and a "•••" button with **Report** and **Block** (the App Store requires these wherever people post, Guideline 1.2). They need our server, so for now they say so instead of pretending to work.

## Edit profile

- Opens from a trainer's own profile, or from the profile card at the top of Settings (for owners and the admin, the top of Account). It is for **whoever is signed in**, and shows their initials until photos come (issue #199). Only the **profile photo** can be changed, with the phone's own photo picker ([decision 0022](./decisions/0022-photo-picker.md)). There is no bio and no cover to change (since 2026-11-14). The name is read only, with a note that only Al Leith Racing can change it. An owner or the admin without a photo sees their initials, never an empty circle.
- A photo must be a JPEG, PNG or HEIC and smaller than 10 MB; otherwise the member is told why. Our server will check the same rules again, because the app is never trusted.
- **Save needs our server.** For now it says the changes are not saved yet.

## Trainers (was "Community", renamed 2026-11-12)

- **The Trainers tab (owners and the admin, built 2026-11-14, [decision 0045](./decisions/0045-owner-trainers-tab.md)):** the middle item of their menu. The title "Trainers", a search box ("Search trainers", by name or place) and every trainer as a list with their photo, place and number of horses. No Back: it is a tab's first page. No chips: everyone on it is a trainer. A trainer's row opens their profile inside the Trainers tab, and Back returns to the list. Trainers do not get this tab; a link to it sends them to Updates.
- **On Updates (owners and the admin):** a **Trainers** row of photo cards with each trainer's name (cards, not circles, so they are not mistaken for stories) and "See all", which switches to the Trainers tab. Trainers do not see it.
- The code keeps the old name (`src/features/community/`). The tab's page is `trainers.tsx`; the old address `/members/community` still works and opens the Trainers tab.

## Flow (what a tap does)

```mermaid
flowchart LR
  home["Updates (owners)"] -->|"Trainers card"| profile["Someone's profile"]
  home -->|"See all (switches tab)"| community["Trainers tab (owners, admin)"]
  menu["Bottom menu: Trainers"] --> community
  community -->|"a trainer"| profile
  home -->|"who posted"| profile
  horses["Horses tab"] -->|"a card"| horse["Horse page: Overview / Record"]
  horses -->|"Filter (owners)"| sheet["Filter and sort sheet (built)"] -->|"Show N horses"| horses
  horses -->|"+ Add horse (trainers)"| add["Add a horse (built)"] -->|"Add, all correct"| server["This needs our server: nothing kept"] --> horses
  profile -->|"Horses tab, a horse"| horse
  account["Account (trainer: your profile)"] -->|"Horses tab, a horse"| horse
  account -->|"Edit profile"| edit["Edit profile (photo only)"]
  account -->|"Settings, Sign out"| public["Public Home"]
  ownerAccount["Account (owner, admin: the settings)"] -->|"profile card"| edit
  ownerAccount -->|"Sign out"| public
  horse -->|"a win"| report["Race report"]
  profile -->|"•••"| more["Report / Block (needs our server)"]
```

Home, Trainers, Horses and Account each keep their own history, so a horse or a profile opens **inside** the tab and the tab bar stays.

## Where the data comes from

| Data | From | Later |
|---|---|---|
| The stable's horses and their trainers | `src/lib/data/stable-horses.ts`, built from the owner's horse lists (`team-horses.ts`) | Our server, entered by the admin |
| A horse's record and photo | The wins list (`src/lib/data/wins-2025.ts`, `wins-2026.ts`) | Our server |
| Who is in the Trainers list | `src/lib/data/community.ts` (the trainers) | Our server |
| A person's posts | `src/features/profile/profile-data.ts`, from the sample posts | Our server |
| Checking a chosen photo | `src/lib/pick-photo.ts` | Checked again on our server |

## Parts and where they live

| Part | File | Job |
|---|---|---|
| The tab stacks (Home, Trainers, Horses, Account) | `src/app/members/(home,trainers,horses,account)/_layout.tsx` | Lets a horse or profile open inside its tab |
| Routes | `.../horses.tsx`, `horse/[key].tsx`, `account.tsx`, `member/[key].tsx`, `trainers.tsx` (the Trainers tab), `community.tsx` (old address, opens Trainers), `edit-profile.tsx` | Show the screens. Nothing else. |
| Horses tab, card, photo-or-logo | `src/features/horses/horses-screen.tsx`, `horse-card.tsx`, `horse-photo.tsx` | |
| Horse page, Overview and Record | `src/features/horses/horse-screen.tsx`, `horse-panels.tsx`, `horse-facts.ts` (with tests) | |
| Profile | `src/features/profile/profile-screen.tsx`, `profile-header.tsx`, `profile-content.tsx`, `profile-data.ts` (with tests) | |
| Edit profile | `src/features/profile/edit-profile-screen.tsx` | |
| The signed-in person's round photo (or initials) | `src/features/profile/signed-in-avatar.tsx` | Used by Edit profile and the profile card in Settings |
| Owner Horses: search, filter, sort (with tests) | `src/features/horses/horse-filter.ts`, `use-owner-horses.ts`, `horses-filter.tsx` (the bar and the Filter and sort sheet) | |
| Trainers row and page | `src/features/community/community-row.tsx`, `community-screen.tsx`, `community-people.ts` (with tests) | |
| Words | `src/messages/en.json`, `ar.json` (`horses.*`, `profile.*`, `community.*`) | |

## What was checked, and what was not

- **Checked (2026-11-07):** `npm run check` (all tests pass, 23 new). iPhone 18 Pro simulator, English, light and dark: Horses tab, a horse with a photo and one without, Overview and Record, the Community row and page with search, Antonio Cintra's profile with Back and More (Report, Block), Karl Burke's Account, Edit profile. Maestro `.maestro/horses-and-profiles.yaml` and `.maestro/members-home.yaml` pass.
- **Not checked yet:** Arabic, larger text, Android, tablets, and choosing a real photo in the picker (the simulator has only Apple's sample photos).

- **Checked (2026-12-15), a trainer's own account (issue #200):** `npm run check` (544 tests). iPhone 17 Pro Max simulator, signed in as Karl Burke, invited as a trainer in development: Account is his profile made from the account ("KB" initials, Karl Burke, Trainer, "No updates · No horses", Edit profile, the gear to Settings), in English and Arabic, light and dark; Settings shows "Karl Burke, Trainer · Edit profile"; Horses shows "No horses · Add more with Add horse"; Add a horse with Sample Star, Great Britain and Colt says "This needs our server, which is being built. Nothing was changed." and nothing is added. **Not checked yet:** Android, tablets, larger text; the screen tests wait for Cognito sign-in (issue #226).
- **Checked (2026-11-10), a trainer adding horses:** `npm run check`. iPhone 18 Pro simulator as Karl Burke: "4 horses · Add more with +", Add with no name, a name already in the stable, a new horse with Great Britain and Colt, its page (Trainer Karl Burke, Colt, Great Britain, logo without a photo), and the horse offered in Add a race. Maestro `.maestro/trainer-horses.yaml` (new) and `trainer-races.yaml` pass. **Not checked yet:** choosing a photo (the simulator has no library photos set up for tests), Arabic, dark mode, Android, tablets.

- **Checked (2026-11-12), an owner's Horses:** `npm run check`. iPhone 18 Pro simulator, English, light, as the owner Khadija: the cards no longer pile up on the first open, sort Name Z–A from the menu, the filter with Karl Burke only ("Filter, 1 on", his horses, his chip), All, search for Vercors. Maestro `.maestro/owner-horses.yaml` (new), `trainer-horses.yaml` and `horses-and-profiles.yaml` pass. **Not checked yet:** Arabic, dark mode, Android, tablets.

- **Built (2026-11-14), design C:** the Filter and sort sheet replaces the chips and the sort menu, the owner's title is "Horses", and a trainer's "+ Add horse" replaces the small +. `npm run check` passes; `owner-horses.yaml` and `trainer-horses.yaml` are updated. **Not checked yet:** the simulator run and the Maestro flows (the lead runs them next), Arabic, dark mode, Android, tablets.

- **Built (2026-11-14), the owners' Trainers tab:** `npm run check` passes; `horses-and-profiles.yaml` now checks "See all" switching to the tab (no Back), a profile and Back inside it, and the menu's Trainers item. **Not checked yet:** the simulator run and the Maestro flows (the lead runs them next), Arabic, dark mode, Android, tablets.

## Planned (needs our server)

Saving Edit profile, the admin entering horses and their details and photos, real members, Report and Block, and opening a post from the Posts grid.
