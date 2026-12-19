# Testing the API

**In plain words:** we check the server in steps, like the app does. Fast checks run on every change; tests of the whole server against a real practice database run before every pull request, and again on GitHub. A change is not finished until its checks pass. The app's side is in [mobile testing](../../mobile/docs/testing.md).

## The layers of checking

| Layer | What it catches | Command | State |
|---|---|---|---|
| Types, code rules, format | Wrong types, risky code patterns, untidy files | `npm run check` (also runs the next row) | Built |
| Unit tests (Vitest) | Wrong answers in one piece: settings, input checks (a horse's breed list and details included), permission rules, paging, the date cursor, the "Liked by" cursor, the UAE date, names, video links, reports and closing them, the community rules (and which addresses need them, in every controller), what the admin record sends, that an unexpected database error is logged without its values while any other error is logged as before, a trainer's wins (their input checks, who may write, the answers to a double or a full horse), the photos of a horse and a member (the allowed types and sizes, the shape of a file name, whose folder it must be in, the checks that a file arrived, and the link made for viewing) and removing a horse (who may, what the removal and the restore write, and that every query for horses, races, updates, notifications and reports asks that the horse is not removed, read from the SQL a stand-in for the database records) | `npm test` | Built: 309 tests |
| Whole-server tests | The real server and addresses on a real database: who sees what, who may change what, what is refused | `npm run test:e2e` (needs `npm run db:up`) | Built: 412 tests, the database rules below included (the admin's team addresses: every address for the system admin, 403 for an owner and a trainer, 401 signed out, 404 for an unknown or malformed id, adding with every limit and refusal, the name, version and order conflicts, hiding and bringing back with the places closing up, the order of a country, a trainer's horses, the photo steps, the 200-trainer limit, the 429 limit, and the admin record holding field names only; the public content's rules: a trainer's words, photo folder and place, a public horse's name, a win's pairs, figures and two photos, one row of stable figures, the version and time moving by themselves, the admin record's new action words; the first public content made from the app's lists, added once, kept when run again and set back only on request; the photo of a horse and of a member: who gets an upload link and who is refused, the file checks, replacing and taking away, the old file left in storage, the community rules and the rate limit, and the photo link in every answer that shows a person or a horse; a trainer's wins of a horse: who adds, edits, removes and reads, the Record paged newest first, nothing leaking to the public Wins, the name rule, hide and restore, the 200 limit, the community rules and the rate limit; rate limits and security headers, sign-in, horses (adding, reading and editing, a horse with wins keeping its name; breed, colour, sire and dam (set, trimmed, cleared, refused outside their limits); removing and bringing back: who may, what a removal hides everywhere and a restore brings back, nothing sent, the same name added again), race entries (adding, reading, editing and removing), updates (comments: adding, editing and removing; replies: one level, listing, counts, removal and restore with the comment, the notice to the writer, reports;  who liked; whether I have seen each update; the number of unseen updates), wins, race days, notifications, phones, the team, trainer accounts, accounts and admin tools, the community rules (agreeing, and comments, races and horses refused until a member agrees), the admin record, health, the development test updates, reports and the admin's list and closing of reports, and an unexpected database error never writing its values to the log) |
| Database rules | The database itself refuses bad data, even if a bug gets past the server: limits, one like per person, a trainer's own horses only, the same race once per horse and day, the admin record locked and taking only known actions, a horse's breed kept to its list and its colour, sire and dam trimmed within their limits, a removed horse not counting for a name or link, a trainer's win kept inside its limits, once per horse and race, and at most 200 per horse (a counting trigger), the app's people kept in the `app` schema, each report pointing at one thing with one open report per person, an agreement to the community rules always having both its time and a real version, a reply only to a top-level comment of the same update, a horse's and a member's photo kept inside their own folder and to a photo ending, words saved without spaces around them (member, horse, trainer and race names), no control characters in a member's name, no times or divide sign in a horse's name, a rating band written low to high, and no win before 1900 | Part of `npm run test:e2e` (`test/database.e2e-spec.ts`) | Built: 27 tests |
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

- Unit tests sit beside the code they check: `src/health/health.controller.spec.ts` checks `health.controller.ts`. The database is replaced by a stand-in, so they run in under a second. Where a rule is a condition inside a query (a removed horse is hidden), `test/support/recording-database.ts` is a stand-in that keeps each statement a repository sends and answers what the test says, so the test reads the SQL; the whole-server tests then run the same queries on a real database.
- Whole-server tests live in `test/` and end in `.e2e-spec.ts`. Each run makes its own empty database (`alr_e2e`) from the migration files, runs the files one after another, and removes it at the end (`test/support/global-setup.ts`), so the practice data is never touched. Two runs at the same time (two agents or two terminals) must pick different names: `TEST_DATABASE=alr_e2e_two npm run test:e2e`.
- Sign-in in tests: a stand-in for Cognito takes the account id as the pass (`test/support/test-app.ts`). Everything after it (loading the member, roles, permissions) is the real code, and one test checks that the real server refuses a pass Cognito did not sign. The Cognito pass check itself is tested in `src/auth/token-verifier.spec.ts` with keys made in the test (wrong pool, other app, ID pass, run out, changed, forged, unsigned, Cognito down), so no test calls AWS.
- Inviting in tests: a stand-in for Cognito's account list (`test/support/fake-member-accounts.ts`) replaces the real one in every whole-server test, and can be told to fail sending the email. The real Cognito calls are checked in `src/profiles/member-accounts.spec.ts` with a stand-in client, so no test makes an AWS account or sends an email.
- Each test file makes its own fake people and horses with `seedStable(db, '<tag>')` (`test/support/seed.ts`). The test database is shared by the files, so a test of something sent to every system admin (a new report) compares against every admin in it, not only its own file's.
- Database rule tests run each case inside a transaction that is undone at the end, so they never leave data behind. A new limit in `src/database/schema/` gets its test there in the same change. `test/support/seed.ts` also makes one public horse (`publicHorse`) for tests of wins, and gives each file's team trainers the next free place in their country.
- The public horses' admin addresses (`test/content-horses.e2e-spec.ts`, `src/content/horses/content-horses.schemas.spec.ts`): every address per role (admin 2xx, owner and trainer 403, signed out 401), every limit and refused character, the version conflict, name and cap conflicts, hide refused while a win uses the horse, the admin record's lines without any words, and the 20-a-minute limit. A write is limited per account, so the file rotates across several seeded admin accounts.
- Tests never use deployed data or deployed keys.

## Test updates for development

**In plain words:** the practice database starts with no trainer updates, so the feed, likes, comments and "Seen by" have nothing to show. One command fills it with fake ones. Real posting waits for file storage (S3).

`npm run build`, then `npm run db:seed:dev`. It adds, for the development trainer account Karl Burke:

- 6 updates on his horse, each with one finished video (one per free Mixkit sample clip the app already uses). If he has no horse, it first adds one called "Test Horse", linked to him the same way `POST /horses` does.
- On those updates, from every owner and admin account: a view on each, a like on every other one, and the comment "Test comment." on the first two. Trainers' views are never recorded ("Seen by" counts only owners and the admin, R5).

The videos are stored as `sample:<clip>.mp4` and `sample:<clip>.jpg`, not real file names, so the server can tell a test clip from a real upload. When the feed is read, the server turns them into the clip's Mixkit play link and still (`src/updates/sample-clips.ts`, the one list of these clips), except in production, where they get no link at all (`src/updates/video-links.ts`).

- **Fake data only.** No real horse, race or result is invented; updates have no text, only a video (R4).
- **Safe to run again.** Each clip is used once, so a second run adds nothing (it says "Nothing added").
- **Never on a deployed database.** It refuses before connecting unless `NODE_ENV` is `development` and the database address is this computer (`localhost`, `127.0.0.1` or `::1`). The refusal never shows the address or its password.
- Checked in `src/updates/dev-test-updates.safety.spec.ts` (the refusals) and `test/dev-test-updates.e2e-spec.ts` (what it adds, nothing twice, the test horse).
