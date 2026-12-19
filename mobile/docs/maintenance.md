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
- **GitHub security alerts stay open until a real fix arrives.** We do not dismiss them, so the list always shows what is still waiting. Each one is checked: does it reach the app on people's phones or a server, and is there a safe fix?

## Open GitHub security alerts (checked 2026-12-07)

**In plain words:** GitHub lists 6 moderate alerts. None of them reaches the app on people's phones or any server. They sit in tools that run only on our computers and in the automatic checks, and they need someone to feed the tool a crafted file pattern; ours come only from our own settings. The full note on these findings is in [security.md](./security.md) ("Known issues").

| Alert | Package | Pulled in by | Where it runs | The flaw |
|---|---|---|---|---|
| 17, 28 | `minimatch` | Expo's build fingerprint tool (`@expo/fingerprint`), Jest, ESLint | Our computers and the automatic checks | A crafted pattern can slow it down, or match the wrong file names |
| 20, 27, 29 | `glob` | Jest and its test-coverage helper | Our computers and the automatic checks | An "ignore" pattern can be skipped, or a cancelled search can keep going |
| 24 | `glob` | The website's development tools (`client/`) | Our computers and the automatic checks | Same as above |

**Why they are not fixed yet:**

- The fixes exist only in new major versions (`minimatch` 11, `glob` 14). The older versions that Jest and Expo use have no fixed release.
- Forcing the new versions with npm "overrides" could break the tests and the build, because the old callers expect the old behaviour.
- The automatic fix (`npm audit fix --force`) would downgrade Expo from 58 to 52, which would break the app.

**What happens next:** when Expo or Jest move to the fixed versions, Dependabot opens a pull request and the alerts close when it is merged. Until then, recheck at the monthly `npm run deps:check` and at each Expo upgrade.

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
| Docker, Maestro | Our API's practice database and screen tests on this computer | No. Installed with Homebrew, **not** by npm: update with `brew upgrade` monthly. The AWS CLI joins this list when it is installed. The CDK is an npm tool inside `infra/` (Dependabot, weekly). |

See the full why behind each tool in [decisions/](./decisions/README.md). Exact versions are always in `package.json`.
