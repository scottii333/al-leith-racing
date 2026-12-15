# Admin tools (system admin only)

**In plain words:** the system admin runs the accounts. Only they can invite someone, correct a member's name, change a member's role or remove a member's access, and every one of those changes goes in the admin record, which nobody can edit or delete. The admin does not add horses or races: trainers add their own. The owner chose this on 2026-12-05; the designs are on page "5. System admin" of the design canvas (https://claude.ai/artifact/T9q72H8x9QbG1yrc373ubE).

**State (2026-12-15):** the screens are built and every check runs on the phone. **Invite works with our server since 2026-12-15** ([decision 0060](./decisions/0060-invite-members-through-our-server.md)): Send shows the email once more to confirm, then our server has Cognito make the account and email the invite, and the screen says how it went. **The other saves still need connecting**: their addresses are built in `backend/` (list, correct a name, change a role, remove access, the admin record, bringing back a hidden item; 2026-12-08), but until each is connected its Save (and Remove access) says "Not available yet. Nothing was changed." The Members list shows the signed-in admin and the 14 trainers on the team; our server already lists every account, but the app does not read that list yet, so owners are not shown ("Owners are not listed here yet."). The same goes for the admin record: our server writes it, and the screen says "Entries are not shown here yet."

## Where it is

Account (the admin's Settings) › **Admin**, two rows at the top. Nobody else sees them, and anyone else who follows a link to an admin page sees "This account was not found." The server refuses these actions to anyone but the admin as well (rule R14); the app is never trusted.

| Screen | What it does |
|---|---|
| **Members** | Every account with photo, role and "Active". Search by name, show All, Trainers or Owners, A to Z. **+ Invite** beside the count |
| **A member's page** | Photo, role and status. **Name** opens Correct name. **Role** opens Change role. A trainer's page opens the trainer's profile. **Remove access** asks first: "Remove Karl Burke's access?" The admin's own page has no Role or Remove access, so the admin cannot lock themselves out |
| **Invite a member** (sheet) | Full name, email and role (Trainer or Al Leith Racing Member), for every account alike (rule R2). An account stands on its own, not linked to the public Team page (owner's choice 2026-12-15, [decision 0063](./decisions/0063-public-content-and-app-accounts-apart.md)). A new system admin is not made in the app. Since 2026-12-15 an invited trainer signs in with that account (issue #200) |
| **Correct name** (sheet) | One box, Full name. Initials are refused with "Please write the full name, not initials." Members cannot change their own name (rule R13) |
| **Change role** (sheet) | Trainer or Al Leith Racing Member. One line: "Starts the next time Karl Burke opens the app." |
| **Admin record** | One line on what it holds ("Every invite, name, role and removal: who, when and what. Nobody can edit or delete it."). Our server writes it; the app does not read it yet |

## The checks (on the phone, and again on the server)

- **Full name:** letters in any alphabet, spaces, hyphens and apostrophes; at most 80 characters; no one-letter words and no dots, so initials cannot be saved (facts rule: full names, never initials).
- **Email:** an address with one @ and a dot after it, at most 128 characters (Cognito's limit; our server checks the same).
- **Role:** Trainer or Al Leith Racing Member. A trainer account needs no place on the Team page: their horses, races and updates belong to the account (decision 0063).

Code: `src/features/admin/member-input.ts` (tests next to it), the list in `src/features/admin/member-list.ts`, and `isSystemAdmin` in `src/lib/session.ts`.

## Flow

```mermaid
flowchart LR
  account["Account (admin) = Settings"] -->|"Admin › Members"| members["Members"]
  account -->|"Admin › Admin record"| record["Admin record (built; the app does not read the server's entries yet)"]
  members -->|"+ Invite"| invite["Invite a member"]
  members -->|"a person"| member["A member's page"]
  member -->|"Name"| name["Correct name"]
  member -->|"Role"| role["Change role"]
  member -->|"Remove access"| confirm{"Remove access? (asked first)"}
  member -->|"a trainer"| profile["Trainer's profile"]
  invite -->|"Send"| ask{"Send an invite to this email? (asked first)"}
  ask -->|"Send"| invited["Our API, POST /members (built, connected): checks the admin, Cognito makes the account, saves, writes the admin record, Cognito emails the invite"]
  invited -->|"answer"| said["Invite sent, or why not: email taken, signed out, refused, no internet, not available"]
  name -->|"Save"| api["Our API (built, app not connected)"]
  role -->|"Save"| api
  confirm -->|"Remove access"| api
  api -.->|"until connected"| notice["'Not available yet' message; nothing changes"]
```

## How it was checked

- **2026-12-05:** `npm run check` passes (new `member-input.test.ts`, `member-list.test.ts`, `isSystemAdmin` and link tests). iPhone 18 Pro simulator, English, light and dark, signed in as the practice admin: Maestro `.maestro/admin.yaml` passes (Members, search, a member's page, Correct name refusing "K Burke", Change role, Remove access asking first, Invite refusing empty boxes, Admin record). **Not checked yet:** Arabic, iPad and Android; they are in the full device check before release.
- **2026-12-15 (Invite through our server, PR #197):** `npm run check` passes, with tests for asking first (Cancel or dismissing sends nothing; Send sends the tidy details; the sheet closes only after "Invite sent"; a failure says why and stays). On the owner's iPhone with the development server, signed in as the system admin: inviting Karl Burke as a trainer said "This trainer is not on our server's team list yet. Nothing was sent.", which is right while the practice database has no trainers, and Cognito still held only the admin. **Still to do:** the owner invites a real Al Leith Racing Member (Khadija) and finds the email.
- **2026-12-15 (Invite without the Team page, PR #219):** `npm run check` passes (505 tests): Invite and Change role show no trainer list, the app sends only role, full name and email, and a refused invite says the email already has an account. Seen on the iPhone 17 Pro Max simulator as the system admin, in English (light and dark) and Arabic: Invite asks only full name, email and role, empty boxes are refused with a clear message, and Change role shows only the two roles. **Still to do:** larger text and Android, and Maestro `admin.yaml` (it signs in with the old practice accounts until the flows move to Cognito).
- **2026-12-15 (shorter words):** `npm run check` passes (690 tests). The Admin rows on Account have no second line, Correct name and Invite have no notes below the boxes, and the other notes and invite messages are one short line each. **Still to do:** see the screens on the phone, signed in as the system admin.
