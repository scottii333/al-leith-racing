# 0012 — Our own NestJS API on AWS, with Supabase behind it

**State:** Accepted (approved by the project owner, 2026-11-05). **Partly replaced by [0035](./0035-aws-only.md)** (2026-11-12): our NestJS API on AWS stays, now on ECS Fargate; Supabase behind it is replaced by AWS services. Not built yet.   **Date:** 2026-11-05

**Update 2026-12-23:** The server is now built and runs in Preview on AWS ([0035](./0035-aws-only.md)); "Not built yet" above is old.

**In plain words:** the phone app and the website do not talk to the database directly. They talk to our own server, built with NestJS and hosted on AWS. Our server talks to Supabase, which keeps the database, the sign-in accounts and the files. Supabase does the sign-in itself (the risky part to build by hand); our server only checks that every request carries a valid sign-in pass.

## What we decided (option "A")
- **`backend/`** at the repository root holds the NestJS server (TypeScript). **`supabase/`** at the root holds the local setup and the database change files (migrations). Both are shared by the app and the website.
- **Supabase** provides Postgres, sign-in (Auth) and file storage. The phone app talks to Supabase only to sign in, sign out and refresh the pass (through `src/lib/auth`). Everything else goes through our API.
- **Our API** checks the sign-in pass on every request, decides what each person may do, checks every input, and is the only place that holds the Supabase **service key**. That key never goes into an app.
- The database is also locked from direct use by the apps (row-level security on, closed by default), as a second lock.
- **Hosting: AWS.** Which AWS service (containers or serverless) and which region are not decided yet. Pick a region near the users and near the Supabase region.
- Push notifications, scheduled jobs and outside integrations live in our API.
- Realtime: the app may listen to live updates (read only) while writes go through our API. Details are decided when it is built, see [0008](./0008-realtime.md).
- This narrows [0002](./0002-backend-provider.md): Supabase stays, but it is no longer what the app calls for data.

## Pros
- One API for the phone app, the website and any future admin page.
- One place for business rules, security checks, rate limits, push and scheduled jobs.
- The database company can change later without touching the apps.
- Sign-in (passwords, email checks, tokens) stays with a mature product instead of code we write.
- Typed contract (OpenAPI) between server and TypeScript apps.

## Cons and risks
- More code to write and test, and a second thing to deploy and watch.
- **We own the API's security.** The standard to follow is the OWASP API Security Top 10.
- The service key skips the database's own rules, so **who may do what must be enforced in our code and tested carefully.**
- Two hosts (AWS and Supabase): two bills, a little extra delay per request, two sets of settings.
- An AWS account, access rules (IAM) and secret storage must be set up properly.

## Other options we turned down
- **B. Apps talk to both Supabase and our API:** two places deciding permissions, easier to get wrong.
- **C. NestJS with plain Postgres, no Supabase:** the most independent, but we would build sign-in, storage and realtime ourselves. Large work and higher risk.
- **Supabase Edge Functions only (no server of our own):** simplest if the logic stays small. Not chosen because the owner expects the logic to grow.
- **Firebase:** quick start, but not Postgres, so harder to leave later.

## Reconsider when
AWS stops being the required host, costs become a problem, or the logic stays so small that a server of our own is not worth running.
