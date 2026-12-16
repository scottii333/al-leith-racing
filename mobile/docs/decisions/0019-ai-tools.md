# 0019 — AI tools (skills and MCP servers) for the project

**State:** Accepted (approved by the project owner, 2026-11-06). **The `supabase` skill and the Supabase docs MCP were removed on 2026-12-16, when Supabase left the code** ([0035](./0035-aws-only.md), step 6, issue #128); `postgres-best-practices` stays useful for RDS PostgreSQL. AWS tools are asked for separately.   **Date:** 2026-11-06

**In plain words:** "skills" are instruction packs written by the makers of our tools (Expo, Supabase) that tell an AI assistant the current, correct way to use them. "MCP servers" let the assistant use a tool directly, such as searching official docs or tapping through the app in the simulator. We add only official ones that this project uses, and share them with the team through the repository.

## What we decided

| Tool | What it gives | Where it is set |
|---|---|---|
| Expo plugin (official) | About 30 skills: routing, native UI, animation, data, EAS build, update and workflows, plus the Expo docs | `.claude/settings.json` |
| Supabase skills (official): `supabase`, `postgres-best-practices` | Correct use of the database, sign-in, RLS, storage, realtime; schema and query performance | `.claude/settings.json` |
| Supabase docs MCP (comes with the skills) | Searches Supabase's docs. Set to `features=docs`: **no access to any database** | Comes with the plugin |
| Maestro MCP (official) | Lets the assistant tap through the app in the simulator while writing screen tests | `.mcp.json` |
| agent-device (Callstack, added 2026-12-15) | Lets the assistant open, read, tap, log and measure the running app to check a change live. Pinned to 0.22.4 | `.mcp.json` |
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

## Update 2026-12-15: agent-device, to check the app live (Callstack)
- **What:** `agent-device` by Callstack (MIT licence), approved by the owner on 2026-12-15. It lets the coding assistant open the app on the simulator or emulator, read what is on screen (the names of buttons and texts, the same list a screen reader uses), tap, take screenshots, read logs and measure speed. Expo's own docs list it as a recommended agent tool (docs.expo.dev/agents/agent-device).
- **Where:** in `.mcp.json`, so everyone who opens the project gets it, pinned to version 0.22.4 (`npx -y agent-device@0.22.4 mcp`). The same version is installed on this Mac (`npm install -g agent-device@0.22.4`) for use from the terminal. Its optional skill is not added: the server gives its own short instructions when it connects, and the skill would need another install tool.
- **Why this one:** used most and kept up most. In the week 2026-12-08 to 2026-12-14 it was downloaded 1,913,379 times, it has 5,749 stars on GitHub and 1,810 changes in the last 90 days. It works on iPhone and Android, which we both ship.
- **How it sits next to Maestro:** Maestro stays for our written screen tests in `.maestro/`, which run the same way every time. `agent-device` is for checking a change live while it is being built: look at the screen, tap through once, catch a problem early. It does not replace a Maestro flow.
- **Usage data:** none. Its code and its security page (agent-device.dev/docs/security-trust) show no usage reporting. The only thing it sends out is a check on npm for a newer version, which we turn off with `AGENT_DEVICE_NO_UPDATE_NOTIFIER=1` because the version is pinned.
- **Safety:** it runs on this Mac only, through a helper that listens on the Mac itself and not the network. Screenshots and logs can show private data, so they stay out of the repository. The assistant still never types a real password and never taps anything that saves data without the owner's go.
- **Cons and risks:** it is young and changes fast (version 0.x, a new release every few days), so a new version could change how it works. That is why it is pinned: we move up on purpose, after reading its release notes. It also asks for one approval per person, like Maestro.
- **Turned down:** **Argent** (Software Mansion) and **Expo's `@expo/agent-cli`** (119,921 downloads the same week) do similar work, but one tool is enough and `agent-device` is the most used and the most active. **Vercel's agent skills** are made for websites, not phone apps.

## Reconsider when
Apple publishes an official review or React Native skill, the website becomes active again, or the app ships to a store.
