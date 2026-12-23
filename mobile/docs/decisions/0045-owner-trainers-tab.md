# 0045 — Owners get a Trainers tab in the middle of the menu

**State:** Accepted (owner approved, 2026-11-14)   **Date:** 2026-11-14   **Updates:** [0040](./0040-icon-menus-and-trainer-plus.md)

**Update 2026-12-23:** The members' menu is now the same floating menu as the public one ([0069](./0069-members-menu-floats.md)).

**In plain words:** owners and the system admin now have five items in the bottom menu, like trainers: **Updates · Races · Trainers · Horses · Account**. Trainers sits in the middle, where a trainer has the **+**. It opens the list of every trainer, and a tap on a trainer opens their profile inside the tab. Trainers keep their menu as it was. The Trainers photo row and its "See all" stay on Updates; "See all" now switches to the Trainers tab.

## What we decided
- **Which tabs a role gets** is worked out in one place, `memberTabs` in `src/features/members/member-tabs.ts` (with tests): trainers get the + and no Trainers tab; owners and the admin get Trainers and no +. The menu (`src/app/members/_layout.tsx`) hides the tab a role does not get, the same way the + was already hidden for owners.
- **Icons:** Apple's `person.2` on iPhone, Google's `groups` on Android, icons only, grey when not chosen and navy when chosen, like the other tabs (`useTabBarColors`).
- **Its own page history.** The shared tab folder became `src/app/members/(home,trainers,horses,account)/`, so Trainers keeps its own history like Updates, Horses and Account. Its first page is `trainers.tsx`, the existing trainers list (`src/features/community/community-screen.tsx`) without Back, because it is a tab's first page. A profile opened from it has Back, which returns to the list.
- **Old links still work.** `/members/community` now opens the Trainers tab. A trainer who follows a link to the Trainers page is sent to Updates instead, since the tab is not theirs (the server still checks every request).

## Pros (what we gain)
- The trainers, the owners' main way to follow the stable, are one tap away from anywhere.
- Both roles have a five-item menu with the role's main action in the middle, so the app feels the same for everyone.
- No new package; the real Liquid Glass and Material bars stay.

## Cons and risks (what it costs)
- Two ways to reach the same list (the tab and "See all" on Updates). The owner asked for both; "See all" switches tab instead of opening a second copy.
- One more icon without a word under it. Screen readers still say "Trainers".

## Other options we turned down, and why
- **Remove the row on Updates:** the owner wants to keep it.
- **Open the list inside Updates as before:** the list would exist in two places with two different Back behaviours.
- **Different versions of one page for each role (shared routes by role):** Expo Router advises against it, since a link cannot know the role; one page and a check is clearer.

## Reconsider when
The owner wants a different middle item for owners, or a third role needs its own menu.
