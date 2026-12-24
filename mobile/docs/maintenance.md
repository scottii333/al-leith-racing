# Keeping tools up to date (maintenance)

**In plain words:** the tools and libraries we use get security fixes all the time. An app that is never updated slowly becomes unsafe and eventually cannot be published. So updating is a routine job with a schedule, not something we do "when we remember".

## The schedule

| How often | What | How |
|---|---|---|
| **Every week** | Review the update proposals the robot (Dependabot) opens: the app and its docs (tools Expo does not manage), the website, the server, the AWS code, the server's base image and the GitHub Actions | Merge only when the checks are green |
| **Every month** | Full health check | `npm run deps:check`, then read `npm audit`. Update the known-issues note in [security.md](./security.md). Renew the database image of the Backend check: `docker pull postgres:18-alpine`, then put the new version and `sha256` in `.github/workflows/backend-check.yml`. |
| **Every Expo release (a few times a year)** | Move to the new Expo version, which also moves React Native and its partners together | Use the Expo upgrade guide and `npx expo install --fix`. Do not fall more than one version behind: the app stores require recent versions. |
| **Before every store release** | Last check | `npm audit`, `npm run deps:check`, and read [security.md](./security.md) "Before any release" |

## Rules

- **Expo-managed packages** (`expo`, `react`, `react-native` and their partners) are only updated together, with `npx expo install --fix`. Dependabot ignores them on purpose, because versions that do not match break the app.
- **Major versions** (the first number, for example Tailwind 3 → 4 or TypeScript 6 → 7) are not proposed by Dependabot for the app or its docs. They often break other tools (Tailwind 4 breaks NativeWind 4; mermaid 12 breaks the docs' diagram plugin), so they are done by hand, together, with each Expo upgrade, after checking that every tool supports them. Decided 2026-11-06 after Dependabot proposed exactly those.
- **Never run `npm audit fix --force` blindly.** It can swap major versions (it once suggested downgrading Expo). Read each finding first.
- **Keep the lock files** (`package-lock.json`) saved in the repository, so everyone gets exactly the same versions.
- **Do not add abandoned tools.** If a tool has had no release for over a year and has no active maintainer, choose another.
- **Every new tool gets a decision page** with pros and cons in [decisions/](./decisions/README.md) (see rule "Explain the why" in [conventions.md](./conventions.md)).
- Check `npx expo-doctor` after every update.
- **GitHub security alerts stay open until a real fix arrives.** We do not dismiss them, so the list always shows what is still waiting. Each one is checked: does it reach the app on people's phones or a server, and is there a safe fix?

## A new version waits 3 days

When someone breaks into a library and publishes a poisoned version, it is usually found and taken down within days. So npm here only installs versions that are at least 3 days old: `min-release-age=3` in the `.npmrc` file of `mobile/`, `mobile/docs/`, `backend/`, `infra/` and `game/`.

- **Installing what is already locked is not affected.** `npm ci` (the checks, the app build, the server image) installs the exact versions in `package-lock.json`, whatever their age.
- **A security fix does not have to wait.** Read what changed in it, then: `npm install <name>@<version> --min-release-age=0`. Dependabot's security updates skip the wait too.
- **"No matching version found" on a version that exists** means it is too new. Wait, or use the line above for a security fix. This can happen with `npx expo install --fix` on the day of an Expo release.
- The website (`client/`) has no such file yet, because any change in that folder publishes the website. Add it with the next website change.

## When "Library check" is red

A pull request that changes a `package-lock.json` is compared with `main`. It turns red when it brings in a library with a **known high or critical hole** that `main` does not have. A hole that `main` already has shows as a yellow warning, so an update is never blocked by an older problem.

1. Open the link in the red line and choose a version without the hole.
2. When the library comes in through another one that has no new release yet, set the safe version under `overrides` in `package.json`, and test what uses it.
3. When no safe version exists: do not add the library. If it truly cannot hurt us (for example a test tool), the owner may accept it: add its GHSA number, the reason and the date to `accepted` in `.github/scripts/library-check.mjs`.
4. When the line says npm gave no list of holes, npm could not be reached: run the check again.

Run it on this computer: `node .github/scripts/library-check.mjs origin/main`.

## Open GitHub security alerts

The current list is on GitHub (repository → Security → Dependabot), visible to the maintainers. It is not copied here because this repository can be public.

**Checked 2026-12-07:** the alerts open then sat in Jest, ESLint and Expo's build fingerprint tool, which run only on our computers and in the automatic checks. The full note is in [security.md](./security.md) ("Known issues"). Newer alerts have **not** been checked yet: check each one, then merge the fix or record why not.

## What the tools are for

| Tool | Job | Needed by the app when running? |
|---|---|---|
| Expo, React Native, Expo Router | Build the app and move between screens | Yes |
| NativeWind and Tailwind | Styling | Yes (at build time) |
| TypeScript | Catches mistakes before running | No (development) |
| ESLint and Prettier | Enforce our rules, one code style | No (development) |
| Jest | Automatic logic tests | No (development) |
| Maestro | Taps through the app | No (development) |
| VitePress and Mermaid | The documentation website | No. Separate small package in `docs/`, never in the app. |
| Dependabot | Weekly update proposals, for packages and for the GitHub Actions | No (repository robot) |
| GitHub Actions | Runs `npm run check` on every push to `main` and every pull request, except changes to `.md` files only ([0018](./decisions/0018-automatic-checks-on-github.md)) | No (repository robot) |
| Docker, Maestro | Our API's practice database and screen tests on this computer | No. Installed with Homebrew, **not** by npm: update with `brew upgrade` monthly. The AWS CLI is updated the same way. The CDK is an npm tool inside `infra/` (Dependabot, weekly). |

See the full why behind each tool in [decisions/](./decisions/README.md). Exact versions are always in `package.json`.
