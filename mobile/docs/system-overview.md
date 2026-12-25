# System overview

**In plain words:** the big picture on one page: who uses our apps, what they are made of, and what they talk to. Solid lines are built. Dashed lines and "planned" boxes are not built yet. (Drawn in the style of the C4 model, see [standards](./standards.md).)

**Keep it true:** this page is drawn by hand. Update it in the same change whenever a part is added, removed or connected differently. The generated [app map](./generated/app-map) is checked by the build and cannot go stale.

## The system

```mermaid
flowchart TB
  person([Person using the app])
  visitor([Person using the website])

  subgraph phone["The phone: Al Leith Racing app"]
    screens["Screens<br/>src/app"]
    features["Features<br/>src/features"]
    shared["Shared pieces<br/>components, hooks"]
    lib["Boundary layer<br/>src/lib (auth and API client built)"]
    secure[("Secure storage")]
  end

  subgraph aws["AWS: Preview deployed in Stockholm, production planned there too (decision 0115)"]
    cognito["Cognito<br/>sign-in"]
    api["Our NestJS API<br/>backend/, ECS Fargate"]
    db[("RDS PostgreSQL")]
    files[("S3 (built in development)<br/>CloudFront planned<br/>photos, videos")]
    live["AppSync Events<br/>live updates"]
    sns["SNS<br/>push"]
    ses["SES<br/>email"]
  end

  push["Apple and Google<br/>push delivery"]

  person --> screens
  screens --> features
  features --> shared
  features --> lib
  lib --> secure
  lib -->|"sign in only (development AWS account)"| cognito
  lib -->|"HTTPS + sign-in pass"| api
  lib -.->|"listens while open"| live
  visitor -.-> api
  api -->|"checks the pass; invites members (borrowed role, decision 0060)"| cognito
  api --> db
  api --> files
  api -.-> live
  api --> sns
  api -.-> ses
  sns --> push
  cognito -.->|"invite and reset emails (Cognito's own sender in development)"| ses
```

The apps never read the database directly. Our API checks the sign-in pass, decides what each person may do, and is the only part that reaches the database, the files and the push service. Only `src/lib` knows how to reach the API. Since 2026-12-15 the app signs in with Cognito in the development AWS account and asks our API (on this computer in development, on AWS in the Preview app) who the person is; the Races (a trainer's own, with Add a race, or every trainer's for owners and the admin) a trainer's Horses (list, Add a horse, and since 2026-12-19 Edit horse and Remove horse) and, since 2026-12-16, every trainer's horses for owners and the admin (Horses tab and horse page), and members' Notifications also come from our API, and since 2026-12-16 the Updates, the trainer accounts, likes and Seen by too; comments (since 2026-12-17) and posting (since 2026-12-19) are connected too. See [architecture](./architecture), [decision 0012](./decisions/0012-nestjs-api-on-aws) and [decision 0035](./decisions/0035-aws-only).

## Environments

```mermaid
flowchart LR
  dev["Development<br/>app on a simulator"] --> devapi["Our API<br/>on this computer"] --> local[("Postgres in Docker<br/>+ development AWS account<br/>fake data")]
  prev["Preview build<br/>testers"] --> prevapi["Our API<br/>AWS preview account"] --> stage[("RDS PostgreSQL<br/>preview, no sample data")]
  prod["Production build<br/>the stores"] -.-> prodapi["Our API<br/>AWS production account"] -.-> live[("RDS PostgreSQL<br/>live, real data")]
```

Development never touches live data. See [environments](./environments).

## Built or planned

