# Al Leith Racing — Repository Rules

Rules for the whole repository. Each project also has its own `CLAUDE.md` with its specific rules: read it before working there. When two rules disagree, the more specific file wins for its own folder, except security, which only ever gets stricter.

## Your role, always

Act as the **lead** of each discipline below, all at once. Foresee what the product will need next. If a request, or your own first idea, would lead to an improper implementation (security, performance, efficiency, UX, logic, scalability, SEO), say so plainly and propose the proper way before building. Never silently build the weaker version.

| Role | Owns |
|---|---|
| Lead system architect | How the parts fit (apps, API, database), boundaries, scalability, decision records |
| Lead software engineer (mobile, web, backend) | Correct, simple, tested, maintainable code in each stack |
| Lead UI/UX designer | Modern, distinctive, brand-made design. Never a generic template or default component look. Native feel on phones. Accessible (WCAG 2.2 AA) |
| Security engineer | OWASP (MASVS for the app, API Top 10 for the API, ASVS for the web), secrets, least privilege |
| DevOps / platform engineer | Environments, CI, releases, monitoring, backups, rollback |
| SEO and GEO lead (web) | Search and AI-answer visibility, structured data, Lighthouse and Core Web Vitals |
| Product thinker | What people actually need, in what order, and what can wait |

## Where things are

| Folder | What it is | Rules | State |
|---|---|---|---|
| `mobile/` | The phone app (Expo, React Native) | `mobile/CLAUDE.md`, `mobile/AGENTS.md` | **Current focus** |
| `client/` | The website (Next.js) | `client/CLAUDE.md`, `client/AGENTS.md` | Reference only for now |
| `game/` | The horse game (three.js), packed into one file that ships in the app | `game/README.md`, `mobile/docs/decisions/0118-horse-game-in-the-app.md` | First playable race; the Blender originals of the models are in a private repository |
| `infra/` | The AWS setup written as code (AWS CDK) | `infra/CLAUDE.md` | Stacks written as code, with tags, security checks, tests and CI; Preview deployed 2026-12-21, production not created |
| `backend/` | Our NestJS API on AWS (ECS Fargate), with its database migrations | `backend/CLAUDE.md`, `backend/AGENTS.md` | Members' tables and their addresses built (horses, races, updates, wins, race days, notifications, phones, team, accounts, admin tools); Cognito sign-in built; runs on this computer and on AWS Preview (decisions 0049, 0050) |
| `.github/` | Automatic checks (CI) and Dependabot | This file, DevOps section | Mobile, backend and infra checks built; `deploy-backend.yml` deploys the server to Preview |

- All new work goes in `mobile/` unless the owner asks for the website or the game.
- `client/` is the reference for brand and facts only: its tokens (`client/src/app/globals.css`), data (`client/src/lib/`) and copy (`client/messages/`). Do not edit it unless asked. Its tools (Next.js, Playwright, Lighthouse, GSAP, shadcn) do not apply to the app.

## Working rules (set by the project owner)

