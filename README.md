# Al Leith Racing

**In plain words:** this repository holds everything for Al Leith Racing: the phone app, the website, and the database. The app and the website will share one database through our own server (API). Everything behind them runs on Amazon's AWS ([decision 0035](./mobile/docs/decisions/0035-aws-only.md)).

## What is in each folder

| Folder | What it is | Built with | State |
|---|---|---|---|
| [`mobile/`](./mobile/) | The phone and tablet app (iPhone, iPad, Android) | Expo, React Native | Being built (current focus) |
| [`client/`](./client/) | The website | Next.js | Reference for brand and facts |
| [`supabase/`](./supabase/) | Temporary: the local sign-in practice copy, until the switch to AWS | Supabase (Postgres) | Leaving ([decision 0035](./mobile/docs/decisions/0035-aws-only.md)) |
| `backend/` | Our server (API) between the apps and the database, with its database migrations | NestJS on AWS ECS Fargate, RDS PostgreSQL | Approved, not built |
| `infra/` | The AWS setup written as code | AWS CDK | Approved, not built |
| [`.github/`](./.github/) | Automatic checks on every push and pull request, weekly update proposals | GitHub Actions, Dependabot | Mobile check built |

## How the parts connect

```mermaid
flowchart LR
  subgraph aws["AWS (planned)"]
    auth[Cognito sign-in]
    api[Our NestJS API - ECS Fargate]
    db[(RDS PostgreSQL)]
    files[(S3 + CloudFront: photos, videos)]
    live[AppSync Events: live updates]
    push[SNS: push notifications]
  end
  app[Phone app] -->|sign in only| auth
  app -->|everything else| api
  app -.->|listens| live
  web[Website] -.->|later| api
  api --> db
  api --> files
  api --> live
  api --> push
```

## Run it on this computer

| What | Where | Command |
|---|---|---|
| The app | `mobile/` | `npm install`, then `npx expo start` |
| All fast checks (types, rules, format, tests, docs) | `mobile/` | `npm run check` |
| The app's docs as a website, with diagrams | `mobile/` | `npm run docs` |
| The local sign-in practice copy, until the switch to AWS (needs Docker running) | repository root | `supabase start`, then `supabase db reset` for a clean copy with fake data |
| The website | `client/` | `npm install`, then `npm run dev` |

First-time setup for a new computer (Docker, Supabase CLI, Maestro): [mobile/docs/environments.md](./mobile/docs/environments.md).

## Rules and docs

- Rules for the whole repository: [CLAUDE.md](./CLAUDE.md). Each folder has its own `CLAUDE.md` with its specific rules.
- The app's full documentation starts at [mobile/docs/README.md](./mobile/docs/README.md). Decisions and their reasons: [mobile/docs/decisions/](./mobile/docs/decisions/README.md).
- The website's documentation: [client/docs/](./client/docs/).
