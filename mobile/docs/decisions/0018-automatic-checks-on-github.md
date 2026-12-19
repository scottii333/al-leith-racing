# 0018 — Automatic checks on GitHub (GitHub Actions)

**State:** Accepted (approved by the project owner, 2026-11-06), updated 2026-12-19 (see the end)   **Date:** 2026-11-06

**In plain words:** every time code is pushed to `main` or a pull request is opened, GitHub runs the same fast checks we run on this computer (`npm run check`). If something is broken, GitHub shows a red X, so a mistake cannot slip in just because someone forgot to run the checks. This is called "continuous integration" (CI) and is standard practice for software teams.

## What we decided
- One workflow file: `.github/workflows/mobile-check.yml`.
- It runs on pushes to `main` and on pull requests, only when something in `mobile/` changed.
- It installs the exact package versions from `package-lock.json` (`npm ci`) and runs `npm run check`: types, code rules, formatting, logic tests and generated docs.
- It can only read the code, never change it (`permissions: contents: read`).
- A newer push cancels the older run on the same branch, to save time.
- Dependabot also proposes updates for the GitHub Actions themselves, weekly.
- **Not included yet:** Maestro screen tests and the device check. They need a Mac with a simulator, which is slow and costs about ten times more per minute on GitHub. They still run on this computer when a feature is finished ([testing.md](../testing.md)).

## Pros
- Automatic: nobody can forget the checks, which matters more as the team grows to 20 or 30 people.
- Free: public repositories have no limit, and private ones get 2,000 free minutes a month (one run takes about 1 to 2 minutes).
- The result is visible on every commit and pull request.

## Cons and risks
- One to two minutes of waiting before the green tick appears.
- It checks logic and rules, not how the screens look.
- One more file to keep current (Dependabot helps).
- A red X does not block a merge until the owner turns on **branch protection** (GitHub, Settings, Branches, require the "Mobile check" to pass).

## Other options we turned down
- **Only run checks on this computer:** what we had. It works until someone forgets.
- **EAS Workflows (Expo's own CI):** good for building the app and running Maestro in the cloud later, but not needed for the fast checks, and it uses paid build minutes.
- **Run Maestro on GitHub's Mac machines now:** slow and costly while screens still change often.

## Reconsider when
The app has its own development build (see [0011](./0011-expo-go-until-needed.md)). Then add Maestro in the cloud with EAS Workflows or a GitHub Mac runner.

## Update 2026-12-19: changes to words only skip the checks

**What changed:** the Mobile check and the Backend check no longer run when a pull request or a push changes only `.md` files (docs, rules, decisions) in their folder. Any other file in the change still runs the full check.

**Why:** on 18 December 2026 the 2,000 free minutes of GitHub Free were used up for the month, and the owner does not want to pay for GitHub (owner's choice, 2026-12-19). In December, 66 of the 181 merged pull requests that touched `mobile/` changed only `.md` files. Those runs cannot catch a code problem, so they were spending minutes for nothing.

- **Pros:** about a third fewer runs, so the free minutes last the month; docs pull requests are not held up.
- **Cons:** the format check (Prettier) on `.md` files and the generated screen map (`docs/generated/app-map.md`) are not re-checked on GitHub for a words-only change. They are checked on this computer with `npm run check` before such a change is merged. A code change still re-checks the screen map, because it runs the full check.
- **Turned down:** making the repository public (free minutes without limit, but the business's code would be open to everyone); paying for more minutes (owner's choice); a runner on the owner's Mac (the Mac must stay on, and GitHub plans a fee for it).
- **Until 1 January 2027,** when the free minutes come back, a pull request is merged after the full `npm run check` passes on this computer, with the result written on the pull request (owner's choice, 2026-12-19).
