# 0038 — Owners' Account is Settings; nobody changes a cover; Edit profile is the photo only

**State:** Accepted (approved by the owner on the UI canvas, 2026-11-14); updated 2026-12-15: a trainer's profile is made from their account   **Date:** 2026-11-14

**Update 2026-12-23:** An account without a photo now shows the Al Leith crest, never initials (owner's rule, `src/components/ui/logo-avatar.tsx`). This replaces the mentions of initials below.

**In plain words:** owners and the system admin have no posts of their own, so a profile page with a cover photo gave them nothing to look at. Their **Account tab is now their settings**, shown straight away, with a card at the top that shows their photo (or initials) and name and opens Edit profile. **Nobody can change a cover photo any more:** every trainer's profile has the same Al Leith brand background. **Edit profile only changes the profile photo**; the name stays read only. Trainers keep their own profile page as Account, with the Settings button; since 2026-12-15 it is made from their account (name, "Trainer", initials), not from the public Team page ([0063](./0063-public-content-and-app-accounts-apart.md); the owner chose this, option B, on the UI canvas page "Trainer signs in with own account"). Designs: UI canvas https://claude.ai/artifact/T9q72H8x9QbG1yrc373ubE (Owner Account, Edit profile, Trainer Account, Trainer profile, Admin Account).

## What we decided
- **Owner and admin Account** = the Settings screen (`src/features/settings/settings-screen.tsx`) shown as the tab, titled "Account" and with no Back. At the top, the profile card: a 56-point photo or initials on navy, the name, "Al Leith Racing Member · Edit profile" (or "System admin · Edit profile") and an arrow. The same screen, with Back and "Settings", still opens from a trainer's profile. The old owner Account page (cover plus name) is removed.
- **One cover for everyone:** a trainer's profile, seen by them or by anyone else, has the same brand background. Since 2026-12-05 it is the **Al Leith silk wave**: a still picture of a silk ribbon in the logo's colours (crimson, black and emerald, with a cream edge) on brand navy, the same in light and dark mode (`src/assets/profile/cover.jpg`). The owner chose it from the options on the UI canvas (page "Profile cover options"). It was made with Google's Nano Banana Pro image tool and widened with extra navy at the top and bottom so the whole wave shows. Until then it was plain brand navy. The code that picked the latest win photo as a cover is removed.
- **Edit profile:** only "Change profile photo". "Change cover photo" is removed. An owner or the admin without a photo sees their initials, never an empty circle.
- This replaces the cover photo part of [0022](./0022-photo-picker.md).

## Pros (what we gain)
- Owners reach what they actually use (password, Face ID, language, sign out) in one tap less.
- Every profile looks the same and on brand; no unsuitable or low-quality cover photos.
- Less code and nothing for our server to store or check for covers.

## Cons and risks (what it costs)
- Members cannot personalise their profile beyond the photo.
- The cover is one fixed picture (62 KB) in the app; changing it means a new app update.
- It is an AI-made picture, 1376 by 860 pixels: sharp on phones, slightly soft on a large iPad in landscape. A designer's version can replace it later with the same file name.

## Other options we turned down, and why
- **Keep a profile page for owners with a Settings button:** an extra tap to an empty page, since owners do not post.
- **Let trainers choose their cover:** the owner wants one brand background for everyone.

## Reconsider when
Owners start posting, or a designer delivers final brand artwork (replace `src/assets/profile/cover.jpg`).