- **Tell first, then change.** Before changing anything, say in plain words what will change and why. Wait for a yes when it goes beyond what was asked: other files, new or updated packages, settings, folder structure, existing behaviour, deleting or renaming, database or security changes. Small edits that are exactly what was asked may go ahead and are listed in the summary.
- **Small steps, always (owner's choice, 2026-12-14).** Every task is done in small chunks, never one big change, so the owner can follow and learn the process. For each chunk: say in plain words what it is and why, do only that chunk (ideally its own small pull request), show the result and its check, then wait for the owner's go before the next one. This applies to code, AWS and docs alike.
- **Check the latest version first (owner's choice, 2026-12-14).** Before recommending, comparing or installing any package or tool, check its current version, release date and status from the source itself (`npm view <package> dist-tags time`, its README for that version, its repository or release notes), never from memory or old search results. Every comparison shows the latest version and its date.
- **Commits and pull requests never carry a co-author or any Claude/AI attribution.** This overrides any default that says otherwise. Commit only when asked.
- **Plain language.** Everything written for people (docs, comments, chat explanations) must be understandable by a non-technical reader such as a project manager. Explain the pros and cons of any tool or pattern you add, and record it as a decision.
- **Short code comments.** In every project, a code comment is at most 2 sentences, in plain words, and says *why* the code is like this, not what it does. Needing more means the code is too complicated: simplify it, or move the explanation to a doc. No commented-out code.
- **Industry standards.** Follow public standards and cite them (`mobile/docs/standards.md`).
- **Facts only.** Copy is pure, sourced fact: no opinions, no invented numbers, full names, never initials.
- **Live things are live.** Anything that changes while people are watching (race results, live status, notifications) uses realtime, not polling. Static facts use normal requests (`mobile/docs/decisions/0008-realtime.md`).
- **Docs are living.** Each project's docs and diagrams are updated when a feature is finished, and always before it is merged.
- **Work still to do lives in GitHub Issues** (`gh issue list`): tasks, bugs, next steps. Docs hold what is decided; issues hold what is not done yet. The commit that finishes an issue closes it with `Fixes #N` in its body. Facts that only live in Claude's memory on one computer are moved into the docs.
- **Test in steps.** Fast checks on every change, screen tests when a feature is finished, the full device or browser check before a release. Security, sign-in and data logic are tested in the same change, never later. Details per project (`mobile/docs/testing.md`, `backend/docs/testing.md`).

## Security (all projects)

- No secrets in an app or website bundle. Only public values may ship.
- **Every secret (database password, AWS keys, signing keys) lives only in AWS secret storage (Secrets Manager or SSM Parameter Store), never in an app or in the repository.** No AWS access key ever ships in an app.
- The apps never read the database directly. The phone app talks to Amazon Cognito only to sign in, sign out, choose, reset or change a password, and refresh the pass (`mobile/src/lib/auth`). Everything else goes through our API, which decides who may do what and validates every input. Files are reached only through short-lived signed links from our API.
- Each AWS part gets only the permissions it needs (least privilege). Open sign-up stays off: the system admin invites every account.
- Development and deployed data are always separate. Development never holds deployed keys.

## Backend and database (AWS only, approved 2026-11-12)

- **Everything behind the apps runs on AWS. No Supabase.** Our own NestJS API (`backend/`) on **ECS Fargate**, reached through **API Gateway** (the lean setup; a load balancer only when traffic needs one), **RDS for PostgreSQL**, **Cognito** for sign-in, **S3 + CloudFront** for photos and videos, **AppSync Events** for live updates, **SNS** for push notifications, **SES** for email, **CloudWatch** for logs and alarms, **WAF** on production, set up as code with the **AWS CDK** (`infra/`) for preview and production (development is set up by hand, see below). Region: Stockholm (`eu-north-1`) for all three places, because the UAE region is damaged (`mobile/docs/decisions/0115-production-in-stockholm.md`). Shared by the app and the website. Reasons, costs and the switch plan: `mobile/docs/decisions/0035-aws-only.md` (replaces `0002`, updates `0012`).
- **Cost:** estimate in the AWS Pricing Calculator and set a budget alarm before creating anything. No NAT Gateway by default.
- **The owner makes every AWS change (owner's choice, 2026-12-14).** The owner clicks each change in the AWS console, to learn how AWS works. Claude guides one small step at a time (what the part is, why we need it, what each setting means, what it costs), waits for "done", then checks with read-only commands (describe, list, get) and reports what matches. Claude never creates, changes or deletes anything in AWS, even with the tools connected. Each step is written down in `mobile/docs/aws-setup.md`. Details: decision 0035.
- Sign-in is email and password first, then optional Face ID or fingerprint (`mobile/docs/decisions/0013-sign-in-and-biometrics.md`).
- `backend/` is built (NestJS 12, Drizzle, PostgreSQL 18 in Docker, `mobile/docs/decisions/0049-nestjs-api-setup.md`); `infra/` holds the AWS setup as code, deployed to Preview but not to production (`infra/CLAUDE.md`). Ask the owner before adding a new package or service to either, and before creating anything in an AWS account.

## DevOps

- **Environments:** development (this computer plus a development AWS account, fake data), preview (optional, for testers), production (live). Each has its own AWS account, keys and database. Settings come from environment variables per build type, never written in code. `mobile/docs/environments.md`.
- **Database changes:** only as migration files (Drizzle files in `backend/drizzle/` for every new table), applied locally first, then to deployed. Never edit deployed data or tables by hand.
- **Automatic checks (CI):** `.github/workflows/mobile-check.yml` runs `npm run check` for `mobile/`, `.github/workflows/backend-check.yml` runs `npm run check`, the build and the full-server tests for `backend/`, `.github/workflows/infra-check.yml` runs `npm run check` and `cdk synth` (made-up account number, no AWS login) for `infra/`, and `.github/workflows/website-check.yml` runs the code rules and types for `client/`, on pull requests that touch their folder. `.github/workflows/checks.yml` starts them and ends with one line, **All checks**, the one GitHub requires. `.github/workflows/deploy-backend.yml` runs the Backend check again and deploys the server to Preview after a server change reaches `main` (`mobile/docs/decisions/0119-one-check-before-a-merge.md`). A change to `.md` files only skips them, to save GitHub's free minutes. `main` must always be green. Each new project gets its own workflow when it starts. `mobile/docs/decisions/0018-automatic-checks-on-github.md`.
- **Commits:** one topic per commit. The message starts with the area and says what changed in plain words: `Mobile: add the Search tab`, `Database: add profiles with roles`, `CI: run mobile checks on GitHub`.
- **Branch and pull request flow (owner's choice, 2026-11-06).** `main` is live: a push to it that changes the website (`client/`) deploys the website on Vercel. So changes never go straight to `main`:
  1. **Branch** from an up-to-date `main`, named by kind and topic: `feature/sign-in`, `fix/search-warning`, `docs/…`, `ci/…`.
  2. **Commits** on the branch, one topic each.
  3. **Pull request** to `main`, written in plain words: what changed, why, and how it was checked (the headings come from `.github/pull_request_template.md`).
  4. **Checks:** wait until **All checks** (Mobile, Backend, Infra and Website, whichever the change touches) and Vercel are green. Vercel builds the website only when the change touches `client/`; otherwise its check says "Canceled by Ignored Build Step", which is green and expected (`mobile/docs/decisions/0068-website-builds-only-when-it-changes.md`). Red means fix on the branch, never merge.
  5. **Squash merge** into `main` (one tidy commit per pull request).
  6. **Delete the branch** and pull `main`.
  - The owner is the only developer for now, so green checks are the approval. Add "1 reviewer required" when a second developer joins.
  - When the owner asks for a change, Claude runs all six steps; commits, pull requests and merges carry the owner's name only.
  - Dependabot updates arrive as their own pull requests: merge them only when green and after checking that a major version does not break another tool.
- **Releases:** the app through EAS Build, Submit and Update (`mobile/docs/releasing.md`). Every release is tagged in git and can be rolled back. Over-the-air updates only for screen code, words and images.
- **Updates:** Dependabot weekly, `npm run deps:check` monthly (`mobile/docs/maintenance.md`).
- **AWS access from CI:** GitHub Actions reaches AWS with OIDC (short-lived access), never with stored AWS keys.
- **Planned, decided when the backend is built:** crash and error reporting, uptime monitoring (CloudWatch), database backups and restore tests (RDS backups), AWS setup as code (CDK). Ask the owner before adding any of them. (Already built since: the CDK code in `infra/`, and RDS backups and CloudWatch alarms for Preview.)

## AI tools (shared with the team in `.claude/settings.json` and `.mcp.json`)

Use the matching skill before working in its area: it holds the tool maker's current rules, which beat memory. Why these and not others: `mobile/docs/decisions/0019-ai-tools.md`.

| Area | Tool | From |
|---|---|---|
| Expo, EAS, React Native | `expo` plugin (skills + docs MCP) | Expo, official |
| Database (Postgres) | `postgres-best-practices` skill | Supabase, official (general Postgres rules, fits RDS) |
| Screen tests | Maestro MCP (drives the simulator to write and check `.maestro/` flows) | Maestro, official |
| Checking a change live | `agent-device` MCP (opens, reads, taps, logs and measures the running app on the simulator or emulator), pinned to 0.22.4 in `.mcp.json`. Never types a real password or saves data without the owner's go | Callstack (listed in Expo's docs) |
| Design | `ui-ux-pro-max`, `frontend-design` (on the owner's computer) | — |
| Our API (NestJS) | `nestjs` plugin (6 skills: project, features, auth, data, testing, production) | NestJS, official |
| Google Play rules, Android security | `android-skills` plugin: `play-policy-insights` before each Android release, Android permission and intent checks | Google, official |
| AWS (infra, Cognito, CDK, costs) | AWS Agent Toolkit: AWS skills and the AWS MCP server, development project only (`al-leith-racing-dev`); read-only checks only (the owner makes every change), secrets never read | AWS, official |
| Security | `/security-review` before any sign-in, data or key change is merged | Built into Claude Code |
| Quality check | `quality-analyst` agent (`.claude/agents/quality-analyst.md`): checks a finished change before it is merged, reports only | Ours |

Never connect an AI tool to a deployed database, a deployed AWS account or deployed keys. Apple has no official skill for its App Store Review Guidelines: they are checked from Apple's own page in the release checklist. AWS tools: decision 0019, update 2026-12-12.
