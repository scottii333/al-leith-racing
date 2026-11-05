# 0007 — Keep tools updated: locked versions, audits, Dependabot

**State:** Accepted   **Date:** 2026-11-05

**In plain words:** the libraries we use get security fixes all the time, so updating them is a scheduled routine. Exact versions are locked so everyone builds the same app, and a robot proposes updates every week.

## What we decided
- Save the lock files so every machine uses exactly the same versions.
- Run `npm run deps:check` (Expo version check plus a security audit that fails on high findings) monthly and before releases.
- **Dependabot** opens weekly update proposals for tools Expo does not manage (`.github/dependabot.yml`).
- Expo-managed packages (`expo`, `react`, `react-native` and partners) move only together, with `npx expo install --fix`.
- Full schedule: [maintenance](../maintenance.md).

## Pros
- Known security problems get fixed quickly.
- Updates arrive in small steps, not one scary jump.
- A repeatable, documented routine instead of "when someone remembers".
- It follows common supply-chain safety practice (see [standards](../standards.md)).

## Cons and risks
- Update proposals create review work every week.
- An update can break something, so each one must pass `npm run check` first.
- Dependabot only works if the repository is on GitHub with it switched on.
- The audit shows some unavoidable findings in Expo's own build tools (noted in [security](../security.md)).

## Other options we turned down
- **Updating only when something breaks:** leaves known holes open.
- **Renovate:** more flexible, but one more service to set up. Reconsider if we need its grouping.
- **Auto-merging updates:** fast, but a broken update could ship unnoticed.

## Reconsider when
The repository is not on GitHub, or the weekly volume becomes too noisy (switch to monthly or to Renovate).
