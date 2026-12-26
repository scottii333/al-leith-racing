# Content API: the written contract for the public wins, team and horses

**In plain words:** this page is the exact agreement between our server and the app for the content system (the "CMS", [decision 0092](../../mobile/docs/decisions/0092-cms-for-public-content.md)). It says which addresses exist, who may call each, the shape of every answer, every limit on every field, every error and how the answer is cached. The server engineers and the app engineer build against this page at the same time, so a change here is a change to both and is made in the same pull request. Rules R32 to R35 in [spec.md](../../mobile/docs/spec.md) say what must be true; this page says how.

**State (2026-12-20):** the contract is built. The schema (B1), the shared rules (B2), the admin addresses for trainers (B3, `src/content/trainers/`), horses and wins (B5, `src/content/wins/`, `test/content-wins.e2e-spec.ts`), the public answer `GET /content` and the stable numbers' two admin addresses (B6: `src/content/public/`, `src/content/stable-facts/`) are all in use. The old admin addresses `POST /wins`, `DELETE /wins/:id` and `POST /wins/:id/restore` and the old public addresses `GET /wins`, `GET /wins/:slug`, `GET /trainers` and `GET /trainers/:slug` are gone (slice B7), so public and admin addresses never mix.

**Built so far (slice B4):** the five addresses of the public horses, `GET`, `POST`, `PATCH`, `DELETE` and `POST .../restore` under `/admin/content/horses` (`src/content/horses/`, tests in `test/content-horses.e2e-spec.ts`). A horse's `bredIn` may be left out or `null` (the seed has horses without one). An edit that changes nothing saves nothing: the same version comes back and the record gets no line. Hiding or restoring one that is already so answers 204 and writes nothing.

## 1. The addresses and who may call them

| Address | Who | Answers |
|---|---|---|
| `GET /content` | Anyone, no sign-in | 200 the public answer (section 3), or 304 |
| `GET /admin/content/trainers`, `/horses`, `/wins` | System admin | 200 `{ items, total }` with hidden ones too (section 4) |
| `GET /admin/content/stable-facts` | System admin | 200 the stable numbers with `version` |
| `POST /admin/content/trainers`, `/horses`, `/wins` | System admin | 201 the new item (admin shape) |
| `PATCH /admin/content/trainers/:id`, `/horses/:id`, `/wins/:id` | System admin | 200 the saved item |
| `DELETE /admin/content/trainers/:id`, `/horses/:id`, `/wins/:id` | System admin | 204: hides it (also when it is already hidden) |
| `POST /admin/content/trainers/:id/restore`, `/horses/:id/restore`, `/wins/:id/restore` | System admin | 204: brings it back (also when it is not hidden) |
| `PUT /admin/content/trainers/order` | System admin | 204: the new order of one country |
| `PUT /admin/content/trainers/:id/horses` | System admin | 200 the saved trainer: the horses they train, in order |
| `POST /admin/content/trainers/:id/photo/upload`, `POST /admin/content/wins/:id/photo/upload`, `POST /admin/content/wins/:id/news-photo/upload` | System admin | 201 `{ key, uploadUrl, headers, expiresInSeconds }` |
| `PUT /admin/content/trainers/:id/photo`, `PUT /admin/content/wins/:id/photo`, `PUT /admin/content/wins/:id/news-photo` | System admin | 200 the saved item |
| `DELETE /admin/content/trainers/:id/photo`, `DELETE /admin/content/wins/:id/photo`, `DELETE /admin/content/wins/:id/news-photo` | System admin | 204 (also when there was no photo) |
| `PUT /admin/content/stable-facts` | System admin | 200 the saved numbers |

Every `/admin/content/...` address: `@Can(AdminPolicy, 'manage')`, so **401** signed out, **403** owner or trainer (their answer says nothing about the item). No admin address carries `@RulesAgreed()` (that guard is for text members write to each other); each is added to the allow-list of `src/profiles/rules-agreed.guard.spec.ts` with a one-line reason. Every write is limited by `POSTING_LIMIT` (20 a minute per account), every `.../upload` by `UPLOAD_LINK_LIMIT` (60 a minute), a read by the usual 120 a minute. Every admin answer carries `Cache-Control: no-store`, refusals too, as every answer of the server does. A request body is at most 64 KB (413 above). An unknown `:id`, or one that is not a UUID, answers **404**.

## 2. Conventions

