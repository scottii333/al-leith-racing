# 0067 — TanStack Query loads and keeps the lists that come from our server

**State:** Accepted (owner's choice, 2026-12-15), set up; the first list to use it is the owners' Races (issue #156)   **Date:** 2026-12-15

**In plain words:** more and more lists will come from our server instead of being stored in the app: races, horses, updates, likes, comments, views, notifications. Every one of them needs the same care: keep a copy of the last answer and show it at once, quietly ask again when it is old, try again when the connection drops, say clearly when it cannot load, refresh when pulled down, update after a save, and forget everything at sign-out. TanStack Query is a well-known free library that does all of this. Expo recommends it for apps that load a lot from a server. We add it once and every list uses it.

## What we decided

- **The library:** `@tanstack/react-query` 5.108.7 (8 December 2026), pinned to that exact version like our other libraries that are not Expo's. It is JavaScript only, so the app needs no rebuild.
- **One shared setup** in `src/lib/api/server-data.tsx`:
  - **A list stays fresh 30 seconds.** Opening a screen within that time just shows the saved copy. After it, the copy is shown and quietly refreshed.
  - **A list nobody is looking at is kept 1 hour,** so going back to it is instant.
  - **Two more tries,** 1 and then 2 seconds apart, but only after a lost connection or a busy server. A refusal, a sign-out or a "not found" is never asked again, because the answer would be the same.
  - **Coming back to the app** refreshes the lists on screen that are older than 30 seconds.
  - **Sign-out wipes every saved list,** and so does another account signing in on the same phone, the same way the app's other stores of members' things are wiped (`clearOnSignOut` in `src/lib/session.ts`).
- **Copies are kept in memory only, never written to the phone's storage.** Closing the app forgets them. Members' data on disk would need encryption and its own security review (OWASP MASVS storage), which can come later if people ask for it.
- **Screens never call our API directly.** Each list gets a small hook in `src/lib/api/` (such as the races list) that calls our API, checks the answer's shape and gives the screen the list or a clear problem. The code checker (ESLint) refuses `@tanstack/*` outside `src/lib`, like the backend libraries.
- **Live things stay realtime.** A race result or live status uses realtime ([decision 0008](./0008-realtime.md)), not repeated asking. TanStack Query is for the normal requests that decision allows for facts that do not change while people watch.
- **Loading looks:** the first load with nothing saved shows the shimmer ([decision 0064](./0064-skeleton-loading.md)).

## Pros (what we gain)

- Every list behaves the same: saved copy, quiet refresh, retries, "Try again", pull to refresh, sign-out wipe.
- We do not write or maintain that logic ourselves.
- Well known and well documented: a new developer or AI helper already knows it.
- Asking twice for the same list at the same moment sends one request.

## Cons and risks (what it costs)

- One more library to keep updated (weekly Dependabot, [maintenance.md](../maintenance.md)). It adds two packages: `@tanstack/react-query` and `@tanstack/query-core`. `npm audit` found no new problem.
- Its words (query, stale, invalidate) are new for the team. The shared setup keeps them in one file, with plain-language names around it.
- Copies kept only in memory: after closing the app, the first screen loads again, with the shimmer if it is slow.

## Other options we turned down, and why

- **Our own small hook per list:** fine for one list, but every list would rebuild the same saving, retrying and wiping, each slightly differently.
- **SWR** (2.5.1, August 2026, another library of the same kind): smaller, but fewer tools for saving and updating after a change. Expo names TanStack Query for apps that load a lot.
- **Keeping copies on the phone's storage now:** faster first screen after a restart, but members' data at rest needs encryption and a security review first.
- **Expo Router's data loaders:** they only work for the web version, which is not a target.

## Reconsider when

People ask for lists to show without internet after a restart (then save copies on the phone, encrypted), or a list becomes live (it moves to realtime, decision 0008).
