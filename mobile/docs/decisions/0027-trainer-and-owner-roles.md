# 0027 — Trainer and owner roles

**State:** Accepted (asked for and approved by the owner, 2026-11-09). Updated 2026-12-15 by [0063](./0063-public-content-and-app-accounts-apart.md): a trainer is their own account, not a place on the team   **Date:** 2026-11-09

**In plain words:** the members' area now has three kinds of people. A **trainer** posts video updates and adds their own races and horses, and sees only their own. An **owner** (shown as "Al Leith Racing Member") sees every trainer's updates, races and horses. The **system admin** sees what an owner sees for now. This first step adds the roles, practice accounts and the session that remembers who is signed in. The screens for each role follow in the next changes. Design preview: https://claude.ai/artifact/LQPjd43qYSqJbwNg57neay

## What we decided

- **Database:** a migration adds `trainer` and `owner` to the roles, next to `user` and `system_admin` (`supabase/migrations/20261109091607_add_trainer_and_owner_roles.sql`).
- **`user` stays the default** for a new account and means "no access yet". The system admin gives each person their role. Nobody can change a role from an app (the safety rules of [0017](./0017-profiles-roles-and-dev-admin.md) are unchanged and were tried again).
- **Practice accounts** on this computer only: `trainer1@example.com` to `trainer14@example.com` (one per trainer on the team, A to Z) and the owner `khadija@example.com`, all with the practice password `1234567890` (see [local-accounts.md](../local-accounts.md)).
- **In the app:** a small session (`src/lib/session.ts`) remembers who is signed in and their role while the app is open. Since 2026-12-15 a trainer is known by their own account, as an owner is, so their screens show only their own things ([0063](./0063-public-content-and-app-accounts-apart.md)). Before, a trainer was linked to their place on the team (Karl Burke for practice).
- **Nobody chooses their role.** The system admin invites each person and gives the role; after sign-in the app reads it from the account. There is no role choice on the Sign in screen (the owner's rule, 2026-11-09). Until real sign-in is built (next change), the development build signs in as the sample trainer, Karl Burke. A released app still has no way in.
- **Signed out means no way in:** the members' area sends anyone without a session back to the public app, even in the development build. Sign out clears the session.

## Pros (what we gain)

- Each role sees only what it should, which is simpler for people and safer for the club's information.
- The screens read the role from one place. When real sign-in arrives, only how the session is filled changes.
- Every role can be tried on the local database with the practice accounts.

## Cons and risks (what it costs)

- The role in the app is for display only. Our server must check the role on every request, or a changed app could ask for things it should not see. This is the rule already (the server is the authority), and it must be built with the API.
- Until 2026-12-15 a trainer was linked to a team member by a key in the app, not by their account. Now it is the account, so a trainer sees none of the team's sample updates or horses.
- The session lives only while the app is open. Closing the app signs out. Real sign-in will keep the pass in secure storage ([0013](./0013-sign-in-and-biometrics.md)).

## Other options we turned down, and why

- **Renaming `user` to `owner`:** every new account would then see every trainer before anyone checked who they are. Keeping `user` as "no access yet" is the safer default.
- **A role choice on the Sign in screen (development build):** built first, then removed at the owner's request. A person must never pick their own role, even for testing; testing uses the practice accounts.
- **One role with on/off permissions:** more flexible, but more to build and check. Three clear roles cover what the owner asked for.
- **A separate trainer app:** two apps to build, release and keep in step for a handful of trainers.

## Reconsider when

The API is built (it reads the role from the database and links each trainer account to its trainer), or a role needs rights the others do not have, such as a stable manager.
