# 0119 — One line, "All checks", decides if a pull request may merge, and the server deploys only after its check

**State:** Accepted (owner's yes to the codebase clean-up, 2026-12-24)   **Date:** 2026-12-24   **Builds on:** [0018](./0018-automatic-checks-on-github.md) (automatic checks)

**In plain words:** GitHub ran our checks but did not stop anyone. A red pull request could still be merged, and a server change went to Preview at the same moment its tests started, not after they passed. Now each pull request ends with one line, **All checks**, that GitHub can require, and the server waits for its tests before it goes out.

## What we decided

- **One starting file for pull requests:** `.github/workflows/checks.yml`. It looks at which parts changed and calls only their checks: Mobile, Backend, Infra, and since the update below the Website.
- **One line at the end, "All checks".** It is green only when every part that changed is green, and it always runs, also for a change to words only. A part may be skipped only when it did not change; a check that failed, was stopped or never ran turns the line red.
- **`main` is protected in GitHub:** no direct push, no force push, no deleting, and "All checks" must be green on a branch that holds the newest `main`. The owner switches this on ([deploy-flow.md, step by step](../deploy-flow.md#switch-on-the-rules-for-main-step-by-step-owner)).
- **A part's check also starts when a file its tests read changes in another part:** the app's content snapshot starts the Backend check, and the server's code and the sign-in emails start the Infra check. A test that starts to read a new file of another part adds it to `checks.yml`.
- **The deploy checks first.** `deploy-backend.yml` first makes sure the commit is on `main`, runs the Backend check on that exact commit, and only then moves the server. The same holds for production.

## Pros (what we gain)

- A mistake cannot reach `main`, Preview or production because someone was in a hurry.
- A new project (or a new check for the website) is one block in `checks.yml`; the rule in GitHub stays the same.
- No new tool and no cost.

## Cons and risks (what it costs)

- The server reaches Preview about 3 minutes later than before, and going back to an older version waits for the same check.
- Two short extra jobs every time a pull request changes ("What changed" and "All checks"), also for words only. Free while the repository is public. In a private one GitHub counts each job as at least one minute, and with 449 pull requests in the first 24 days of December 2026 that would have been about 900 of the 2,000 free minutes a month.
- When another pull request is merged first, the branch must be updated and checked again.
- A pull request can also change the checks themselves, so a change in `.github/workflows/` is always read before it is merged, Dependabot's too.
- If GitHub itself is down, nothing can be merged until it is back.

## Other options we turned down, and why

- **Require the Mobile, Backend and Infra checks one by one:** a check that never starts never turns green, so a pull request that touches only `mobile/` would wait for the Backend check forever.
- **Run every check on every pull request:** simple, but slow, and it spends free minutes when the repository is private.
- **A ready-made action that finds the changed folders:** one more outside tool with access to our code, for three lines of our own.

## Reconsider when

A second developer joins (then also require a review), the checks take longer than about 10 minutes, or the repository becomes private (GitHub's free plan then drops the rule for `main`, and the two extra jobs cost minutes).

## Update 2026-12-24: the website has a check too

`.github/workflows/website-check.yml` runs the website's code rules and types, and Dependabot now proposes its updates. Until now nothing checked `client/` before a merge, and a merge there goes live at once. Vercel already builds the website, so the build is not repeated. The Playwright tests still run on this computer: they need about ten minutes and three browsers, and moving them to GitHub is its own step.

## Update 2026-12-24: known holes in libraries, and a 3-day wait

- **`Library check` is part of "All checks".** When a pull request changes a `package-lock.json`, our own small script (`.github/scripts/library-check.mjs`) asks npm which high and critical holes are known in it, and is red when the change brings one that `main` does not have. It is not part of the server's deploy: a hole found today in an old library must not hold up an urgent repair.
- **A new library version waits 3 days** before npm installs it (`min-release-age` in `.npmrc`). Security fixes and `npm ci` are not held back. How both work day to day: [maintenance.md](../maintenance.md#a-new-version-waits-3-days).
- **The database of the Backend check is one exact image**, renewed by hand every month.
- **Pros:** no new tool, no cost, and an update is never blocked by an older hole. **Cons:** a few extra seconds per library change, npm must be reachable, a brand-new version is not available on its first days, and only holes that are already public are found.
- **Turned down:** GitHub's ready-made dependency review action. It needs a paid plan once the repository is private, and it is one more outside tool. Plain `npm audit` was turned down too: it would block every update for as long as one old hole has no fix.
