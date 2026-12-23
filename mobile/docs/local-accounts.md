# Development accounts and roles

**In plain words:** to try the app without touching real people's data, we use three test accounts. They live in the development sign-in (Amazon Cognito, in the development AWS project), and each has a different role, so we can see the app as the system admin, an owner or a trainer. They never exist in preview or production.

## The three development accounts

| Email | Role | Name in the app |
|---|---|---|
| `appdev@midline-investment.com` | `system_admin` | Angel Scott De Leon |
| `appdev+owner@midline-investment.com` | `owner` (shown as "Al Leith Racing Member") | Khadija |
| `appdev+trainer@midline-investment.com` | `trainer` | Karl Burke |

**The password is never written down** in the repository, the docs or a test file. Ask the owner for it. Screen tests get it passed in when they run (`-e PASSWORD=…`, see [testing.md](./testing.md)). Emails for the owner and trainer accounts land in folders of the appdev@ mailbox ([aws-setup.md](./aws-setup.md), "Test account emails").

To use them on this computer, our API must be running (`npm run db:up`, then `npm run start:dev` in `backend/`, see [environments.md](./environments.md)).

## Roles

| Role | Meaning |
|---|---|
| `user` | The default for a new profile. No access to the members' area. |
| `owner` | Shown as "Al Leith Racing Member". Sees every trainer's updates, races and horses. |
| `trainer` | Posts updates (photos and videos) and adds their own races and horses. Sees only their own. |
| `system_admin` | Manages accounts with the admin tools ([admin.md](./admin.md)) and manages the public content, including wins ([admin.md](./admin.md)); race days have server addresses but no screen. Otherwise sees what an owner sees. |

The role lives in our database (`backend/`), not in Cognito, and our server reads it on every request. Nobody changes a role after the invite ([decision 0079](./decisions/0079-role-is-fixed-at-the-invite.md)), and nobody can make anyone an admin ([backend security](../../backend/docs/security.md), API3).

## New accounts

There is no open sign-up. The system admin invites each person from the app (Account, Admin, Members, Invite): our server asks Cognito to create the account and email a temporary password, which lasts 7 days, and saves the name and role in our database ([decision 0060](./decisions/0060-invite-members-through-our-server.md)). The very first system admin was made once by hand in the Cognito console and linked with `npm run admin:first` in `backend/`, which refuses while a system admin exists.

## Where things are

| What | Where |
|---|---|
| The sign-in accounts | The development Cognito pool: [aws-setup.md](./aws-setup.md) |
| The profiles table and the roles | `backend/src/database/schema/people.ts` |
| Inviting from this computer | [backend/README.md](../../backend/README.md), "Inviting on this computer" |
| How to start our API and its database | [environments.md](./environments.md) |

## Flow

```mermaid
flowchart LR
  admin["System admin<br/>(app: Invite)"] --> api["Our API<br/>backend/"]
  api -->|"makes the account, emails the invite"| cognito["Cognito<br/>development pool"]
  api -->|"saves name and role"| db[("PostgreSQL<br/>profiles")]
  person["Invited person"] -->|"signs in, chooses a password"| cognito
  app["App"] -->|"GET /me"| api
```

## Before Cognito

Until 2026-12-15 the practice accounts (`it01@midline-investment.com`, `trainer1@example.com` to `trainer14@example.com`, `khadija@example.com`) lived in an older practice database on this computer. That copy is gone ([decision 0035](./decisions/0035-aws-only.md)), and so are those accounts.
