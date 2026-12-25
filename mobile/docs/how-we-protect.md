# How we protect the app

**In plain words:** what someone could try against the app, our server or our data, and what stops it. Every row was checked in the code on 2026-12-24. It is a description, not a certificate. The rules behind it: [security.md](./security.md) and [backend security](../../backend/docs/security.md). Word help: [glossary](./glossary.md).

**Keep it current:** a change to one of these defences changes its row in the same pull request, and a new row is checked in the code first.

The last column starts from the top folder of the repository.

## Signing in

A "pass" is what the phone gets after sign-in and shows our server with every request.

| What someone could try | What stops it | Where |
|---|---|---|
| Make an account for themselves | Sign-up is off. Only the system admin invites people, and only as an owner or a trainer. | `infra/lib/stacks/auth-stack.ts`, `backend/src/profiles/profiles.schemas.ts` |
| Guess a password | A password has at least 12 characters. Amazon Cognito, our sign-in service, makes people wait after repeated wrong tries. | `infra/lib/stacks/auth-stack.ts`, `mobile/src/lib/auth/cognito.ts` |
| Catch the password while someone signs in | The phone proves that it knows the password without sending it. | `infra/lib/stacks/auth-stack.ts`, `mobile/src/lib/auth/cognito.ts` |
| Find out who has an account | The app gives the same answer for a wrong password and an unknown email, also when a reset code is asked for. | `mobile/src/lib/auth/cognito.ts`, `cognito-reset.ts` |
| Use a homemade pass, or one from another system | The server checks every time that our own sign-in service made the pass, for our app, and that it has not run out. | `backend/src/auth/token-verifier.ts` |
| Keep using an old pass | A pass runs out after 15 minutes, and a removed member is refused at the next request. | `infra/lib/stacks/auth-stack.ts`, `backend/src/auth/auth.repository.ts` |
| Delete an account from a phone left open | The password must be typed again, and the server checks that this was in the last 5 minutes. | `backend/src/profiles/account-deletion.rules.ts` |

## The phone

| What someone could try | What stops it | Where |
|---|---|---|
| Open the app on someone else's phone | With Face ID or fingerprint turned on, the app locks when it opens and when it comes back after 60 seconds or more. | `mobile/src/features/launch/start-up.ts`, `relock.ts` |
| Add their own face to pass that lock | A new face or fingerprint ends the unlock: the app signs out and asks for the password. | `mobile/src/lib/auth/biometric-unlock.ts` |
| Read the pass with another app | The pass is kept in the phone's locked box (Keychain or Keystore). | `mobile/src/lib/auth/secure-storage.ts` |
| Listen in on a shared Wi-Fi | The app for testers and the stores accepts only a secure (https) server address. | `mobile/src/lib/config.ts`, `mobile/app.config.ts` |
| Read private news on a lock screen | A notification is one general sentence, with no names and no words from a comment. | `backend/src/push/push-words.ts` |
| Send a link or a notification that opens a harmful page | A link becomes a page inside the app, and members' pages need a sign-in. A notification opens only pages from a fixed list, never a website. | `mobile/src/app/+native-intent.tsx`, `mobile/src/app/members/_layout.tsx`, `mobile/src/lib/notifications/push-path.ts` |
| Take the app file apart to find keys | Its settings are public values only, such as our server's address. | `mobile/src/lib/config.ts` |
| Run harmful code in the game's page | The page ships inside the app, runs only its own script and cannot reach the internet. | `mobile/src/assets/game/race-game.html` |

## Our server

