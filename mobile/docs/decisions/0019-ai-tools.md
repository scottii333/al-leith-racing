# 0019 — AI tools (skills and MCP servers) for the project

**State:** Accepted (approved by the project owner, 2026-11-06). **The Supabase skills and docs MCP are removed when Supabase leaves the code** ([0035](./0035-aws-only.md), step 6); `postgres-best-practices` stays useful for RDS PostgreSQL. AWS tools are asked for separately.   **Date:** 2026-11-06

**In plain words:** "skills" are instruction packs written by the makers of our tools (Expo, Supabase) that tell an AI assistant the current, correct way to use them. "MCP servers" let the assistant use a tool directly, such as searching official docs or tapping through the app in the simulator. We add only official ones that this project uses, and share them with the team through the repository.

## What we decided

| Tool | What it gives | Where it is set |
|---|---|---|
| Expo plugin (official) | About 30 skills: routing, native UI, animation, data, EAS build, update and workflows, plus the Expo docs | `.claude/settings.json` |
| Supabase skills (official): `supabase`, `postgres-best-practices` | Correct use of the database, sign-in, RLS, storage, realtime; schema and query performance | `.claude/settings.json` |
| Supabase docs MCP (comes with the skills) | Searches Supabase's docs. Set to `features=docs`: **no access to any database** | Comes with the plugin |
| Maestro MCP (official) | Lets the assistant tap through the app in the simulator while writing screen tests | `.mcp.json` |
| NestJS skills (official, added 2026-12-08) | Six skills from the NestJS team: starting a project, features, sign-in and permissions, databases (Drizzle), tests, production setup | `.claude/settings.json` |
| Android skills (official, Google, added 2026-12-08) | Google's Android skills. The ones we use: `play-policy-insights` (checks the app against Google Play policies and the Data safety form before a release) and the Android permission and intent security checks. The others are for apps written in Kotlin, not ours | `.claude/settings.json` |

## Pros
- The assistant follows each maker's current rules instead of old memory, so fewer mistakes.
- Shared through the repository: every team member gets the same tools when they open the project.
- Screen tests are written against the real app, so they are right the first time more often.

## Cons and risks
- Each team member approves the MCP servers once, and the Supabase docs MCP asks for a Supabase sign-in.
- Skills update from their makers' repositories. A bad update could give poor advice. Reviews and our own rules still apply.
- Maestro MCP needs Java 17 or newer on the computer.

## Other options we turned down
- **The full Supabase MCP with database access:** it can read and change a deployed database, which breaks our rule that deployed data is never changed by hand.
- **Community NestJS, Maestro or Supabase skills:** not official, quality and upkeep unknown, and official ones exist for Maestro and Supabase.
- **Next.js and Lighthouse skills:** the website is reference-only for now.

## Update 2026-12-08: NestJS, Google and Apple
- **NestJS** now publishes official skills ([nestjs/agent-skills](https://github.com/nestjs/agent-skills), MIT), so they are added for `backend/`.
- **Google** publishes official Android skills ([android/skills](https://github.com/android/skills), Apache-2.0). `play-policy-insights` checks our Android build against Play policies before a release. Its scripts only read the app's manifest and the public Play Store page.
- **Apple** has no official skill that checks an app against the App Store Review Guidelines. The skills that come with Xcode 27 are for apps written in Swift and SwiftUI, not for our Expo app, so they are not added. The official App Store Review Guidelines stay in the release checklist ([standards.md](../standards.md), [releasing.md](../releasing.md)).
- **Community store-review skills** (unofficial copies of the Apple or Google rules) are turned down for the same reason as before: unknown quality and upkeep, and they can fall behind the real rules.
- No tool can promise that a store approves an app. The official rules, the release checklist and these checks lower the risk.

## Update 2026-12-12: AWS Agent Toolkit (official, AWS)
- **What:** AWS's own Agent Toolkit: the AWS CLI (installed with Homebrew), about 28 AWS skills (Cognito, CDK, databases, billing and more) in `~/.claude/skills`, and the AWS MCP server, which searches AWS's docs and skills and can run AWS commands.
- **Where:** the MCP server is added for this folder only, on this Mac (`claude mcp add aws-mcp -s local`, profile `al-leith-racing-dev`), so it never reaches Midline Hub's account. It is not in `.mcp.json`, because each person signs in with their own AWS login.
- **Sign-in:** `aws login --profile al-leith-racing-dev` opens the browser. Access lasts 12 hours and renews for up to 90 days, with no stored access keys. Only the development project, never a live account.
- **Guards** in `.claude/settings.json`: reading docs, skills and Regions needs no question. The tools that can change something on AWS (`run_script`, `get_presigned_url`) always ask first. Reading secret values (Secrets Manager, SSM) is refused. The owner's own settings also require a yes in the chat for any AWS create, change, start, stop or delete.
- **Not taken:** the toolkit's suggested rules for CLAUDE.md. They are written for beginners' projects and conflict with decisions 0035 and 0054. The parts that apply (one Region per project, check the budget) are already in our docs.
- **Pros:** current AWS guidance instead of old memory, and checks such as "is this service in this Region" answered from AWS itself.
- **Cons:** the development login can do anything in that account, so the guards above matter. The skills update from AWS without our review.

## Update 2026-12-15: a quality analyst agent (ours)
- **What:** a Claude Code helper agent in `.claude/agents/quality-analyst.md`, added at the owner's request. After a change is written and before it is merged, it runs the checks, traces each path (success, wrong input, no internet, signed out, wrong role), looks for missing tests, Maestro flows that the change breaks, and broken repository rules, then reports in plain words. It never edits, commits, merges or touches AWS, and never reads a password or secret.
- **Where:** in the repository, so everyone working here gets it. It sits next to `/security-review`, which still runs before any sign-in, data or key change is merged.
- **First use:** the Cognito sign-in change (pull request #181). It found three real problems before merge: a sign-out that an answer from our API could undo, an invited person who could get stuck on Set your password, and eight Maestro flows broken by the new Forgot password.
- **Pros:** a second look that is not the author's, every time, with the same checklist.
- **Cons:** it costs extra time and AI use per change, and it can miss what a person on a real phone would see, so the device checks stay.

## Reconsider when
Apple publishes an official review or React Native skill, the website becomes active again, or the app ships to a store.
