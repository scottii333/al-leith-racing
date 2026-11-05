# 0002 — Backend: Postgres on Supabase, easy to swap

**State:** **Accepted** (approved by the project owner, 2026-11-05). Narrowed by [0012](./0012-nestjs-api-on-aws.md): Supabase keeps the database, sign-in and files, but the apps reach data through our own API. Nothing is installed yet.   **Date:** 2026-11-05

**In plain words:** the app needs a place to keep accounts, data and photos. We chose a very common database (Postgres) hosted by Supabase, because it gives us sign-in, storage and a safe practice copy on our own computer in one package. We also build the app so we could move to AWS or another company later by changing one folder.

## What we decided
Use **Postgres** with plain numbered change files ("migrations"). Host it on **Supabase** (database, sign-in, file storage). Keep it swappable: only `src/lib` may use the provider's library, and screens call our own functions (`signIn()`, `getHorses()`). No ORM (a layer that turns database rows into objects) in the app. Development runs the whole Supabase stack on this computer through the Supabase CLI and **Docker**, with fake data, so it never touches live data. See [environments](../environments.md).

## Pros
- Fastest route to a fully working, safe development setup (practice copy on our computer).
- Sign-in, file storage and database already included; less to build and to secure by hand.
- Supabase itself runs on AWS, so choosing it does not shut AWS out.
- Postgres and plain migrations work with almost any provider (AWS RDS, Google Cloud SQL, self-hosted), so we are not locked in.
- Row-level security puts the "who may see what" rules inside the database.

## Cons and risks
- Local development needs **Docker** (a program that runs the practice copy) and the Supabase CLI. It uses several GB of memory while running. Docker Desktop may need a paid licence for larger companies; free alternatives exist (OrbStack, Colima).
- A third company holds our data, and we depend on its prices and uptime.
- The swap-ready design adds a few small files in `src/lib`.
- Some Supabase-only features would tie us to it, so we avoid them in the database design.
- The nearest data centre to Gulf users must be checked before creating the live project.

## Other options we turned down (for now)
- **Raw AWS or Google Cloud:** most control, but we would assemble and run each service ourselves (database, sign-in, storage, API). Much more work before the first screen works.
- **Firebase:** quick start, but its database is not Postgres, so moving away later is harder.
- **Our own server and API in between:** turned down at first, then **adopted** in [0012](./0012-nestjs-api-on-aws.md) (NestJS on AWS).
- **Using an ORM in the app:** adds weight and does not add portability. The app must never connect to a database directly anyway.

## Reconsider when
The company requires AWS or Google Cloud, a backend already exists, or the rules become too complex for database rules and need our own API.