- **Names:** JSON keys are camelCase. A pair of words is `xEn` and `xAr`. A person's name is `fullName` (English) and `fullNameAr`. Horse names are proper nouns and have no Arabic pair.
- **Ids:** UUID (v7). **Dates:** `raceDate` and `asOf` of the stable numbers are `YYYY-MM-DD` (UAE day); `asOf` of the whole answer and `updatedAt` are ISO 8601 UTC with milliseconds (`2026-12-20T09:14:02.511Z`).
- **Empty is `null`.** An answer always carries every key; an empty optional is `null`, never missing and never `""`. In a request an optional box may be left out or sent as `null`; both mean empty (and clear what was there on a `PATCH`). An empty string is refused (400).
- **Requests are strict:** a key that is not in the lists below is refused with 400 (never ignored, never saved). A write sends **the whole item** (all editable fields) plus `expectedVersion`.
- **Not editable by a write body:** `id`, `slug`, `position`, `version`, `hidden`, `updatedAt`, any photo key or link. They change only through the routes made for them.
- **Order of every list the server sends:** trainers by country (`uae`, then `france`, then `uk`) then `position`; horses A to Z whatever the capitals (then id); wins newest `raceDate` first, then newest id. The app never re-sorts the public lists and never relies on any other order.
- **Error body** (Nest's usual shape, `src/common/unexpected-error.filter.ts`): `{ "statusCode": 409, "error": "Conflict", "message": "Someone changed this", "errorCode": "version_conflict" }`. `errorCode` is present on every 409 and on the 400s named in section 9; the app decides by `errorCode` and status, never by `message`. A plain 400 from the checks of section 6 has `message` naming the field (as the other zod answers do).

## 3. `GET /content`: the public answer

Built from explicit column lists, never `select *`. Hidden rows are not in it. It holds nothing about accounts: no email, no profile id.

```json
{
  "asOf": "2026-12-20T09:14:02.511Z",
  "trainers": [
    {
      "id": "0193a1f2-6c1e-7a3b-8d11-2f6b7c9e0a41",
      "slug": "karl-burke",
      "fullName": "Karl Burke",
      "fullNameAr": "كارل بيرك",
      "country": "uk",
      "knownFor": "Miss Yechance",
      "bioEn": "Trains Miss Yechance: G1 Prix de l'Abbaye de Longchamp and G3 World Trophy wins in 2026.",
      "bioAr": "يدرّب ميس يتشانس: فوز بجائزة دي لابي دو لونغشان من الدرجة الأولى.",
      "photoUrl": "https://media.example/content/trainers/0193a1f2-6c1e-7a3b-8d11-2f6b7c9e0a41/0193a1f3-0000-7000-8000-000000000001.jpg?X-Amz-Signature=...",
      "photoAltEn": "Karl Burke in a flat cap and dark coat, holding a racecard in the rain",
      "photoAltAr": "كارل بيرك يرتدي قبعة مسطحة ومعطفاً داكناً ويحمل بطاقة السباق تحت المطر",
      "position": 1,
      "horseIds": ["0193a1f2-7d00-7000-8000-00000000a001", "0193a1f2-7d00-7000-8000-00000000a002"]
    }
  ],
  "horses": [
    {
      "id": "0193a1f2-7d00-7000-8000-00000000a001",
      "slug": "miss-yechance",
      "name": "Miss Yechance",
      "bredIn": "GB"
    }
  ],
  "wins": [
    {
      "id": "0193a1f2-8e00-7000-8000-00000000b001",
      "slug": "majd-al-leith-azizi-riviera-2026",
      "raceDate": "2026-11-20",
      "country": "uae",
      "grade": null,
      "surface": "dirt",
      "goingEn": null,
      "goingAr": null,
      "winningTime": null,
      "odds": "12/1",
      "horseId": "0193a1f2-7d00-7000-8000-00000000a003",
      "trainerIds": ["0193a1f2-6c1e-7a3b-8d11-2f6b7c9e0a42"],
      "otherTrainerEn": null,
      "otherTrainerAr": null,
      "raceNameEn": "Azizi Riviera",
      "raceNameAr": "عزيزي ريفييرا",
      "racecourseEn": "Meydan",
      "racecourseAr": "ميدان",
      "categoryEn": "Maiden race · UAE",
      "categoryAr": "سباق للمبتدئين · الإمارات",
      "distanceEn": "1,400m",
      "distanceAr": "1,400 متر",
      "jockeyEn": "Daniel Tudhope",
      "jockeyAr": "دانيال تودهوب",
      "marginEn": null,
      "marginAr": null,
      "fieldSize": null,
      "prizeAed": 99000,
      "reportEn": "Won on his first start, in a maiden for 2-year-olds. Bred in the USA by Caliburn Farm.",
      "reportAr": "فاز في أول مشاركة له في سباق للمبتدئين بعمر سنتين.",
      "photoUrl": "https://media.example/content/wins/0193a1f2-8e00-7000-8000-00000000b001/0193a1f3-0000-7000-8000-000000000002.jpg?X-Amz-Signature=...",
      "photoAltEn": "Majd Al Leith, number 10, and jockey Daniel Tudhope galloping on the dirt at Meydan under the lights",
      "photoAltAr": "ماجد الليث رقم 10 مع الفارس دانيال تودهوب يعدوان على الرمل في ميدان تحت الأضواء",
      "photoFocusX": 45,
      "newsPhotoUrl": null,
      "newsPhotoAltEn": null,
      "newsPhotoAltAr": null
    }
  ],
  "stableFacts": {
    "horsesTotal": 103,
    "stables": 14,
    "countries": 4,
    "winsTotal": 29,
    "uae": { "wins": 16, "runs": 82, "placings": 19, "prizeAed": 2280470 },
    "europe": { "franceWins": 8, "ukWins": 5, "placings": 28 },
    "asOf": "2026-12-12"
  }
}
```

The values above only show the shape (some words and the date are examples, not records). A real answer has about 14 trainers, 22 wins and the horses, well under 60 KB; the app needs all of it at once (filters, counts, search, "latest", trainer sheets), so the answer is never paged.

How the app uses each part:

- `trainers[].horseIds` is the trainer's horses in order; a horse with a G1 win (`wins[].grade === "G1"` and `horseId`) is marked "G1 winner" by the app. Nothing derived is stored.
- `wins[].trainerIds` are the Team trainers who trained the win, in `position` order, never more than 5. `otherTrainerEn/Ar` holds the name of a trainer who is not on the team; a win never has both (section 6).
- The card line "Trainer · UK" is made by the app from `country` and the words it already has; it is not stored.
- The line "16 runners" is made by the app from `fieldSize` in both languages; "AED 39,600 to the winner" from `prizeAed`. The surface word is made from `surface` (`turf`, `dirt`, `all_weather`), followed by `goingEn/goingAr` in brackets when it is there (for example "Turf (good-soft)").
- `photoFocusX` (0 to 100, `null` = centre) is where the photo is centred when cropped, so the horse stays in view.
- `newsPhotoUrl` is the second photo for the race report and the sign-in screen; where it is `null` the app uses `photoUrl`. A picture without its link shows the logo placeholder.
- A photo link lasts 1 hour (`DOWNLOAD_LINK_SECONDS`). The app saves a picture under its link **without the signature** (R29, `src/lib/photo-url.ts`), so a refreshed link does not download the picture again.
- A row the app cannot use (unknown `country`, a `slug` that is not `^[a-z0-9]+(-[a-z0-9]+)*$`, a bad date, a `horseId` that is not in `horses`) is dropped by the reader and never stops the rest (R32).

### Caching and the unchanged-check

| Header | Value |
|---|---|
| `Cache-Control` | `public, max-age=60, stale-while-revalidate=300` (only on a good answer of this address; every other answer is `no-store`, set in one place, `src/common/no-store.ts`) |
| `ETag` | a quoted strong tag: `"<first 32 hex of sha256(maxUpdatedAt + "\|" + rowCount + "\|" + schemaVersion)>"`. `maxUpdatedAt` is the latest `updated_at` over **every** content row, hidden ones too, and `rowCount` counts them all, so hiding, restoring, editing or reordering always changes it. The signed photo links are **not** part of the tag. `schemaVersion` is a constant in code that is raised when the answer's shape changes. |
| `Vary` | none (the answer depends on nothing the caller sends, so it can never be poisoned by a header) |
| `Content-Type` | `application/json; charset=utf-8` |

- `If-None-Match` equal to the tag: **304**, no body, the same headers.
- Every request first runs one cheap query (`max(updated_at)` and the count over the content tables), then compares. The server may keep the built body in memory **only while the tag is the same and for at most 30 minutes**, so the links in it still have at least 30 minutes left. A changed tag rebuilds at once, also on a second server.
- **The app may send `If-None-Match` only when the copy it holds is under 45 minutes old.** An older copy has links that may be near expiry, so the app asks without the header and takes the full answer with fresh links.
- Built as written in `src/content/public/`. The unchanged-check counts the link rows too (`trainer_horses`, `win_trainers`), so changing only a trainer's horse list or a win's trainers moves the tag even if a route forgot to touch the parent row. If the stable numbers row was never seeded the answer is **503** with `errorCode: "content_not_ready"` and `Cache-Control: no-store` (an incomplete answer would show wrong facts; the app reader sees any non-200 as "unavailable" and keeps its saved copy or the bundled snapshot). It is not a 500, so a missing seed is not counted as a server fault.
- Throttle: `@Throttle({ default: { limit: 60, ttl: 60_000 } })` per address (the global 120 a minute still applies), 429 above. On AWS the WAF has a rate rule on `/content` (owner makes it in the console).
- Errors: only 429 (too many requests), 503 `content_not_ready` (stable numbers not seeded) and 500. A photo that cannot get a link is sent as `null` and the rest answers (as `PhotoFiles.url` does today), so a storage problem never hides the content.

## 4. The admin shapes

An admin item is the public item plus three keys, and a list holds hidden ones too:

```json
{
  "id": "0193a1f2-6c1e-7a3b-8d11-2f6b7c9e0a41",
  "slug": "karl-burke",
  "hidden": false,
  "version": 3,
  "updatedAt": "2026-12-20T09:14:02.511Z"
}
```

(plus every key of the public item). `hidden` is `true` for a hidden item. `version` starts at 1 and grows by 1 on every change to the row, including hide, restore, reorder, photo and horses changes. `trainers` items also carry `horseIds` (all trainers, hidden horses left out); wins carry `trainerIds` (hidden trainers left out) and `horseId` (always set, even when the horse is hidden, so the editor can say so).

- Trainers: inside a country the shown ones come first in their place, then the hidden ones. A reorder saves each moved trainer in two steps, so its `version` grows by 2, not 1.
- `GET /admin/content/trainers|horses|wins` answers `{ "items": [ ...admin items... ], "total": 14 }`: **the whole set, in the order of section 2, not paged**, at most 500 rows. This is the one exception to "every list comes in pages": content is a few dozen rows, and Reorder and the phone-side search need all of them. (If `total` ever passes 300, decision 0092 says to page them.)
- `GET /admin/content/stable-facts` answers the `stableFacts` object of the public answer plus `version` and `updatedAt`. When the row was never seeded (`npm run db:seed:content`) it answers **404**, and so does `PUT`.
- `PUT /admin/content/stable-facts` that changes no figure writes nothing: the version stays and no record line is made.

## 5. Writes

**Body for each kind** (every key listed is accepted; `?` = optional; nothing else is):

`POST` and `PATCH /admin/content/trainers`
```json
{
  "fullName": "Karl Burke",
  "country": "uk", "knownFor": "Miss Yechance",
  "bioEn": "...",
  "photoAltEn": "...",
  "expectedVersion": 3
}
```
`knownFor`, `bioEn` and `photoAltEn` are optional. `expectedVersion` is only for `PATCH`. **English only since 2026-12-21 ([decision 0105](../../mobile/docs/decisions/0105-ai-translation-on-the-server.md)):** a trainer request with `fullNameAr`, `bioAr` or `photoAltAr` is refused (400). The server translates the English into those three and stores both; an edit translates only the boxes whose English changed. If translation is not set up the answer is 503 `translation_not_configured`, and if the service fails or answers something unusable 503 `translation_failed`; nothing is saved in either case.

`POST` and `PATCH /admin/content/horses`
```json
{ "name": "Miss Yechance", "bredIn": "GB", "expectedVersion": 1 }
```

`POST` and `PATCH /admin/content/wins`
```json
{
  "horseId": "uuid", "trainerIds": ["uuid"], "otherTrainerEn": null,
  "raceDate": "2026-11-20", "country": "uae", "grade": null, "surface": "dirt",
  "goingEn": null, "winningTime": null, "odds": null,
  "raceNameEn": "...", "racecourseEn": "...", "categoryEn": "...",
  "distanceEn": null, "jockeyEn": null, "marginEn": null,
  "fieldSize": null, "prizeAed": null, "reportEn": "...",
  "photoAltEn": null, "photoFocusX": null, "newsPhotoAltEn": null,
  "expectedVersion": 2
}
```
**English only since 2026-12-21 ([decision 0105](../../mobile/docs/decisions/0105-ai-translation-on-the-server.md)):** a win request with any `*Ar` key (`otherTrainerAr`, `goingAr`, `raceNameAr`, `racecourseAr`, `categoryAr`, `distanceAr`, `jockeyAr`, `marginAr`, `reportAr`, `photoAltAr`, `newsPhotoAltAr`) is refused (400). The answers still carry those keys, so the app must not send them back. The server translates every filled English box in one call before it saves, outside the database lock; an edit translates only the boxes whose English changed, an unchanged box keeps its stored Arabic and a cleared box clears its Arabic. Names are written in Arabic letters. The longest box set is 3,240 characters in 11 texts, always inside the translator's limits (20 texts, 5,000 each, 12,000 in all). If translation is not set up the answer is 503 `translation_not_configured`, and if the service fails or answers something unusable (no Arabic letters, or longer than the box allows) 503 `translation_failed`; nothing is saved in either case.

`PUT /admin/content/stable-facts`
```json
{
  "horsesTotal": 103, "stables": 14, "countries": 4, "winsTotal": 29,
  "uae": { "wins": 16, "runs": 82, "placings": 19, "prizeAed": 2280470 },
  "europe": { "franceWins": 8, "ukWins": 5, "placings": 28 },
  "asOf": "2026-12-12", "expectedVersion": 1
}
```

**What each write does (all in one database transaction with its admin-record line, section 10):**

- **Create** makes the item at version 1, makes its `slug` (section 7) and, for a trainer, puts it last in its country. A new **win** also writes `newWin` notifications and push to every member, and a push to phones with no account (R10), only when its `raceDate` is today or up to 14 days before on the UAE calendar (R40, `src/content/wins/win-news.ts`); an older one is saved and announces nothing. An edit, hide or restore never notifies.
- **Edit (`PATCH`)** replaces every editable field of the item. `expectedVersion` must equal the stored `version`, else **409 `version_conflict`** and nothing is saved. The slug never changes. A trainer whose `country` changes goes last in the new country and the old country closes up its gaps.
- **Hide (`DELETE`)** sets `deleted_at`, bumps `version` and `updated_at`, and takes the item out of `GET /content`. A hidden trainer's slot is closed up (the trainers after it in that country move one up). **Refused with 409 `horse_in_use`** for a horse that a shown win uses. A hidden trainer or horse is also left out of the `trainerIds`, `horseIds` and answers of the others.
- **Restore** clears `deleted_at`. A trainer comes back last in its country. Refused with **409 `name_taken`** when a shown item now has the same name (section 7), and with **409 `horse_hidden`** for a win whose horse is hidden (restore the horse first).
- **`PUT /admin/content/trainers/order`:** body `{ "country": "uk", "ids": ["uuid", "..."] }`. `ids` must be exactly the shown trainers of that country, each once, else **409 `order_mismatch`**. Saves `position` 1..n in that order; only rows whose position changes get a new `version`. No `expectedVersion` (the exact-set check catches a stale list).
- **`PUT /admin/content/trainers/:id/horses`:** body `{ "horseIds": ["uuid", "..."], "expectedVersion": 3 }`, at most 60, each once, each a shown horse (else **400 `reference_not_found`**). It replaces the trainer's list in this order and bumps the trainer's `version`. Answers 200 with the trainer.
- **Stable numbers** is one row: `PUT` replaces all figures; `expectedVersion` as above.
- **Counts are capped** so a wrong script cannot fill the database: at most 200 trainers, 500 horses and 2,000 wins in total (hidden ones count). Past it, **409 `limit_reached`**.

## 6. Fields and limits

The server (zod, `.strict()`) and the database (check constraints with the same numbers) both enforce everything here, and the app checks first for quick feedback (R34). "Both or neither" means the two languages are given together or both left empty (R16, a database check).

### Trainers

| Field | Rule |
|---|---|
| `fullName` | required, 2 to 80, English written in Latin letters (accents allowed); letters, spaces, hyphens and apostrophes only; no one-letter word and no dot, so initials cannot be saved (R13; reuse the rule of `member-input` / `profiles`) |
| `fullNameAr` | not sent: the server writes it (Arabic letters, 2 to 80) from `fullName` |
| `country` | `uae`, `uk` or `france` |
| `knownFor` | optional, 1 to 30, a horse's name: letters (accents allowed), spaces, `'`, `.` and `-` only |
| `bioEn` | optional, 1 to 240, one line (no new line); `bioAr` is made by the server |
| `photoAltEn` | optional, 1 to 300; `photoAltAr` is made by the server. **Required before a photo can be attached** (see 8) and cannot be cleared while a photo is there (400) |
| `position` | not sent by the app; 1..n inside the country among shown trainers, no gaps, unique among shown rows (partial unique index) |

### Horses

| Field | Rule |
|---|---|
| `name` | required, 1 to 30, the letters rule of `horses_name_format` (Latin, accents, space, `'`, `.`, `-`); no two shown horses with the same name whatever the capitals (409 `name_taken`) |
| `bredIn` | `AE`, `FR`, `GB`, `IRE`, `USA` or `CHI` (the list of `horses_bred_in`) |

### Wins

| Field | Rule |
|---|---|
| `horseId` | required, a shown horse (400 `reference_not_found` otherwise) |
| `trainerIds` | 0 to 5 shown trainers, each once, saved in `position` order whatever order is sent |
| `otherTrainerEn` | optional, 1 to 80, the full-name rule of trainers; `otherTrainerAr` is made by the server. **Not allowed together with a non-empty `trainerIds`** (400) |
| `raceDate` | required, `YYYY-MM-DD`, from `2000-01-01`, not after today in the UAE (`uaeToday`) |
| `country` | `uae`, `uk`, `france` or `morocco` |
| `grade` | optional `G1`, `G2` or `G3` |
| `surface` | optional `turf`, `dirt` or `all_weather` |
| `goingEn` | optional, 1 to 40 (`goingAr` is made by the server), the going as the record gives it ("good-soft", "standard") |
| `winningTime` | optional, `^([0-9]:)?[0-5]?[0-9]\.[0-9]{1,2}$`, as racing writes it (`1:12.90`, `1:26.2`, `55.08`) |
| `odds` | optional, 1 to 20, the betting odds as the race record gives them (`12/1`, `11/10 favourite`); the plain-text rules below, no Latin-letter rule since a fraction has none |
| `raceNameEn` | required, 1 to 120 |
| `racecourseEn` | required, 1 to 80 |
| `categoryEn` | required, 1 to 80 |
| `distanceEn` | optional, 1 to 40, kept as written ("1,400m", "5 furlongs"), never converted |
| `jockeyEn` | optional, 1 to 80 |
| `marginEn` | optional, 1 to 40 ("2.57 lengths", "A neck") |
| `fieldSize` | optional, whole number 2 to 40 |
| `prizeAed` | optional, whole number 0 to 2,000,000,000: the winner's share, in dirhams |
| `reportEn` | optional, 1 to 2,000; new lines allowed, never more than two in a row. **Required when a win is made** (400 `reportEn`), and once a win has a report it cannot be emptied (400); a win that never had one (three have none) can still be saved without it |
| `photoAltEn` | optional, 1 to 300; required before the photo is attached, cannot be cleared while it is there |
| `photoFocusX` | optional, whole number 0 to 100 |
| `newsPhotoAltEn` | the same rule as `photoAltEn`, for the second photo |

A win is a duplicate (409 `win_exists`) when a shown win has the same `horseId`, `raceDate` and `raceNameEn` whatever the capitals; the database repeats it as a partial unique index (`wins_duplicate_key`). The `*Ar` boxes are never sent: the server fills them (each at most as long as the database allows, with an Arabic letter in it), and the `*En` boxes need a Latin letter.

### Stable numbers

| Field | Rule |
|---|---|
| `horsesTotal` | whole number 0 to 9,999 (shown as "103+") |
| `stables` | 0 to 999 |
| `countries` | 0 to 99 |
| `winsTotal` | 0 to 9,999: the owner's own count, not computed from the list |
| `uae.wins`, `uae.placings`, `europe.franceWins`, `europe.ukWins`, `europe.placings` | 0 to 9,999 |
| `uae.runs` | 0 to 99,999 |
| `uae.prizeAed` | 0 to 2,000,000,000 |
| `asOf` | `YYYY-MM-DD`, not in the future (UAE day); the admin screen shows it so an old figure is visible |

### Text rules for every text box

Applied after trimming and normalising to NFC, to every `*En`, `*Ar`, name and report field:

1. Trimmed; an empty or blank box is refused (use `null` for empty).
2. **No control characters** (Unicode `Cc`), except the new line in the two `report` fields (`\r\n` becomes `\n`).
3. **No invisible or direction-changing characters:** U+200B, U+202A to U+202E, U+2028, U+2029, U+2066 to U+2069 and U+FEFF (the "Trojan source" family). The Arabic joiner marks U+200C to U+200F stay allowed.
4. **No `<` and no `>`** (no markup, ever; the app draws text only and the website must escape).
5. `*En` boxes hold at least one Latin letter; `*Ar` boxes at least one Arabic letter (`\p{Script=Arabic}`). Proper nouns written in Latin inside an Arabic box are allowed.
6. Lengths count characters (code points), not bytes.

## 7. Slugs, names and order

- A **slug** is the public address of an item. The server makes it once, when the item is made, from the name: lowercase Latin letters and digits, accents removed, words joined by `-`, at most 80 characters (`^[a-z0-9]+(-[a-z0-9]+)*$`). Trainer: the English full name. Horse: its name. Win: horse name, race name and the year (for example `majd-al-leith-azizi-riviera-2026`). On a clash (including a hidden row: slugs are unique over every row so a restore never clashes) `-2`, `-3` and so on is added. The app and a client never send a slug; a rename never changes it.
- **Names unique among shown rows, whatever the capitals:** a horse's `name`, a trainer's `fullName`. A hidden row does not count (so its name can be used again), which is why restore can answer 409 `name_taken`.
- **Positions** exist only for trainers (inside their country), and for a trainer's horses (the order of the list sent). Wins have no manual order.

## 8. Photos

A trainer has one photo, a win has two (`photo` and `news-photo`). Same three steps as a horse's photo (decision 0089, R29):

1. `POST .../upload` with `{ "contentType": "image/jpeg" | "image/png" | "image/heic", "bytes": 1..10485760 }` answers 201 `{ "key", "uploadUrl", "headers": { "Content-Type": "..." }, "expiresInSeconds": 900 }`. The server makes the `key`: `content/trainers/<id>/<uuid>.<ext>`, `content/wins/<id>/<uuid>.<ext>` or `content/wins-news/<id>/<uuid>.<ext>` (`ext` is `jpg`, `png` or `heic`). The app puts the file to `uploadUrl` with exactly those `headers`.
2. `PUT .../photo` (or `.../news-photo`) with `{ "key": "..." }`. The key must be one the server made for **this** item and folder; the server asks storage for the file and keeps it only if it is there with the right type and a size from 1 byte to 10 MB (else **400**, as `PhotoFiles.check` answers today). It needs the item's alt text in both languages first (else **409 `alt_required`**). Answers 200 with the saved item (new `version`, new `photoUrl`). An earlier file stays in storage: the nightly clean-up only counts public photos (decision 0122).
3. `DELETE .../photo` takes it away (204, also when none); the alt text stays.

Code: `PhotoFolder` in `src/photos/photo-rules.ts` gains `content/trainers`, `content/wins` and `content/wins-news`, and `PHOTO_KEY` the matching start. A new `content/` key can never be accepted as a horse's or a member's photo, and the reverse. The database repeats it with a check like `horses_photo_key` (`starts_with(photo_key, 'content/trainers/' || id || '/')`, the extension, at most 200 characters). No SVG and no video. S3 permission for the API role is `PutObject` and `GetObject` under `content/` only (infra, the owner clicks it).

## 9. Errors

| Status | `errorCode` | When |
|---|---|---|
| 400 | none | a field breaks section 6, an extra key, or a body that is not the shape above |
| 400 | `reference_not_found` | a `horseId`, `trainerIds` or `horseIds` entry is not a shown horse or trainer |
| 400 | none | a photo `key` that is not this item's, not in storage, or the wrong type or size |
| 401 | none | signed out on an admin address |
| 403 | none | signed in but not the system admin |
| 404 | none | an id that does not exist, or is not a UUID |
| 409 | `version_conflict` | `expectedVersion` is older than the stored `version` |
| 409 | `name_taken` | a shown trainer or horse already has this name (create, edit or restore) |
| 409 | `win_exists` | a shown win has the same horse, day and English race name |
| 409 | `horse_in_use` | hiding a horse that a shown win uses |
| 409 | `horse_hidden` | restoring a win whose horse is hidden |
| 409 | `order_mismatch` | the ids of a reorder are not exactly the shown trainers of that country |
| 409 | `alt_required` | attaching a photo before its alt text exists in both languages |
| 409 | `limit_reached` | the caps of section 5 |
| 413 | none | body over 64 KB |
| 429 | none | too many requests |
| 429 | `daily_upload_limit` | asking for an upload link after 200 files or 5 GB that day |
| 503 | none | photo storage is not set up (as for the other photo addresses) |
| 503 | `translation_not_configured` | a trainer or a win was added or edited while the server has no translation key; nothing is saved |
| 503 | `translation_failed` | the translation service failed, timed out or answered something unusable; nothing is saved |

The app turns `version_conflict` into "Someone changed this. Reload." and the others into one short line in the save-problem words; it never shows `message`.

## 10. The admin record

Every successful write calls `recordAudit(tx, ...)` in the same transaction (the existing pattern, [security.md](./security.md)). The `audit_log_action` check gains `create`, `update` and `reorder` (it already has `hide` and `restore`).

| Change | `action` | `target_table` | `target_id` | `details` |
|---|---|---|---|---|
| Add a trainer, horse or win | `create` | `trainers`, `horses`, `wins` | the new id | `{}` |
| Edit one (`PATCH`, a trainer's horses, a photo set or removed, stable numbers) | `update` | `trainers`, `horses`, `wins`, `stable_facts` | the id | `{ "fields": ["reportEn", "marginAr"] }`: the names of the keys that really changed (`horses` for a trainer's list, `photo` or `newsPhoto` for a photo), never their values |
| Hide / bring back | `hide` / `restore` | the same tables | the id | `{}` |
| Reorder a country | `reorder` | `trainers` | the first id of the new order | `{ "country": "uk", "count": 5 }` |

The record never keeps any of the words (decision 0066). `stable_facts` has a UUID `id` made by the migration so it can be a `target_id`, and a one-row rule (a unique index on a constant). `GET /audit-log`: the `show` filter gains `content_changes` (the five actions above on the four content tables), with an optional `content` (`wins`, `team`, `horses`, `stable_numbers`; only with `content_changes`) for one table of them, and `hidden_or_restored` keeps including the hide and restore of content items. The entry's `target` for a content item is `null` (it names accounts only); the app writes the sentence from `action`, `targetTable` and, for a win or trainer, nothing more (R35).

## 11. What the database needs (for the migration slice)

Schema `content`: the five tables move there (`ALTER TABLE ... SET SCHEMA`), `content.horses`, `content.trainer_horses` (`trainer_id`, `horse_id`, `position`, primary key both ids) and `content.stable_facts` are new, `wins.horse_id` points at `content.horses`, every table has `updated_at` and `version int not null default 1`, trainers get `full_name_ar`, `bio_en/ar`, `photo_key`, `photo_alt_en/ar`, `position` (replacing `team_order`), wins get `going_en/ar`, `odds` (text, 1 to 20, no space at either end), `margin_en/ar`, `field_size`, `prize_aed`, `other_trainer_en/ar`, `photo_focus_x`, `photo_key`, `news_photo_key`, `news_photo_alt_en/ar`. The wins slice (B5) added `odds` and four more checks in one migration: a prize from 0 to 2,000,000,000 (`wins_prize_aed`), a length check for distance and jockey (`wins_distance_jockey_length`), no space at either end of any required or optional word (`wins_text_trimmed`), and the duplicate-win index. Each limit and both-or-neither rule above is a named check constraint (tested in `backend/test/database.e2e-spec.ts`). The first data is loaded by a seed script from the app's current static data (`mobile/src/lib/data`, `mobile/src/messages`), run by the owner against the development database: where the static `facts.surface` held more than the three surfaces ("Good-soft turf", "Sand", "All-weather (standard)") the seed maps to the nearest `surface` and keeps the rest in `goingEn/goingAr`; the 3 wins with a `newsPhoto` (Spareo, Karama, Majd) fill `news_photo_*`; the app's bundled photos are uploaded once by the owner (the owner makes every AWS change).

**Slugs of the seed (2026-12-20):** the seed sets every slug itself, and they are exactly the ones in the app's bundled snapshot (`mobile/src/lib/content/snapshot.json`), such as `antonio-cintra` and `al-leith-shadow-arn-2026`, because the app finds its bundled photo of a trainer or a win by slug and a different slug shows no photo. The unit test `src/database/content-seed/content-seed.data.spec.ts` compares the seed with the snapshot (slugs, names, countries, places, horses, win days, odds and trainers), so the two cannot drift apart. The first seed had made short slugs (`cintra`, `shadow`); the change file `20261220050856_content_slugs_match_the_app` renames them once where they exist (a second run changes nothing), so photos, edits and the record stay on the same rows.

**Arabic corrections (2026-12-26):** the seed only adds missing rows, so the change file `20261225230523_arabic_corrections` brings databases that are already filled up to the corrected Arabic. A word changes only where it still holds the old seed text, so anything the admin changed stays (test in `test/content-seed.e2e-spec.ts`). It changes Arabic only: a database filled before 24 December 2026 keeps the older facts (the shorter bios of the two co-trainers, "December 2025" in the bio of Al Laith's trainer, and two lower win counts) until the admin updates them in the app.

## 12. Tests the contract promises

Server (vitest, real database, own throw-away database): every route above per role (admin 2xx, owner and trainer 403, signed out 401); every limit and both-or-neither rule; strict extra keys; forbidden characters and script checks; `version_conflict`; `name_taken`, `win_exists`, `horse_in_use`, `horse_hidden`, `order_mismatch`, `alt_required`, `limit_reached`; slug kept on rename and suffixed on a clash; hidden rows never in `GET /content`; `GET /content` with no token, its headers, the ETag changing on edit, hide, restore and reorder, 304 on `If-None-Match`, photo links with `null` when storage fails; the photo flow with the stand-in storage; notifications created only when a win of a recent race is created (R40); one audit line per change with no words in it; the new check constraints. App: the reader drops each kind of bad row, the public call sends no pass, the snapshot parses with the reader, the 45-minute rule for `If-None-Match`. Files are named in [testing.md](./testing.md) when each slice lands.
