# 0120 — The app is tested on the server's own answers

**State:** Accepted (owner, 2026-12-24)   **Date:** 2026-12-24   **Related:** [0004](./0004-testing.md) (how we test), [0049](./0049-nestjs-api-setup.md) (our API)

**In plain words:** the app and the server are two separate programs that must agree on every word they exchange. Until now nothing failed when one side changed a word and the other did not. Now the server's tests save what the server really answers, and the app's tests read those same files, so a change on one side only turns a check red.

## What we decided

- **One folder both sides read:** `backend/samples/`, one file per area (updates, horses, races...). Each entry is one exchange: what was asked, with the body, and what the server answered.
- **The server writes them.** The tests in `backend/test/samples/` start the real server on an empty practice database of its own, send what the app sends, and compare every answer with the saved file. All of it is made up: no real person, no real link.
- **The same every time.** The server's clock stands still, the test people have fixed ids, and ids and times the server makes are numbered in the order they appear. So a file changes only when an answer changes.
- **The app reads them.** The tests in `mobile/src/lib/api/samples/` give the saved answers to the app's own readers and compare every box. The same tests make the app send its own requests and check that the address and the body are exactly the ones the server accepted.
- **Codes and lists too.** `refusals.json` holds one real refusal for each code the app looks for, such as `name_taken`. `choices.json` holds the server's own lists, such as the roles and the feelings.
- **Both checks start.** A change in `backend/samples/` starts the Mobile check as well as the Backend check ([0119](./0119-one-check-before-a-merge.md)).
- **Nothing is left out in silence.** A server test fails when an address has no sample and no written reason. An app test fails when it does not use a sample of its file, and another when no test reads a file at all.

What to do when one of these tests fails: [the server's side](../../../backend/docs/testing.md#samples-for-the-app) and [the app's side](../testing.md#testing-the-app-on-the-servers-own-answers).

## Pros (what we gain)

- A changed answer is caught before a merge, not by a member with an empty screen. The first run found one: a report about an update with no horse was missing from the admin's list.
- The samples come from the real server, so they cannot be wrong the way an example typed by hand can.
- A pull request shows a changed answer as a changed line in a file.
- No new package, and the app's readers stay as they are.

## Cons and risks (what it costs)

- A change to an answer is now three steps: the server, the samples, the app's reader.
- About half a minute more in the server's full tests.
- A sample shows one case, not every case. Each area has one full row and one nearly empty row, because empty boxes are where readers break.
- When the server ignores a box it does not know, the test notices only if the answer shows that box.
- Phones in use keep an older app. These tests compare today's app with today's server, so an answer an older app needs must still not be removed.

## Other options we turned down, and why

- **Make the app's readers from the server's own description (OpenAPI):** needs a new package and rewrites about 57 readers. The server describes what it takes, but not yet what it answers.
- **One shared package of types:** types vanish when the app runs, so they do not check a real answer, and the two projects would have to be built together.
- **A contract tool such as [Pact](https://docs.pact.io):** made for teams that release apart and need a server in between. We have one repository.
- **Run the app's tests against a running server:** slow, and the app's check would need a database.

## Reconsider when

The server describes its answers as fully as what it takes, or a third program (the website) reads the same answers: it can use the same folder.
