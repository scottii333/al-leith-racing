# 0119 — One line, "All checks", decides if a pull request may merge, and the server deploys only after its check

**State:** Accepted (owner's yes to the codebase clean-up, 2026-12-24)   **Date:** 2026-12-24   **Builds on:** [0018](./0018-automatic-checks-on-github.md) (automatic checks)

**In plain words:** GitHub ran our checks but did not stop anyone. A red pull request could still be merged, and a server change went to Preview at the same moment its tests started, not after they passed. Now each pull request ends with one line, **All checks**, that GitHub can require, and the server waits for its tests before it goes out.

## What we decided

- **One starting file for pull requests:** `.github/workflows/checks.yml`. It looks at which parts changed and calls only their checks: Mobile, Backend, Infra.
- **One line at the end, "All checks".** It is green only when every part that changed is green, and it always runs, also for a change to words only.
- **`main` is protected in GitHub:** no direct push, no force push, no deleting, and "All checks" must be green. The owner switches this on ([deploy-flow.md](../deploy-flow.md), "Rules for the `main` branch").
- **The deploy checks first.** `deploy-backend.yml` runs the Backend check on the exact commit that goes out, and only then moves the server. The same holds for production.

## Pros (what we gain)

- A mistake cannot reach `main`, Preview or production because someone was in a hurry.
- A new project (or a new check for the website) is one block in `checks.yml`; the rule in GitHub stays the same.
- No new tool and no cost.

## Cons and risks (what it costs)

- The server reaches Preview about 3 minutes later than before.
- Two short extra jobs on every pull request ("What changed" and "All checks").
- If GitHub itself is down, nothing can be merged until it is back.

## Other options we turned down, and why

- **Require the Mobile, Backend and Infra checks one by one:** a check that never starts never turns green, so a pull request that touches only `mobile/` would wait for the Backend check forever.
- **Run every check on every pull request:** simple, but slow, and it spends free minutes when the repository is private.
- **A ready-made action that finds the changed folders:** one more outside tool with access to our code, for three lines of our own.

## Reconsider when

A second developer joins (then also require a review), or the checks take longer than about 10 minutes.
