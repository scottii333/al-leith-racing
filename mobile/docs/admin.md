# Admin tools (system admin only)

**In plain words:** the system admin runs the accounts. Only they can invite someone, correct a member's name, change a member's role or remove a member's access, and every one of those changes goes in the admin record, which nobody can edit or delete. The admin does not add horses or races: trainers add their own. The owner chose this on 2026-12-05; the designs are on page "5. System admin" of the design canvas (https://claude.ai/artifact/T9q72H8x9QbG1yrc373ubE).

**State (2026-12-15):** the screens are built and every check runs on the phone. **Invite works with our server since 2026-12-15** ([decision 0060](./decisions/0060-invite-members-through-our-server.md)): Send shows the email once more to confirm, then our server has Cognito make the account and email the invite, and the screen says how it went. **Correct name saves to our server since 2026-12-16** (`PATCH /members/<id>/name`): Save sends the tidy name, closes the sheet, and the Members list and the member's page load again with the new name. A name that did not change is not sent. **The other saves still need connecting**: their addresses are built in `backend/` (change a role, remove access, the admin record, bringing back a hidden item; 2026-12-08), but until each is connected its Save (and Remove access) says "Not available yet. Nothing was changed." **The Members list and each member's page read our server since 2026-12-15** (`GET /members` and `GET /members/<id>`, issue #156): every account, owners included, with its full name, email and role. A new invite shows in the list as soon as it is sent. Accounts with the server's `user` role (no access, never made by Invite) are left out of the list. Invited and Active are not shown yet, because our server does not mark an account active at its first sign-in (issue #194); a removed account says "Removed". The admin record is not read yet either: our server writes it, and the screen says "Entries are not shown here yet."

## Where it is

Account (the admin's Settings) › **Admin**, two rows at the top. Nobody else sees them, and anyone else who follows a link to an admin page sees "This account was not found." The server refuses these actions to anyone but the admin as well (rule R14); the app is never trusted.

| Screen | What it does |
|---|---|
| **Members** | Every account on our server, in three groups: System admin, Owners, Trainers. Initials (accounts have no photo yet, issue #199), full name, role, and "Removed" on a removed account. Search by name or email, show All, Trainers or Owners, A to Z. **+ Invite** beside the count. Row shapes shimmer while it loads, "Try again" if it cannot, pull down to refresh |
| **A member's page** | Opened by the account's id from our server. Initials, role and email. **Name** opens Correct name. **Role** opens Change role. **Remove access** asks first: "Remove Karl Burke's access?" The admin's own page (matched by the signed-in account's id), another admin's page and a removed account show the name read only and have no Role or Remove access, because our server refuses all three changes there; the admin's own page says "You cannot change your own name, role or access." A link straight to Correct name or Change role for one of them shows "This account was not found." A made-up id, or one our server would refuse, shows the same. No link to the public Team page: an account is not a Team page trainer (decision 0063). An unknown id shows "This account was not found." |
| **Invite a member** (sheet) | Full name, email and role (Trainer or Al Leith Racing Member), for every account alike (rule R2). An account stands on its own, not linked to the public Team page (owner's choice 2026-12-15, [decision 0063](./decisions/0063-public-content-and-app-accounts-apart.md)). A new system admin is not made in the app. Since 2026-12-15 an invited trainer signs in with that account (issue #200) |
| **Correct name** (sheet) | One box, Full name. Initials are refused with "Please write the full name, not initials." Save shows a spinner while our server saves. Saved: the sheet closes, a short "Name saved" toast slides down at the top ([decision 0071](./decisions/0071-saved-toast.md)), and the page shows the new name. Not saved: one line above the box says why, in the same words as Add a horse (the shared save problem line), the typed name stays, and the line goes away as soon as the name is edited. An account that is gone says "This account was not found." on that line. Members cannot change their own name (rule R13), and the admin cannot correct their own, another admin's or a removed account's name |
| **Change role** (sheet) | Trainer or Al Leith Racing Member. One line: "Starts the next time Karl Burke opens the app." |
| **Reports** (since 2026-12-17) | Reports from owners and trainers: Open first, then Closed, with a red number of open ones on the row. A report's page shows what it is about, the reason, the explanation, who reported it and when. An open report has Remove update or comment, Remove access (asked first) and No action; the other open reports about the same thing close with it. A closed one shows what was done and by whom. A new-report notification opens that report ([decision 0075](./decisions/0075-reports.md)). |
| **Admin record** | One line on what it holds ("Every invite, name, role and removal: who, when and what. Nobody can edit or delete it."). Our server writes it; the app does not read it yet |

## The checks (on the phone, and again on the server)

- **Full name:** letters in any alphabet, spaces, hyphens and apostrophes; at most 80 characters; no one-letter words and no dots, so initials cannot be saved (facts rule: full names, never initials).
- **Email:** an address with one @ and a dot after it, at most 128 characters (Cognito's limit; our server checks the same).
- **Role:** Trainer or Al Leith Racing Member. A trainer account needs no place on the Team page: their horses, races and updates belong to the account (decision 0063).

Code: `src/features/admin/member-input.ts` (tests next to it), the list's rules (filter, sections, own account, what a page shows) in `src/features/admin/member-list.ts`, reading our server's answer in `src/lib/api/members.ts` (every row is checked; a bad row is left out, a made-up id is never sent), and `isSystemAdmin` in `src/lib/session.ts`. The saved list is labelled with the admin's own account and wiped at sign-out ([decision 0067](./decisions/0067-server-data-tanstack-query.md)).

- **Checked (2026-12-17), reporting a comment:** Maestro `.maestro/report-comment.yaml` passes on the iPhone simulator: the owner writes a comment and sees no Report on it, the trainer reports it (an alert says "Report sent"), and the system admin removes it from the report page ("Comment removed"). **Not checked yet:** Android, Arabic, and an owner reporting someone else's comment.
- **Checked (2026-12-17), reporting and closing:** Maestro `.maestro/reports.yaml` passes on the iPhone simulator: an owner reports Karl Burke's account (a reason is required, and words for "Something else"), then the system admin opens the report in Account › Reports and closes it with No action. It runs again and again, as each run closes its own report. **Not checked yet:** Remove update, Remove content and Remove access on a phone, Android, and Arabic.

## Flow

```mermaid
flowchart LR
  account["Account (admin) = Settings"] -->|"Admin › Members"| members["Members"]
  members -->|"opens"| list["Our API, GET /members (built, connected): every account, A to Z"]
  member -->|"opens"| one["Our API, GET /members/id (built, connected): one account, or not found"]
  account -->|"Admin › Admin record"| record["Admin record (built; the app does not read the server's entries yet)"]
  members -->|"+ Invite"| invite["Invite a member"]
  members -->|"a person"| member["A member's page"]
  member -->|"Name"| name["Correct name"]
  member -->|"Role"| role["Change role"]
  member -->|"Remove access"| confirm{"Remove access? (asked first)"}
  invite -->|"Send"| ask{"Send an invite to this email? (asked first)"}
  ask -->|"Send"| invited["Our API, POST /members (built, connected): checks the admin, Cognito makes the account, saves, writes the admin record, Cognito emails the invite"]
  invited -->|"answer"| said["Invite sent, or why not: email taken, signed out, refused, no internet, not available"]
  invited -.->|"then"| list
  name -->|"Save"| renamed["Our API, PATCH /members/id/name (built, connected): checks the admin and the account, saves, writes the admin record"]
  renamed -->|"answer"| nameSaid["Saved: sheet closes, 'Name saved' toast at the top. Not saved: one line in the sheet says why (refused, signed out, no internet, not available, not found)"]
  renamed -.->|"then"| list
  role -->|"Save"| api["Our API (built, app not connected)"]
  confirm -->|"Remove access"| api
  api -.->|"until connected"| notice["'Not available yet' message; nothing changes"]
```

## How it was checked

- **2026-12-05:** `npm run check` passes (new `member-input.test.ts`, `member-list.test.ts`, `isSystemAdmin` and link tests). iPhone 18 Pro simulator, English, light and dark, signed in as the practice admin: Maestro `.maestro/admin.yaml` passes (Members, search, a member's page, Correct name refusing "K Burke", Change role, Remove access asking first, Invite refusing empty boxes, Admin record). **Not checked yet:** Arabic, iPad and Android; they are in the full device check before release.
- **2026-12-15 (Invite through our server, PR #197):** `npm run check` passes, with tests for asking first (Cancel or dismissing sends nothing; Send sends the tidy details; the sheet closes only after "Invite sent"; a failure says why and stays). On the owner's iPhone with the development server, signed in as the system admin: inviting Karl Burke as a trainer said "This trainer is not on our server's team list yet. Nothing was sent.", which is right while the practice database has no trainers, and Cognito still held only the admin. **Still to do:** the owner invites a real Al Leith Racing Member (Khadija) and finds the email.
- **2026-12-15 (Invite without the Team page, PR #219):** `npm run check` passes (505 tests): Invite and Change role show no trainer list, the app sends only role, full name and email, and a refused invite says the email already has an account. Seen on the iPhone 17 Pro Max simulator as the system admin, in English (light and dark) and Arabic: Invite asks only full name, email and role, empty boxes are refused with a clear message, and Change role shows only the two roles. **Still to do:** larger text and Android, and Maestro `admin.yaml` (it signs in with the old practice accounts until the flows move to Cognito).
- **2026-12-15 (shorter words):** `npm run check` passes (690 tests). The Admin rows on Account have no second line, Correct name and Invite have no notes below the boxes, and the other notes and invite messages are one short line each. **Still to do:** see the screens on the phone, signed in as the system admin.
- **2026-12-15 (Members from our server, issue #156):** `npm run check` passes, with tests for reading the server's answer (`src/lib/api/members.test.ts`: bad rows left out, the "user" role left out, a made-up id never sent, an unknown id is "not found", the list labelled with the admin's own account), the list's rules (`src/features/admin/member-list.test.ts`: owners listed, A to Z, search by name or email, own account by id, no Role or Remove access for the admin, another admin or a removed account) and the refresh after an invite (`src/lib/api/invite-member.test.ts`, `src/features/admin/send-invite.test.ts`). **Still to do:** the owner signs in as the system admin and sees the three development accounts (System admin, Khadija under Owners, Karl Burke under Trainers), opens each page, and invites someone to see the list refresh.
- **2026-12-16 (Correct name saves to our server):** `npm run check` passes (742 tests), with tests for the call (`src/lib/api/rename-member.test.ts`: only the new full name is sent, as a change to that account, and each server answer becomes one result), the sheet's save (`src/features/admin/save-name.test.ts`: the tidy name is sent, an unchanged name is not sent and shows no toast, each failure comes back so the sheet can say why) and the API client sending a change (`src/lib/api/client.test.ts`). A failed save uses the shared save problem line, like Add a horse and Add a race, not a pop-up. **Still to do:** the owner signs in as the system admin on the phone, corrects Karl Burke's name, sees it in the Members list and on his page, then sets it back; Android and Arabic.