| Part | State |
|---|---|
| Screens, navigation, styling, English and Arabic words | Built |
| Sign-in screen with real sign-in (email and password with Cognito, role from our API) | Built (2026-11-09; Cognito and `GET /me` since 2026-12-15) |
| Phone layout, light and dark, phones locked upright | Built (rotation lock only logic-tested) |
| Boundary layer `src/lib`: auth, config, API client and data built; realtime not built | Partly built |
| NestJS API (`backend/`) on ECS Fargate | Deployed to Preview (2026-12-21); first built 2026-12-08: the members' tables and their addresses (horses, race entries, updates, wins, race calendar, notifications, phones, the team, accounts and the admin tools), each needing a Cognito sign-in pass, checked by the server since 2026-12-15, except the open addresses (health, ready, `GET /content`, `/devices`) ([decisions 0049](./decisions/0049-nestjs-api-setup.md), [0050](./decisions/0050-api-sign-in-and-permissions.md)). The app uses it since 2026-12-15 for `GET /me`, the Races (`GET /race-entries`, one race's page with `GET /race-entries/<id>` since 2026-12-16, and a trainer's `POST /race-entries`) the Horses (`GET /horses` for every member, and a trainer's `POST /horses`, `PATCH /horses/<id>` and `DELETE /horses/<id>`, since 2026-12-19), Notifications (`GET /notifications`, `POST /notifications/read-all`) and, since 2026-12-16, the Updates feed, an update's page and a trainer account's profile (`GET /updates`, `GET /updates/<id>`, `GET /updates?trainerId=`) and the Trainers row, tab and profiles (`GET /trainer-accounts`, owners and the admin), likes (`PUT` and `DELETE /updates/<id>/like`, since 2026-12-16) and "Seen by" (`POST /updates/<id>/views` when an owner or the admin presses Play, `GET /updates/<id>/views` for the trainer who posted, since 2026-12-16). Posting an update is connected since 2026-12-19: `POST /updates/uploads` gives a short link for each file, the phone sends it to the private S3 bucket, and `POST /updates` makes the update ([decision 0085](./decisions/0085-updates-with-photos-videos-and-a-feeling.md)) |
| AWS: Cognito, RDS PostgreSQL, S3 + CloudFront, AppSync Events, SNS, SES, set up with the CDK (`infra/`) | Partly built: network, database, sign-in, files, server and GitHub deploy role are code in `infra/` and deployed to Preview (2026-12-21). CloudFront, the web firewall, AppSync Events and SES are not built. Production has its network and sign-in only (2026-12-26, [go-live.md](./go-live.md)) |
| The old sign-in practice copy on this computer | Removed (2026-12-16, issue #128); development signs in with Cognito test accounts for every role ([local-accounts.md](./local-accounts.md)) |
| Biometric unlock (Face ID or fingerprint) | Built (2026-12-05), when the app opens |
| Push notifications (SNS to Apple and Google) | Built for iPhone in the Preview app; new-win and new-horse pushes reached a real iPhone on 2026-12-25. Android not built ([decision 0110](./decisions/0110-real-push-in-preview-iphone-first.md)) |
| Environments, AWS hosting, EAS build profiles | Development and Preview set up, EAS build profiles in `eas.json`; production being set up |
| Maestro screen tests | Built: sign-in flow passed on an iPhone simulator |

## Decided product choices (2026-11-05)

- **First-release screens:** Home, Team, Achievements as tabs; Horses, Calendar and News will be pages opened from Home.
- **Languages:** English and Arabic (right-to-left).
- **Fonts:** Fraunces for titles (loaded at start, behind the launch picture) and the phone's own font for everything else. See [decision 0020](./decisions/0020-fonts.md).
- **Sign-in:** email and password first, then optional Face ID or fingerprint. See [decision 0013](./decisions/0013-sign-in-and-biometrics).
- **Phones stay upright; a full-screen video may turn sideways.** Phones only ([decision 0082](./decisions/0082-phones-only.md)). See [responsive](./responsive).
- **Team size:** about 20 to 30 people.

## Open questions

- **AWS accounts:** Midline Investment creates the development and production accounts (or gives access). Decided: ECS Fargate ([decision 0035](./decisions/0035-aws-only.md)), Stockholm ([decision 0115](./decisions/0115-production-in-stockholm.md)).
- **Where the facts live** (horses, wins, race days): they will be served by our API from the database so the app and website share one source. **The owner will say how the website and the app differ.**
- **Realtime details:** which exact events are live. Decided: our API publishes to AppSync Events channels and the app listens, read only.
- **Store accounts (Apple and Google):** owned by Midline Investment as organization accounts, so the stores show Midline Investment as the seller. Both are paid (2026-12-10): the Apple Developer Program (yearly) and the Google Play Console (one-time). Google is still checking the organization before an app can be created there. An organization account on Google Play also skips the closed test with testers that new personal accounts must run before publishing. Now possible: TestFlight, Google Play testing (once Google's checks pass), push on iPhones and links from the website into the app. The store releases also wait for the backend on AWS, because reviewers need a working sign-in.
- **App name, ID and scheme:** Al Leith Racing, `com.alleithracing.app`, `alleithracing` (development build since 2026-11-06). See [decision 0011](./decisions/0011-expo-go-until-needed.md).
