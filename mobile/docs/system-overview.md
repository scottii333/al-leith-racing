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
    lib["Boundary layer<br/>src/lib (auth built)"]
    secure[("Secure storage")]
  end

  subgraph aws["AWS (planned)"]
    api["Our NestJS API<br/>backend/"]
  end

  subgraph supa["Supabase (on this computer; online planned)"]
    auth["Sign-in service"]
    db[("Postgres database")]
    files[("File storage")]
  end

  push["Push services<br/>Expo, Apple, Google"]

  person --> screens
  screens --> features
  features --> shared
  features --> lib
  lib --> secure
  lib -->|"sign in only"| auth
  auth --> db
  lib -.->|"HTTPS + sign-in pass"| api
  visitor -.-> api
  api -.-> auth
  api -.-> db
  api -.-> files
  api -.-> push
```

The apps never read the database directly. Our API checks the sign-in pass, decides what each person may do, and talks to Supabase. Only `src/lib` knows how to reach the API. See [architecture](./architecture), [decision 0002](./decisions/0002-backend-provider) and [decision 0012](./decisions/0012-nestjs-api-on-aws).

## Environments

```mermaid
flowchart LR
  dev["Development<br/>app on a simulator"] -.-> devapi["Our API<br/>on this computer"] -.-> local[("Local Supabase<br/>Docker, fake data")]
  prev["Preview build<br/>testers"] -.-> prevapi["Our API<br/>AWS preview"] -.-> stage[("Hosted Supabase<br/>preview, fake data")]
  prod["Production build<br/>the stores"] -.-> prodapi["Our API<br/>AWS live"] -.-> live[("Hosted Supabase<br/>live, real data")]
```

Development never touches live data. See [environments](./environments).

## Built or planned

| Part | State |
|---|---|
| Screens, navigation, styling, English and Arabic words | Built |
| Sign-in screen with real sign-in (email and password, role from the pass) | Built on the local database (2026-11-09) |
| Phone and tablet layouts, light and dark, tablet rotation | Built (rotation lock only logic-tested) |
| Boundary layer `src/lib`: auth and config built; data and realtime planned | Partly built |
| NestJS API (`backend/`) | Planned (approved) |
| Supabase on this computer: database, sign-in, storage, realtime (`supabase/`) | **Running locally** (2026-11-05): `profiles` with roles, the sign-in hook, practice accounts |
| Supabase online (preview and live projects) | Planned |
| Biometric unlock (Face ID or fingerprint) | Planned (approved) |
| Push notifications | Planned |
| Environments, AWS hosting, EAS build profiles | Planned |
| Maestro screen tests | Built: sign-in flow passed on an iPhone simulator |

## Decided product choices (2026-11-05)

- **First-release screens:** Home, Team, Achievements as tabs; Horses, Calendar and News will be pages opened from Home.
- **Languages:** English and Arabic (right-to-left).
- **Fonts:** Fraunces for titles (loaded at start, behind the launch picture) and the phone's own font for everything else. See [decision 0020](./decisions/0020-fonts.md).
- **Sign-in:** email and password first, then optional Face ID or fingerprint. See [decision 0013](./decisions/0013-sign-in-and-biometrics).
- **Phones stay upright; tablets may rotate.** See [responsive](./responsive).
- **Team size:** about 20 to 30 people.

## Open questions

- **Which AWS service hosts the API, and in which region?** Containers or serverless. Also the AWS account and access rules.
- **Where the facts live** (horses, wins, race days): they will be served by our API from the database so the app and website share one source. **The owner will say how the website and the app differ.**
- **Realtime details:** which exact events are live, and whether the app listens to Supabase directly (read only) or through our API.
- **Apple Developer account:** needed for a real iPhone and for release. Not needed for development.
- **App name, ID and scheme:** Al Leith Racing, `com.alleithracing.app`, `alleithracing` (development build since 2026-11-06). See [decision 0011](./decisions/0011-expo-go-until-needed.md).
