# Database plan (tables, who may touch them, where data flows)

**In plain words:** this page shows the database the AWS backend will have: every table, how the tables link, who may read or change each one, and where data travels between the phone and AWS. It is the plan to agree on **before** anything is built.

**State:** Plan agreed (owner's decisions 2026-12-08, section 8). **The first 17 tables were built on 2026-12-08** (22 today) in `backend/` as Drizzle migration files, with a test for each rule ([decision 0049](./decisions/0049-nestjs-api-setup.md), [backend architecture](../../backend/docs/architecture.md)). Addresses built for every table the app uses: horses, race entries, updates, wins, the race calendar, notifications, phones, the team, accounts with the admin's tools, and the admin record (inviting through Cognito since 2026-12-15); sending push is built (2026-12-22, decision 0112); live updates (AppSync Events) are not built. The public facts are in the database and served by `GET /content` (2026-12-20). Deployed to Preview on AWS; production is not set up yet ([decision 0035](./decisions/0035-aws-only.md)). Generating the table diagrams **from the migration files**, to replace the hand-written ones below, is still to do ([spec.md](./spec.md), section 1).

**As pages to view** (in "Al Leith Racing: how the system works", for the owner and developers only): [the database as built, with its data flows](https://claude.ai/artifact/4XnfXRuhFEHPHY5BU2nFPy#database) and [this first plan](https://claude.ai/artifact/4XnfXRuhFEHPHY5BU2nFPy#database-plan).

## 1. What goes where

| Data | Where | Not in our database because |
|---|---|---|
| Passwords | Amazon Cognito | Cognito keeps them safely; our database never sees one |
| Videos and photos | Private Amazon S3 | Big files belong in file storage; the database keeps only each file's name (`*_key`) |
| The sign-in pass | The phone's secure storage | It belongs to that phone only ([sign-in.md](./sign-in.md)) |
| Face ID choice, language, light or dark | The phone | They are the person's phone settings |
| Everything else (people, horses, wins, races, updates, likes, comments, views, notifications, reports) | **One PostgreSQL database on Amazon RDS** | — |

There are three separate copies of the database: development (fake data), preview and production (live). They never share data or keys ([environments.md](./environments.md)).

## 2. The tables

23 tables in four groups. "One row is" says what a single line in the table means. The 15 tables of the app's people (accounts and everything they do in the app) live in the `app` schema; the public-content tables (`trainers`, `horses`, `trainer_horses`, `wins`, `win_trainers`, `stable_facts`, `race_days`, `race_day_races`) live in the `content` schema since 2026-12-20 (decisions 0063 and 0092; section 8 below). In the table below a table named `horses` is the app's own unless it says public. The two horse tables are different tables: `app.horses` (a trainer's horse) and `content.horses` (a horse in a public win or on the Team page).

| Group | Table | One row is | Rules it holds |
|---|---|---|---|
| People | `profiles` | One account: a full name, an email and a role | R2: a known role, and no link to the public Team page (decision 0063). R13: the name is set by Al Leith Racing; only the admin corrects it. R23: when the member agreed to the community rules and which version, always both or neither (decision 0076). One photo of their own, kept in their own folder in S3 (decision 0089). R38: `is_review` marks an account made for the stores' reviewers; it is set at the invite, never on a system admin, and the database refuses every later change of it (decision 0125). `deleted_at` is set when the member deletes their own account (R21, decision 0097): the row stays, empty (name "Deleted account", an email and sign-in id made from its own number, status removed, no photo), because the admin record points at it; the database refuses a deleted account that is not also removed |
| People | `daily_uploads` | How many files, and how much, one member asked to send today | At most 200 files and 5 GB in a UAE day ([decision 0051](./decisions/0051-api-protection.md)); one row for each member, started again each day, so it never grows. Erased with the account |
| Content | `trainers` | One trainer on the public Team page (never an account), with the Arabic spelling of the name, a short bio and photo description in both languages, one photo kept in its own folder, and hiding (`deleted_at`) | Place in the country from 1 without gaps (`position`, unique among shown trainers of a country); a name once among shown trainers, whatever the capitals; a link never twice, hidden rows included; a photo needs its description. `version` and `updated_at` move by themselves on every change (a trigger), so a save can say "only if still version N" |
| Content | `horses` (public) | One horse shown in public, for the wins and the trainers' lists: name and country bred | R9 letters; a name once among shown horses; a link never twice. Not the app's horse: a trainer renaming or removing theirs never changes a public win (issue #221) |
| Content | `trainer_horses` | One horse in a trainer's list on the Team page, in order | A horse once in a list, a place once |
| Content | `stable_facts` | The stable's headline figures (one row only) and the date they are right to | None negative; a second row is refused |
| Stable | `horses` | One horse | R9: name of letters only, unique in the stable, removed horses aside (planned: unique for each trainer, decision 0081). R38: `is_review` always equals the mark of the trainer who added it (the database checks it), so the stable and the review accounts each have their own names (decision 0125). A horse with a win in its trainer's own Record keeps its name: only the system admin changes it. Public wins no longer count (they point at the public horse). A trainer can also give a horse a breed from a short list, a colour, a sire and a dam, all optional and checked by the database too ([decision 0087](./decisions/0087-horse-details.md)), and one photo, kept in the horse's own folder in S3 ([decision 0089](./decisions/0089-horse-and-profile-photos.md)). A trainer removes the horse they added: it is hidden (`deleted_at`), with its races, updates and notifications, and the system admin can bring it back (decision 0077) |
| Stable | `horse_trainers` | One trainer's account having one horse | A horse can have more than one trainer |
| Content | `wins` | One win (public), pointing at a public horse | R15: facts only, every word in English and Arabic (R16: the optional pairs, such as margin, going, distance and jockey, are both or neither). A race report may be empty (the race record had none). Optional odds as written (`12/1`). Figures in range (field 2 to 40, prize 0 to 2,000,000,000, photo focus 0 to 100), a date from 2000, no word starting or ending with a space, and the same horse, day and race name only once among shown wins. Two photos, each in its own folder and each with its description. A link never twice, hidden rows included |
| Content | `win_trainers` | One trainer credited with one win | — |
| Stable | `horse_wins` | One win in a trainer's own record of a horse (never public) | R28: race name, racecourse, country, a date from 1900 (not in the future, checked by our API) and optional level, jockey, distance (800 to 7,200 m), time, margin, odds, field (2 to 40), surface, prize and report, each checked by the database too. A horse wins a race once; at most 200 wins for a horse, counted by a trigger ([decision 0088](./decisions/0088-trainer-wins.md)) |
| Stable | `race_entries` | A trainer's horse in an upcoming race | R7: name, racecourse and a date not in the past; time and distance checked; the same horse in the same race (same day, same name, whatever the capitals) only once, removed races aside |
| Content | `race_days`, `race_day_races` | The UAE racing calendar: one meeting, and one race in it | — |
| Updates | `updates` | One update by a trainer: optional horse, words (at most 2,200 characters) and one of eight feelings | R4: only trainers post; with a horse it must be one they train (decision 0085). `edited_at` is set by the server when the trainer changes the update, and can never be before `created_at` (check `updates_edited_after_posting`, migration `20261219093558_updates_edited_at`) |
| Updates | `update_media` | One photo or video in an update, at most five | A photo has no length or still picture of its own (R4, decision 0085) |
| Updates | `update_likes` | One person liking one update | R6: once per person |
| Updates | `update_comments` | One comment, or one reply to a comment | R6: 1 to 500 characters; a reply is one level only ([decision 0086](./decisions/0086-comment-replies.md), R27) |
| Updates | `update_views` | One person who watched one update ("Seen by") | R5: owners and the admin only, each person once |
| Messages | `notifications` | One notification for one person | R10: never about your own post. `push_sent_at` says the push was taken for sending ([decision 0112](./decisions/0112-push-sent-mark-and-visitors-new-wins.md)) |
| Messages | `devices` | One phone that gets push notifications | Visitors' phones too, for new wins only (R10) |
| Messages | `reports` | One member's report about an update, a comment or an account, for the system admin ([decision 0075](./decisions/0075-reports.md)) | Points at exactly one thing; a known reason (spam, abuse, false, other); an explanation trimmed, 1 to 500 characters, required for "other"; never your own account; one open report per person per thing; open, or closed with who, when and what was done |
| Messages | `audit_log` | One admin action (invite, name correction, account removal, hiding or bringing back an update, comment, race entry or trainer's win, closing a report, an account deleted by its owner or by the admin) | R14: a record that cannot be changed (the database refuses any change or delete; the server's own database user is not even given the right to try, and cannot remove the triggers, decision 0101). It holds ids, the action, the role of an invite and whether it was sent again, never a name or email (decision 0066) |

## 3. Table diagrams (ERD)

An **entity relationship diagram** (ERD) is the standard picture of a database: each box is a table with its fields, each line a link. Read the line ends like this (crow's foot notation): `||` exactly one, `o|` zero or one, `|{` one or more, `o{` zero or more. **PK** is the row's own id, **FK** a link to another table, **UK** a value that must be unique. Tables shown only by name are drawn in full in another diagram.

### 3.1 People and the stable

```mermaid
erDiagram
  profiles ||--o{ horse_trainers : "trains"
  horses ||--|{ horse_trainers : "is trained by"
  content_horses ||--o{ wins : "won"
  trainers ||--o{ trainer_horses : "shows"
  content_horses ||--o{ trainer_horses : "listed under"
  wins ||--|{ win_trainers : "credited to"
  trainers ||--o{ win_trainers : "won with"
  horses ||--o{ race_entries : "runs in"
  horses ||--o{ horse_wins : "has in its record"
  profiles ||--o{ horse_wins : "records"
  profiles ||--o{ race_entries : "enters"
  race_days ||--|{ race_day_races : "has"
  content_horses {
    uuid id PK
    text slug UK "link, never given twice"
    text name "unique among shown"
    text bred_in "AE, FR, GB, IRE, USA, CHI"
    int version "moves on every change"
    timestamptz updated_at
    timestamptz deleted_at "empty unless hidden"
  }
  trainer_horses {
    uuid trainer_id PK, FK
    uuid horse_id PK, FK
    int position "order in the list"
  }
  stable_facts {
    uuid id PK "one row only"
    int horses_total
    int wins_total
    date as_of "the figures are right to this day"
    int version
  }
  trainers {
    uuid id PK
    text slug UK "burke, cintra"
    text full_name "Karl Burke"
    text full_name_ar "the Arabic spelling"
    text country "uae, uk, france"
    text known_for "one horse they train"
    text bio_en_ar "both languages or neither"
    text photo_key "content/trainers/<its id>/<file>"
    text photo_alt_en_ar "required with a photo"
    int position "place in the country, from 1"
    int version "moves on every change"
    timestamptz deleted_at "empty unless hidden"
  }
  profiles {
    uuid id PK
    text cognito_id UK "the account in Cognito"
    text email UK "small letters only"
    text full_name "set by Al Leith Racing"
    role role "user, trainer, owner, system_admin"
    account_status status "invited, active, removed"
    text photo_key "profiles/<its id>/<file>, checked (0089)"
    boolean is_review "for the stores' reviewers, fixed at the invite (0125)"
    timestamptz deleted_at "empty unless the member deleted the account (0097)"
    timestamptz created_at
    timestamptz updates_seen_at "last opened Updates"
    timestamptz rules_accepted_at "agreed to the community rules"
    smallint rules_version "which rules, with rules_accepted_at"
  }
  horses {
    uuid id PK
    text slug UK "miss-yechance; a review account's ends in -r1; once among horses not removed; per trainer once 0081 is built"
    text name UK "letters only, 30 max; once among horses not removed; per trainer once 0081 is built"
    text bred_in "GB, IRE, FR"
    text sex "colt, filly, gelding, mare, horse"
    int foaled_year
    text breed "Thoroughbred, Arabian, Quarter Horse, Other (0087)"
    text colour "1 to 40, trimmed (0087)"
    text sire "1 to 80, trimmed (0087)"
    text dam "1 to 80, trimmed (0087)"
    text photo_key "horses/<its id>/<file>, checked (0089)"
    uuid added_by FK
    boolean is_review "the same as its trainer's (0125)"
    timestamptz created_at
    timestamptz deleted_at "empty unless removed"
  }
  horse_trainers {
    uuid horse_id PK, FK
    uuid trainer_id PK, FK "the trainer's account"
  }
  wins {
    uuid id PK
    text slug UK
    uuid horse_id FK
    text race_name
    text racecourse
    text country "uae, uk, france, morocco"
    date race_date
    text grade "G1, G2, G3 or empty"
    text surface "turf, dirt, all_weather"
    text winning_time "1:12.90"
    text odds "12/1, up to 20 letters, may be empty"
    text race_name_en_ar "both languages"
    text racecourse_en_ar
    text category_en_ar
    text distance_en_ar "as racing wrote it"
    text jockey_en_ar
    text going_en_ar "good-soft, standard"
    text margin_en_ar
    text other_trainer_en_ar "a trainer not on the team"
    int field_size "2 to 40"
    int prize_aed "the winner's share"
    text report_en_ar "may be empty"
    timestamptz visitors_pushed_at "since 2026-12-22: push to phones with no account done, or not needed"
    text photo_key "content/wins/<its id>/<file>"
    text photo_alt_en_ar
    int photo_focus_x "0 to 100"
    text news_photo_key "content/wins-news/<its id>/<file>"
    int version "moves on every change"
    timestamptz deleted_at
  }
  win_trainers {
    uuid win_id PK, FK
    uuid trainer_id PK, FK
  }
  race_entries {
    uuid id PK
    uuid horse_id FK
    uuid trainer_id FK
    text race_name "120 max, once per horse and day"
    text racecourse "80 max"
    date race_date "today or later"
    time start_time "optional"
    int metres "800 to 7200, optional"
    text race_class "40 max, optional"
    uuid added_by FK
    timestamptz created_at
    timestamptz deleted_at "empty unless removed"
  }
  horse_wins {
    uuid id PK
    uuid horse_id FK "wins go with their horse"
    uuid added_by FK
    text race_name "120 max, once per horse and day"
    text racecourse "80 max"
    text country "AE, FR, GB, IRE, USA, CHI"
    date race_date "1900 to today"
    text level "G1, G2, G3, listed, maiden, conditions, handicap"
    text jockey "80 max, optional"
    int metres "800 to 7200, optional"
    text winning_time "1:36.20, optional"
    text margin "40 max, optional"
    text odds "5/1, optional"
    int field_size "2 to 40, optional"
    text surface "turf, dirt, all_weather"
    text prize "40 max, optional"
    text report "2000 max, optional"
    timestamptz created_at
    timestamptz deleted_at "empty unless removed"
  }
  race_days {
    uuid id PK
    date race_date
    text venue "meydan, jebelali, abudhabi, alain, sharjah"
  }
  race_day_races {
    uuid id PK
    uuid race_day_id FK
    int position "order on our list"
    int number "official, when known"
    text name "when known"
    text band "handicap band, like 70-90"
    int min_age "or northern_age, southern_age"
    text breed "thoroughbred, arabian"
    text race_class
    int metres
    text surface "turf, dirt"
    int prize_aed
  }

```

### 3.2 Updates, likes, comments and "Seen by"

```mermaid
erDiagram
  profiles ||--o{ updates : "posts"
  horses ||--o{ updates : "is about"
  updates ||--|{ update_media : "holds 1 to 5"
  updates ||--o{ update_likes : "gets"
  updates ||--o{ update_comments : "gets"
  updates ||--o{ update_views : "seen in"
  profiles ||--o{ update_likes : "gives"
  profiles ||--o{ update_comments : "writes"
  update_comments ||--o{ update_comments : "has replies"
  profiles ||--o{ update_views : "watches"
  profiles ||--o| daily_uploads : "sent today"
  updates {
    uuid id PK
    uuid trainer_id FK
    uuid horse_id FK
    text description "optional, at most 2,200"
    text feeling "optional, one of eight"
    uuid posted_by FK
    timestamptz created_at
    timestamptz edited_at "empty unless its trainer changed it"
    timestamptz deleted_at "empty unless removed"
  }
  update_media {
    uuid id PK
    uuid update_id FK
    int position "1 to 5"
    text kind "photo or video"
    text media_key "file name in S3"
    text poster_key "video only"
    int seconds "video only"
    text status "uploading, ready, failed (the file is gone)"
  }
  update_likes {
    uuid update_id PK, FK
    uuid profile_id PK, FK
    timestamptz created_at
  }
  update_comments {
    uuid id PK
    uuid update_id FK
    uuid profile_id FK
    text body "1 to 500 characters"
    uuid parent_id FK "empty for a comment, the comment answered for a reply (one level)"
    bool is_reply "worked out by the database"
    bool parent_is_reply "worked out by the database, so a reply to a reply is refused"
    timestamptz created_at
    timestamptz edited_at "empty unless the writer changed the words"
    timestamptz deleted_at
  }
  update_views {
    uuid update_id PK, FK
    uuid profile_id PK, FK
    timestamptz last_seen_at
  }
  daily_uploads {
    uuid profile_id PK, FK
    date day "the UAE day being counted"
    int files "at most 200"
    bigint bytes "at most 5 GB"
  }

```

### 3.3 Notifications, phones and the admin record

```mermaid
erDiagram
  profiles ||--o{ notifications : "receives"
  profiles |o--o{ devices : "uses"
  profiles ||--o{ audit_log : "did"
  updates |o--o{ notifications : "about"
  horses |o--o{ notifications : "about"
  wins |o--o{ notifications : "about"
  race_days |o--o{ notifications : "about"
  race_entries |o--o{ notifications : "about"
  reports |o--o{ notifications : "about"
  profiles ||--o{ reports : "sends"
  updates |o--o{ reports : "reported"
  update_comments |o--o{ reports : "reported"
  profiles |o--o{ reports : "reported"
  notifications {
    uuid id PK
    uuid profile_id FK "who gets it"
    text kind "newPost, postLiked, newComment, newReply, newWin, horseAdded, raceDay, raceAdded, newReport"
    uuid actor_id FK "who did it"
    uuid update_id FK
    uuid horse_id FK
    uuid win_id FK
    uuid race_day_id FK
    uuid race_entry_id FK "since 2026-12-16"
    uuid report_id FK "since 2026-12-16"
    timestamptz created_at
    timestamptz read_at
    timestamptz push_sent_at "since 2026-12-22: taken for sending as a push"
  }
  reports {
    uuid id PK
    uuid reporter_id FK "who reported"
    text kind "update, comment, member"
    uuid update_id FK "deleted with the update"
    uuid comment_id FK "deleted with the comment"
    uuid profile_id FK "the account reported"
    text reason "spam, abuse, false, other"
    text details "up to 500, required for other"
    text state "open, closed"
    text action "remove_content, remove_access, no_action"
    uuid closed_by FK
    timestamptz closed_at
    timestamptz created_at
  }
  devices {
    uuid id PK
    uuid profile_id FK "empty for visitors"
    text platform "ios, android"
    text push_token UK
    text sns_endpoint
    text install_key_hash
    text language "en, ar"
    timestamptz last_seen_at
  }
  audit_log {
    bigint id PK
    uuid actor_id FK
    text action "invite, rename, change_role, remove, hide, restore, close_report"
    text target_table
    uuid target_id
    jsonb details "never a name or email"
    timestamptz created_at
  }

```

## 4. Who may do what with each table (CRUD matrix)

**C** create, **R** read, **U** update, **D** delete. "Own" means rows that belong to that person or, for a trainer, to their own horses and updates. **Server** is our API doing it by itself (for example writing a notification). A **?** waits for decision 2 below. Our API enforces every cell and has a test for each one; the app is never trusted ([security.md](./security.md)). For an owner and a trainer, "all" means all of their own group: the members, or the stores' review accounts (R38, decision 0125).

| Table | Visitor | Trainer | Owner | System admin | Server |
|---|---|---|---|---|---|
| `profiles` | — | R own and names of people in likes and comments; U own photo, own agreement to the community rules (R23) | Same as trainer | C (invite), R, U (name, status; own agreement to the community rules), D (remove access; delete for good, decision 0117) | — |
| `daily_uploads` | — | — | — | — | C U (each upload link), D (with the account) |
| `trainers` | R | R | R | R; C U (hide, never erase) | — |
| `horses`, `horse_trainers` | — | C, R own; U D the horses they added, D being a hide the admin can undo ([decision 0077](./decisions/0077-trainer-edits-and-removes-a-horse.md)) | R all | R all; brings a removed horse back (in `audit_log`) | — |
| `wins`, `win_trainers` | R | R | R | C U D | — |
| `race_entries` | — | C R U D own | R all | R all | — |
| `horse_wins` | — | C R U D (a hide the admin can undo) on the horses they added; R on the horses they train | R all | R all; brings a removed win back (in `audit_log`) | — |
| `race_days`, `race_day_races` | — | R | R | C U D | — |
| `updates`, `update_media` | — | C, R own; D own ? | R all | R all; D ? | U (video ready) |
| `update_likes` | — | C D own, R on updates they see | Same | Same | — |
| `update_comments` | — | C (also a reply, to a comment of the same update), R on updates they see; U, D own | Same | Same; D any | — |
| `update_views` | — | R on own updates only (R5) | C (by watching) | C (by watching) | — |
| `notifications` | — | R own, U own (mark read) | Same | Same | C |
| `devices` | C own (new wins only) | C U D own | Same | Same | R (to send) |
| `reports` | — | C: someone else's comment on their own update, someone else's account (never another trainer's, R3, and never the system admin's) | C: a trainer's update, someone else's comment or account (never the system admin's) | R, U (closes with Remove content, Remove access or No action, and the other open reports about the same thing with it; each close in `audit_log`). Never C, and never reported | C: every system admin's notification in the same step |
| `audit_log` | — | — | — | R | C only: never U or D |

## 5. Where data flows (DFD)

A **data flow diagram** (DFD) shows who sends what to where. Circles are steps that handle data, cylinders are places data is kept, boxes are people or outside services. A **trust boundary** is a line where data passes from a place we do not control to one we do; every arrow that crosses one must be checked. This is the starting point of the OWASP threat-modelling method.

### 5.1 Level 0: the whole system as one circle

```mermaid
flowchart LR
  V["Visitor"]
  M["Trainer, owner or system admin"]
  S(("Al Leith Racing system"))
  P["Apple and Google push"]
  E["Email inbox"]
  V -- "opens public pages" --> S
  S -- "wins, team, notifications of new wins" --> V
  M -- "email and password, updates, likes, comments, races, horses" --> S
  S -- "pass, lists, videos, live events" --> M
  S -- "notification" --> P
  P -- "notification on the phone" --> M
  S -- "invite, password reset" --> E

```

### 5.2 Level 1: the parts inside, with trust boundaries

This diagram is the plan. CloudFront, WAF and AppSync Events in it are **not built**: files are reached by short-lived S3 links today, and nothing is live.

```mermaid
flowchart LR
  subgraph phone["Trust boundary 1 - the phone: never trusted"]
    U["Person using the app"]
    D5[("D5 Secure storage: the pass")]
  end
  subgraph aws["Trust boundary 2 - AWS services: only with a pass, a key or a signed link"]
    P1(("1 Sign in - Cognito"))
    D3[("D3 Accounts - Cognito")]
    LB["Front door and firewall - CloudFront, WAF, API Gateway"]
    D2[("D2 Files - private S3")]
    CF(("4 File delivery - CloudFront"))
    P5(("5 Live channels - AppSync Events"))
    P3(("6 Push - SNS"))
  end
  subgraph private["Trust boundary 3 - private network: nothing from the internet gets in"]
    P2(("2 Our API - NestJS on Fargate"))
    D1[("D1 Database - RDS PostgreSQL")]
  end
  X["Apple and Google push"]
  U -- "email and password" --> P1
  P1 -- "checks" --> D3
  P1 -- "pass: who signed in" --> U
  U -- "keeps the pass" --> D5
  U -- "request with the pass, HTTPS" --> LB
  LB --> P2
  P2 -- "only what the role allows" --> U
  P2 -- "reads and writes" --> D1
  P2 -- "one-time upload link" --> U
  U -- "video upload" --> D2
  D2 --> CF
  CF -- "video, short-lived link" --> U
  P2 -- "new update, seen by" --> P5
  P5 -- "live event" --> U
  P2 -- "who to notify" --> P3
  P3 --> X
  X -- "notification" --> U
  P2 -- "invite, disable, delete account" --> D3

```

## 6. Security check of the flows (STRIDE)

STRIDE is the standard list of six things that can go wrong on each arrow that crosses a trust boundary.

| Threat | Example here | What stops it |
|---|---|---|
| **S**poofing: pretending to be someone | A stolen sign-in pass | Short-lived passes from Cognito, kept in secure storage (R12), Face ID option (R11), refresh can be cancelled by the admin |
| **T**ampering: changing data on the way or sending bad data | A trainer edits a request to add a race for someone else's horse | Our API checks every input and that the horse is theirs (R7); the database repeats the limits as checks |
| **R**epudiation: denying an action | "I never changed that role" | `audit_log`, written by our API, never changed |
| **I**nformation disclosure: seeing what you should not | A trainer opens another trainer's update by its link | Our API checks the role on every read (R3); ids cannot be guessed; files only through short-lived signed links; the database is not on the internet |
| **D**enial of service: flooding | Thousands of requests a second | Rate limits at API Gateway and inside our API; AWS WAF on production is planned, not built |
| **E**levation of privilege: getting more rights | An owner tries to make themselves admin | Roles and names change only through the admin's screens, checked by our API and recorded in `audit_log`; the app cannot set a role |

## 7. How it is built (the standard way)

- **Ids:** UUIDv7, time-ordered ids that cannot be guessed from each other. They sort by time, so the index stays tidy, unlike fully random ids. PostgreSQL 18 makes them itself; on an older version our API makes them. `audit_log` uses a simple counting number, because nobody outside sees it.
- **Every link has an index**, so lists stay fast as the data grows (PostgreSQL does not add these by itself).
- **The database repeats the app's limits** as checks (lengths, 800 to 7,200 metres, one like per person), so bad data is refused even if a bug gets past our API.
- **Times are stored with their time zone** (`timestamptz`); race days are plain dates, because a race happens on the local day.
- **Emails are stored in small letters only** (a database check refuses capitals, and the email is unique), so one person cannot get two accounts. This replaces the earlier `citext` idea: same result, no database add-on to install.
- **A trainer's own horses only, in the database too:** a race entry or an update must match a row in `horse_trainers` (a two-column link), so a trainer cannot enter or post about another trainer's horse even if our API had a bug.
- **The same race only once:** among races that are not removed, a horse has one entry per day and race name, whatever the capitals (a unique index, `race_entries_same_race_key`). A double tap or a retry after a lost answer cannot save it twice; the second one answers "This race is already added". A removed race does not count, so it can be added again; while the new one stays, the admin cannot bring back the removed one.
- **"Not in the past" stays in our API:** a database check on today's date would refuse old rows when a backup is restored.
- **Removed updates and comments are hidden first** (`deleted_at`) and cleaned up later, so a mistake can be undone.
- **Replies are one level, in the database too** (decision 0086): a reply names its parent by three values at once (the parent's id, the same update, and "the parent is not a reply"), so a reply to a reply or to a comment of another update is refused. A comment removed hides its replies in every read, because each read asks that the comment above is not removed; the replies themselves are not touched, so restoring the comment brings them back.
- **Horse details are checked in the database too** (decision 0087): the breed must be one of four words, and the colour (40), sire and dam (80) must be at least 1 character, within their limit and trimmed. Each has its own check, and a test gives every breed to the database and refuses the others.
- **A photo stays in its owner's folder, in the database too** (decision 0089): a horse's `photo_key` must start with `horses/<the horse's id>/`, and a member's with `profiles/<the member's id>/`; both end in `.jpg`, `.png` or `.heic` and are at most 200 characters (`horses_photo_key`, `profiles_photo_key`), with a test for each way to break them. A replaced or removed photo's file goes with the nightly clean-up ([decision 0122](./decisions/0122-nightly-clean-up.md)).
- **A trainer's wins are checked in the database too, and kept apart from the public wins** (decision 0088, R28): `horse_wins` is in the `app` schema and no public query reads it. Every length, list and format has its own check; a horse wins a race once (`horse_wins_same_race_key`, removed wins aside); and at most 200 wins for a horse, held by a small trigger (`horse_wins_at_most_200`) that locks the horse first so two wins added together are counted one after the other. A horse with a win here, removed or not, keeps its name, like a horse with a public win. Wins are hidden with their horse and come back with it.
- **A removed horse is hidden the same way, and takes its races and its notifications with it** (decision 0077). Nothing of theirs is changed: every query that shows them also asks that the horse is not removed, so they all come back with it. Its updates are not hidden: they stay and name no horse (decision 0091). The name rule (`horses_name_lower_key`) and the link rule (`horses_slug_key`) count only horses that are not removed, so the name can be added again; while the new horse stays, the old one cannot be brought back (the database refuses, our API answers 409). Wins stay shown, since they are public facts.
- **Two schemas, one database:** the app's people in `app`, public content in `content`, so a later login for the public website can be allowed to read the content only (decisions 0063 and 0092). Every content table has `version` and `updated_at`, moved by a trigger (`content.touch_row`) on every change, and the public answer's unchanged-check reads the newest `updated_at`. The first content is loaded by `npm run db:seed:content` from the app's own lists; it adds only what is missing.
- **Least privilege:** our API's database user may only read and write these tables, never change their structure, and needs use of both schemas. Migrations run with a separate user ([root CLAUDE.md](../../CLAUDE.md), Security).
- **No row-level security in the database:** decision 0035 moves who-may-see-what into our API, tested against section 4.
- **Changes only through migration files**, run on development first, then preview, then production. Never by hand.

Standards: PostgreSQL documentation (data types, constraints, indexes); the Postgres best-practices rules in our AI tools; OWASP Threat Modeling and the STRIDE method; OWASP API Security Top 10 (API1, broken object-level authorisation, is the trainer-sees-only-their-own rule).

## 8. Owner's decisions (2026-12-08)

1. **Public facts move into the database: yes.** Wins, the trainer list and the race calendar move from the app's code into the database, so the admin adds a win without a new app release and the website reads them from our API too.
2. **Deleting: all allowed.** A trainer may delete their own update, their own race entry and their own horse (added 2026-12-16, decision 0077), any member their own comment, and the admin any comment and any update. Each is hidden first (`deleted_at`), can be brought back, and is written in `audit_log`.
3. **Order of work.** Recommended: members' data first (people, horses, races, updates, likes, comments, views), then notifications and phones, then the public facts.
4. **Public content and the app's people are kept apart (2026-12-15).** One database with two schemas: `content` (Team page trainers, public horses, wins, race calendar) and `app` (accounts and everything they do in the app). An account is no longer linked to a trainer on the Team page. Built in our API: a trainer's horses, race entries and updates belong to their account, and the tables above show it. The app's 12 tables are in the `app` schema. The app's Invite asks only full name, email and role (PR #219), and the app's sign-in knows every role by their account (issue #200). Built 2026-12-20 (migration `20261219230338_content_schema`): the public content is in `content` with its own horses list, and the wins point at it, not at the app's horses (issue #198; [decision 0063](./decisions/0063-public-content-and-app-accounts-apart.md)).