| What someone could try | What stops it | Where |
|---|---|---|
| Change a number in a request to see another trainer's horse or update | Every search in the database is limited to what that person may see. Anything else is "not found". | `backend/src/horses/horse-visibility.ts`, `backend/src/updates/update-visibility.ts` |
| Use an admin action without being the admin | The server reads the person's role from our own database on every request, never from the phone. | `backend/src/auth/auth.repository.ts`, `backend/src/common/admin.policy.ts` |
| Send extra, wrong or very large data | What people send is checked against a fixed form. Extra fields are dropped or refused, and a request holds at most 100 kB. | `backend/src/app.module.ts`, `backend/src/app.setup.ts` |
| Hide a database command in a name or a comment | People's words travel apart from the commands, so the database only ever reads them as words. | the `*.repository.ts` files in `backend/src/` |
| Flood the members with news | Posting has a limit per person per minute, and a trainer adds at most 30 horses and 100 races a day. | `backend/src/common/rate-limit.ts`, `backend/src/notifications/flood-limit.ts` |
| Go around the front door to the server | The server's network lets in only our gateway, and every call must carry a secret that the gateway adds. | `infra/lib/stacks/api-gateway.ts`, `backend/src/common/origin-secret.ts` |
| Read a private answer left behind on a shared network | Private answers are marked "keep no copy". | `backend/src/common/no-store.ts` |
| Call our server from another website in a visitor's browser | Only websites on our own list may do that. | `backend/src/config/env.ts`, `backend/src/app.setup.ts` |
| Learn how we are built from error messages | Errors are short and plain. Passwords and passes are masked in our logs. | `backend/src/common/unexpected-error.filter.ts`, `backend/src/main.ts` |
| Rewrite the record of what the admin did | The database refuses to change, delete or empty that record. | `backend/drizzle/20261208082957_audit_log_append_only/` |

## Photos, videos and files

| What someone could try | What stops it | Where |
|---|---|---|
| Upload something else dressed up as a photo | Five kinds of photo and video are allowed, up to 10 MB and 100 MB. Before a file is used, the server checks its folder, type, size and first bytes. | `backend/src/storage/media-types.ts`, `backend/src/updates/media-check.ts`, `backend/src/photos/photo-files.ts` |
| Find our file storage on the internet | The storage is closed to the public, encrypted, and answers only over a secure connection. | `infra/lib/stacks/media-stack.ts` |
| Guess the address of a private photo or video | A file opens only with a link signed by our server, which runs out after one hour. | `backend/src/storage/media-storage.ts` |
| See in a photo where it was taken | The app takes the place out of its own copy before a photo or video leaves the phone. | `mobile/src/lib/upload-file.ts`, [decision 0123](./decisions/0123-photos-leave-without-their-place.md) |
| Fill our storage with files | One person can ask to send at most 200 files and 5 GB in one day. Our database counts them. | `backend/src/photos/upload-links.ts`, `backend/src/photos/daily-uploads.repository.ts` |

## AWS (where the server and the data live)

The setup for Preview and production is written as code in `infra/`, so its locks are tested and the same every time.

| What someone could try | What stops it | Where |
|---|---|---|
| Reach the database from the internet | It has no public address, and its network door lets in only our server, over an encrypted connection. | `infra/lib/stacks/network-stack.ts`, `infra/lib/stacks/data-stack.ts` |
| Read a stolen database disk | The disk is encrypted with our own key. | `infra/lib/stacks/data-stack.ts` |
| Find the database password in our code | AWS makes the passwords and keeps them in its secret store. | `infra/lib/stacks/data-stack.ts`, `infra/lib/stacks/api-stack.ts` |
| Use the server's own rights to do more | The server has a short, exact list of rights in AWS. In the database it works with rows and cannot build, change or empty tables. | `infra/lib/stacks/api-stack.ts`, `backend/src/database/app-access.ts` |

## Building and releasing

| What someone could try, or what could go wrong | What stops it | Where |
|---|---|---|
| Send us a harmful change on GitHub | `main` takes a change only through a pull request with green checks. Those checks can only read the code and hold no secrets. | [deploy-flow.md](./deploy-flow.md), `.github/workflows/checks.yml` |
| Take over a GitHub action that our checks use | Every action is fixed to one exact version by its id. | `.github/workflows/` |
| Slip a changed library into the app or the server | Every library is locked to an exact version with a fingerprint, and the checks install only those. | `mobile/package-lock.json`, `backend/package-lock.json` |
| Publish a harmful new version of a library we use | A new version must be 3 days old before npm installs it, and the checks turn red when a change brings in a library with a known serious hole. | the `.npmrc` files, `.github/scripts/library-check.mjs`, [maintenance.md](./maintenance.md) |
| Steal an AWS key from GitHub | No AWS key is kept there. The deploy gets a pass of at most one hour, only for our repository, our deploy workflow and `main`. | `infra/lib/stacks/pipeline-stack.ts`, `.github/workflows/deploy-backend.yml` |
| Save a password in the public code by mistake | Git ignores the settings files on our computers, and GitHub stops the kinds of keys it knows. | `mobile/.gitignore`, `backend/.gitignore`, [deploy-flow.md](./deploy-flow.md) |
| Build an app that talks to the wrong server | The build stops when the address or the sign-in belongs to another environment. | `mobile/app.config.ts` |
