# Keeping tools up to date (maintenance)

**In plain words:** the tools and libraries we use get security fixes all the time. An app that is never updated slowly becomes unsafe and eventually cannot be published. So updating is a routine job with a schedule, not something we do "when we remember".

## The schedule

| How often | What | How |
|---|---|---|
| **Every week** | Review the update proposals the robot (Dependabot) opens for tools Expo does not manage | Merge only after `npm run check` passes |
| **Every month** | Full health check | `npm run deps:check`, then read `npm audit`. Update the known-issues note in [security.md](./security.md). |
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
| GitHub Actions | Runs `npm run check` on every push to `main` and every pull request ([0018](./decisions/0018-automatic-checks-on-github.md)) | No (repository robot) |
| Docker, Supabase CLI (until the switch to AWS), Maestro | Practice database and screen tests on this computer | No. Installed with Homebrew, **not** by npm: update with `brew upgrade` monthly. The AWS CLI and CDK join this list when `infra/` is created. |

See the full why behind each tool in [decisions/](./decisions/README.md). Exact versions are always in `package.json`.
