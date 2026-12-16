# Testing the API

**In plain words:** we check the server in steps, like the app does. Fast checks run on every change; tests of the whole server against a real practice database run before every pull request, and again on GitHub. A change is not finished until its checks pass. The app's side is in [mobile testing](../../mobile/docs/testing.md).

## The layers of checking

| Layer | What it catches | Command | State |
|---|---|---|---|
| Types, code rules, format | Wrong types, risky code patterns, untidy files | `npm run check` (also runs the next row) | Built |
| Unit tests (Vitest) | Wrong answers in one piece: settings, input checks, permission rules, paging, the date cursor, the UAE date, names | `npm test` | Built: 63 tests |
| Whole-server tests | The real server and addresses on a real database: who sees what, who may change what, what is refused | `npm run test:e2e` (needs `npm run db:up`) | Built: 102 tests (rate limits and security headers, sign-in, horses, race entries, updates, wins, race days, notifications, phones, the team, accounts and admin tools, the admin record, health) |
| Database rules | The database itself refuses bad data, even if a bug gets past the server: limits, one like per person, a trainer's own horses only, the same race once per horse and day, the admin record locked, the app's people kept in the `app` schema | Part of `npm run test:e2e` (`test/database.e2e-spec.ts`) | Built: 16 tests |
| Automatic check on GitHub | All of the above, plus the build, on every pull request and every push to `main`, with its own throwaway database | Runs by itself (`.github/workflows/backend-check.yml`) | Built |
| Security review | Holes in sign-in, data and key changes | `/security-review` | Before merging those changes |

## When each check runs

1. **Every change:** `npm run check` passes. New or changed logic has its unit tests in the same change.
2. **Before a pull request:** `npm run test:e2e` passes, and `npm run build` works.
3. **Before merging:** the Backend check on GitHub is green. Sign-in, data and key changes also pass `/security-review`.

## What every feature must test

- **The happy path:** the right person gets the right answer.
- **Someone else's item:** another person's id answers "not found" (OWASP API1, [security.md](./security.md)).
- **The wrong role:** a member calling a trainer or admin action is refused.
- **Bad input:** missing, too long, wrong type, and `null` are refused with a plain message.
- **Duplicates:** a second like or a repeated entry answers "already exists" (409).
- **Errors stay safe:** a failure never shows database or code details.

## Where tests live

- Unit tests sit beside the code they check: `src/health/health.controller.spec.ts` checks `health.controller.ts`. The database is replaced by a stand-in, so they run in under a second.
- Whole-server tests live in `test/` and end in `.e2e-spec.ts`. Each run makes its own empty database (`alr_e2e`) from the migration files, runs the files one after another, and removes it at the end (`test/support/global-setup.ts`), so the practice data is never touched.
- Sign-in in tests: a stand-in for Cognito takes the account id as the pass (`test/support/test-app.ts`). Everything after it (loading the member, roles, permissions) is the real code, and one test checks that the real server refuses a pass Cognito did not sign. The Cognito pass check itself is tested in `src/auth/token-verifier.spec.ts` with keys made in the test (wrong pool, other app, ID pass, run out, changed, forged, unsigned, Cognito down), so no test calls AWS.
- Inviting in tests: a stand-in for Cognito's account list (`test/support/fake-member-accounts.ts`) replaces the real one in every whole-server test, and can be told to fail sending the email. The real Cognito calls are checked in `src/profiles/member-accounts.spec.ts` with a stand-in client, so no test makes an AWS account or sends an email.
- Each test file makes its own fake people and horses with `seedStable(db, '<tag>')` (`test/support/seed.ts`).
- Database rule tests run each case inside a transaction that is undone at the end, so they never leave data behind. A new limit in `src/database/schema/` gets its test there in the same change.
- Tests never use deployed data or deployed keys.
