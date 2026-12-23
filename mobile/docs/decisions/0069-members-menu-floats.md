# 0069 — The members' menu is the same floating menu as the public pages

**State:** Accepted (owner's choice, 2026-12-15, [issue #230](https://github.com/scottii333/al-leith-racing/issues/230)). Step 2 built 2026-12-16: the menu floats on both phones. Step 3 built the same day: it shrinks while the main pages scroll. Updates [0061](./0061-public-menu-shrinks-on-scroll.md) ("the members' menus look and behave as before") and [0053](./0053-android-floating-capsule.md).   **Date:** 2026-12-16

**Update 2026-12-23:** The app is for phones only since [0082](./0082-phones-only.md), so the iPad points below no longer apply.

**In plain words:** before signing in, the bottom menu floats over the page and gets smaller while scrolling. After signing in it was a different menu: the phone's own fixed bar on iPhone (at the top on iPad), and a capsule below the page on Android. Now the trainer, the owner and the system admin get the same floating menu as the public pages, on iPhone, Android and iPad. Each role keeps its own tabs.

## What we decided

- **One menu, one file:** `src/features/members/members-navigator.tsx` uses `FloatingTabBar`, like `src/app/(tabs)/_layout.tsx`. The Android-only file and the iPhone menu's colour settings (`use-tab-bar-colors.ts`) were removed.
- **iPhone with iOS 26 or newer:** Apple's own bar in our small module ([0062](./0062-apple-tab-bar-on-its-own.md)). The trainers' + keeps its own colours and its 44-point size there (built in pull request #231).
- **Android and older iPhones:** the app's capsule, now with the gliding highlight and hold-and-slide of the public menu. The + is not tinted on older iPhones, so its plus sign stays visible.
- **Tabs per role are unchanged:** trainer Updates · Races · + · Horses · Account; owner and admin Updates · Races · Trainers · Horses · Account. The + still opens New update and never stays chosen.
- **iPad:** the members' menu moves from the top to the bottom, where the public one is, so the menu no longer jumps after signing in.
- **Typing:** the menu steps aside while the keyboard is open, as the public one does.
- **Shrinking (step 3, built 2026-12-16):** only the five main pages (Updates, Races, Horses, Trainers, Account) shrink it, with `useTabPageScroll` (`tab-bar-shrink.tsx`), the same rule as the public pages. Tapping the chosen tab again scrolls its page back to the top. A page opened from them (a post, a profile, Settings) brings the menu back to full size and keeps it so.

## Pros

- One look and one behaviour before and after signing in.
- One menu file instead of two, so a new tab is added once.
- The pages already leave room at the bottom for a floating menu.

## Cons and risks

- The menu is no longer run by the phone itself, so the app looks after it with each new iOS.
- When small (84%), the + is about 37 points.
- On iPad the menu changes place for people used to it at the top.

## Other options we turned down, and why

- **Keep the phone's own bar for members:** no work, but the menu changes after signing in, and Apple's bar shrinks to one icon only.
- **Float on Android only:** the iPhone would still differ from the public pages.

## Reconsider when

Apple's own bar can shrink while keeping every icon, or a role needs more than five tabs.
