# Al Leith Racing

**In plain words:** this repository holds everything for Al Leith Racing: the phone app, the website, and the database. The app and the website will share one database through our own server (API). Everything behind them runs on Amazon's AWS ([decision 0035](./mobile/docs/decisions/0035-aws-only.md)).

## What is in each folder

| Folder | What it is | Built with | State |
|---|---|---|---|
| [`mobile/`](./mobile/) | The phone and tablet app (iPhone, iPad, Android) | Expo, React Native | Being built (current focus) |
| [`client/`](./client/) | The website | Next.js | Reference for brand and facts |
| [`backend/`](./backend/) | Our server (API) between the apps and the database, with its database migrations | NestJS on AWS ECS Fargate, RDS PostgreSQL | Members' tables and addresses built, with Cognito sign-in checks; runs on this computer and on AWS Preview |
| [`infra/`](./infra/) | The AWS setup written as code | AWS CDK (TypeScript) | Stacks built, with tags, security checks and tests; Preview deployed, production being set up (network and sign-in) |
| [`.github/`](./.github/) | Automatic checks on changes, the Preview server deploy, weekly update proposals | GitHub Actions, Dependabot | Mobile, backend and infra checks and the Preview deploy built |

**Related private repositories** (kept outside this one because of their size): [`scottii333/alr-game`](https://github.com/scottii333/alr-game), the 3D work for the members' racing game (Blender scenes and scripts), and [`scottii333/alr-video`](https://github.com/scottii333/alr-video), the app's promo video (recording, voice-over and mix scripts). On this Mac they sit next to this folder, in `../alr-game` and `../alr-video`.

**Work still to do** (tasks, bugs, next steps) is in [GitHub Issues](https://github.com/scottii333/al-leith-racing/issues) (`gh issue list`).

## How the parts connect

```mermaid
flowchart LR
  subgraph aws["AWS (Preview runs; production being set up; live updates planned)"]
    auth[Cognito sign-in]
    api[Our NestJS API - ECS Fargate]
    db[(RDS PostgreSQL)]
    files[(S3: photos, videos)]
    live[AppSync Events: live updates, planned]
    push[SNS: push notifications]
  end
  app[Phone app] -->|sign in only| auth
  app -->|everything else| api
  app -.->|listens| live
  web[Website] -.->|later| api
  api --> db
  api --> files
  api -.->|planned| live
  api --> push
```

## Run it on this computer

| What | Where | Command |
|---|---|---|
| The app | `mobile/` | `npm install`, then `npx expo start` |
| All fast checks (types, rules, format, tests, docs) | `mobile/` | `npm run check` |
| The app's docs as a website, with diagrams | `mobile/` | `npm run docs` |
| Our API and its practice database (needs Docker running) | `backend/` | `npm run db:up`, then `npm run start:dev` (first time: [backend/README.md](./backend/README.md)) |
| The website | `client/` | `npm install`, then `npm run dev` |

First-time setup for a new computer (Docker, Node.js, Maestro, AWS CLI): [mobile/docs/environments.md](./mobile/docs/environments.md).

## Rules and docs

- Rules for the whole repository: [CLAUDE.md](./CLAUDE.md). Each folder has its own `CLAUDE.md` with its specific rules.
- The app's full documentation starts at [mobile/docs/README.md](./mobile/docs/README.md). Decisions and their reasons: [mobile/docs/decisions/](./mobile/docs/decisions/README.md).
- The website's documentation: [client/docs/](./client/docs/).
