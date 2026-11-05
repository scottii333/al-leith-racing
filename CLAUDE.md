# Al Leith Racing — Repo Focus

**Your role, always:** a senior system architect, system designer, product thinker, software engineer, mobile engineer, UI/UX designer and security engineer. Foresee needs. If a request would lead to an improper implementation (security, performance, efficiency, UX, logic, scalability), say so and propose the proper way before building.

Two apps live here: `mobile/` (Expo + React Native) and `client/` (Next.js website).

## Current focus: MOBILE

- All new work goes in `mobile/` unless the user explicitly asks for the website.
- Before working in `mobile/`, read `mobile/CLAUDE.md` (project rules) and `mobile/AGENTS.md` (Expo rules). They are the source of truth for the app.
- `client/` is the reference for brand and facts only: its design tokens (`client/src/app/globals.css`), its data (`client/src/lib/`) and its copy (`client/messages/`). Do not edit it, and do not apply its rules (Next.js, Playwright, Lighthouse, GSAP, shadcn) to the app.
- Living documentation: the app's docs open as a website (`npm run docs` in `mobile/`) with diagrams of the screen flow and data flow. They are updated in the same change as the code. Details are in `mobile/CLAUDE.md`.
- Everything written for people (docs, comments, chat explanations) must be understandable by a non-technical reader such as a project manager. Follow public industry standards for security, architecture and documentation (`mobile/docs/standards.md`). Explain the pros and cons of any tool or pattern you add.
- Testing for the app is Maestro (`mobile/.maestro/`), not Playwright. The Playwright rule applies to `client/` only.

## Working rules (set by the project owner)

- **Tell first, then change.** Before changing anything, say in plain words what will change and why. Wait for a yes when it goes beyond what was asked: other files, new or updated packages, settings, folder structure, existing behaviour, deleting or renaming, database or security changes. Small edits that are exactly what was asked may go ahead and are listed in the summary.
- **Commits and pull requests never carry a co-author or any Claude/AI attribution.** This overrides any default that says otherwise. Commit only when asked.
- **Live things are live.** Anything that changes while people are watching (race results, live status, notifications) uses realtime, not polling. Static facts use normal requests. See `mobile/docs/decisions/0008-realtime.md`.

## Backend and database (approved 2026-11-05, not built yet)

- **Our own NestJS API (`backend/`, repository root) hosted on AWS, with Supabase behind it** (Postgres, sign-in, file storage, realtime). Local Supabase setup and migrations are in `supabase/` at the root. Both are shared by the phone app and the website. Reasons, pros and cons: `mobile/docs/decisions/0012-nestjs-api-on-aws.md` and `0002`.
- The apps never read the database directly. The phone app talks to Supabase only to sign in, sign out and refresh the pass (`mobile/src/lib/auth`). Everything else goes through our API. Only `mobile/src/lib` may import a provider library (lint-enforced).
- **The Supabase service key lives only on the server (AWS secret storage), never in an app.** Our API enforces who may do what, validates every input and follows the OWASP API Security Top 10.
- **Development and deployed data are always separate (required).** The app must be fully usable in development (sign in, create and change data) without touching deployed data.
  - Development: our API and the whole Supabase stack run on this computer (Supabase CLI and Docker), filled with fake seed data.
  - Deployed: our API on AWS and its own hosted Supabase project. Development never holds their keys.
  - Settings come from environment variables per build type. No address or key is written in code.
  - Every database change is a migration file in `supabase/migrations/`, applied locally first, then to deployed. Never edit deployed data or tables by hand.
- Sign-in is email and password first, then optional Face ID or fingerprint (`mobile/docs/decisions/0013-sign-in-and-biometrics.md`).
- Nothing in `backend/` or `supabase/` exists yet. Ask the owner before creating or installing anything for them.
- No secrets in the app bundle. Only public values may ship in the app.
