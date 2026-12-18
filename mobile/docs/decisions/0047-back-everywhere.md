# 0047 — Back everywhere returns to the page it belongs under

**State:** Accepted (owner's request, 2026-11-14)   **Date:** 2026-11-14   **Builds on:** [0044](./0044-language-switch-keeps-session.md), [0045](./0045-owner-trainers-tab.md)

**In plain words:** after the Language fix (pull request #66), the owner asked for the same Back problem to be checked across the whole app. Every Back, Close and Cancel was checked for each way a page can be opened: a tap, a link or notification, a reload, and the phone's own Back gesture. Four kinds of fall-through were found and fixed. The full table is in [navigation.md, "Where Back goes"](../navigation.md#where-back-goes).

## What was wrong
1. **Back buttons trusted `router.canGoBack()`.** It also says yes when only another tab is behind, so a page alone in its tab went back to Updates. The race report, the horse page, profiles, the Community and `PageHeader` all used it.
2. **Links opened every members' page in the Updates tab.** The members' tabs share their pages (`(home,trainers,horses,account)`), and a plain link like `/members/horse/<key>` picks the first one, Updates. So a horse from a link sat in Updates with the Updates list under it, and even `/members/horses` opened inside Updates.
3. **Public pages opened from a link had only Welcome under them.** Back on a race report, the visitor Notifications or a trainer's sheet went to the Welcome screen.
4. **Android Back on Updates left the members' area.** After signing in, the public Home sat under the members' area, so Back showed it while the person was still signed in. After a cold start Welcome sat under it, so Back flashed Welcome, which sent the person straight back.

## What we decided
- **`useBack(parent)`** (`src/hooks/use-back.ts`, tested): goes back only when a real page of the same stack is under this one (Welcome does not count); otherwise it puts the natural parent in its place. Used by `PageHeader`, the race report, the horse page, profiles, the Community and the trainer's sheet.
- **`+native-intent.tsx`** (Expo Router's own place for incoming links): every link passes through `linkInTab` (`src/features/launch/link-tab.ts`, tested), which names the tab: a horse and Horses in Horses; the trainers list (and its old address `/members/community`) in Trainers; Account, Settings, Language, Contact us, Change password and Edit profile in Account; the rest in Updates. The tab's anchor then puts its first page under the linked page, so the phone's Back gesture also stays in the tab.
- **Trainers tab and roles.** A link cannot know who is signed in, so the trainers list always opens in Trainers. For a trainer, who has no Trainers tab, that page already sends them to Updates; the redirect now names the Updates tab, so they never get a copy of Updates inside the hidden tab.
- **Updates closes the app on Android Back.** `src/app/members/_layout.tsx` blocks leaving the members' area while Updates is showing with nothing on top (`usePreventRemove` with `isMembersStart`, tested) and closes the app instead, as Android does on any tab root. Signing out and every other move still work, because they start from other pages. iPhone has no Back button there, and the swipe was already off.
- **Settings pages return to Settings.** Contact us and Change password now use `backTo` with the person's Settings page, like Language.
- **Fallbacks name their tab** (`/members/(horses)/horses`, `/members/(account)/account`), because a plain `/members/horses` opens inside Updates.
- **Add race:** Android Back on the horse list returns to the form instead of closing it.

## Pros (what we gain)
- One rule for every Back, tested, and one place that decides the tab for every link, ready for push notifications and website links.
- No new package. `+native-intent` and anchors are Expo Router's documented tools.

## Cons and risks (what it costs)
- For a public page opened by a link, the phone's own gesture still shows Welcome (the page under it). Changing the root anchor to Home would fix that, but it would also put Home under the members' area and under Welcome, which is worse.
- The list of which page belongs to which tab is kept by hand in `link-tab.ts`. A new members' page that belongs to Trainers, Horses or Account must be added there (the test lists them).

## Other options we turned down, and why
- **Keep `router.canGoBack()` and add more fallbacks:** the fallback is never used, because another tab is always "behind".
- **Change every link in the app to name its tab:** links from notifications and the website come from outside the app, so they need one place that fixes them all.
- **Block the phone's gesture on pages opened by a link (`usePreventRemove`):** it disables the iPhone swipe and makes Back and the gesture behave differently in a less expected way.

## Reconsider when
Push notifications are built (check their links pass through `+native-intent`), or a members' page is added.

## Update 2026-12-18: a page with two ways in
The admin's report page and an account's page were added after this check, with a fixed Back (`backTo`) to their list. Opened from a notification or from a report's Open profile, Back jumped to the list instead of the page the person came from. They now use `fallback`, and the horse page's fallback and the report decision's fallback name their tab (`/members/(horses)/horses`, `/members/(account)/admin-reports`), as this decision asks. The Maestro flow `reports.yaml` checks both ways. Rule: `backTo` is only for a page with one way in. The "not found" pages showed no Back button at all; since 2026-12-18 (issue #262) one shared piece, `ScreenPlaceholder`, gives each the same Back (or Close on a sheet) as the real page, and its `back` is required.
