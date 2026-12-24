# 0059 — Public menu: Home, Team, Wins, Sign in; Search on Home

**State:** Accepted, built (owner's choice, 2026-12-15). Updates the public tabs of [0014](./0014-bottom-navigation.md). **Game is a fifth item since 2026-12-24** ([0118](./0118-horse-game-in-the-app.md)).   **Date:** 2026-12-15

**In plain words:** the bottom menu for visitors is now four icons in one bar: Home, Team, Wins and Sign in (a person icon). Search is no longer in the menu, where on newer iPhones it was a separate round button; it is a round button beside the bell at the top of Home. The owner chose this from a preview on 2026-12-15, with an Instagram-like menu as the model.

## What we decided
- **Sign in is a menu item that opens a screen**, like the trainers' + ([0040](./0040-icon-menus-and-trainer-plus.md)): a "disabled" tab (`src/app/(tabs)/sign-in-tab.tsx`, never shown) whose tap opens the full-screen Sign in, so the tab people were on stays chosen. Since [0061](./0061-public-menu-shrinks-on-scroll.md) the menu is the app's own, which catches the tap the same way (`preventDefault`).
- **Search is a page over Home** (`src/app/search.tsx`), opened from the button beside the bell, with the keyboard ready. Back returns to Home.
- **The Sign in buttons at the top of Home, Team and Wins are removed**, because Sign in is now always in the menu.

## Pros
- The four menu items sit together in one bar, like Instagram, on both phones.
- Sign in can be reached from every public page, not only from the top of each page.
- Search stays one tap away from Home, next to the other top button.

## Cons
- Search is no longer one tap from Team or Wins: people go to Home first.
- On iPhone, the phone no longer draws Search as its own glass button.

## Options not chosen
- **Keep Search in the menu and add Sign in as a fifth item:** five icons is more crowded, and the owner asked for Search at the top.

## Reconsider when
- Visitors need Search often from Team or Wins, or a signed-out visitor gets a profile of their own (Sign in would then become their picture).
