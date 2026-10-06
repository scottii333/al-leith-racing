# Achievements list (saved data)

[← back to the guide](./README.md)

**File:** `src/lib/achievements.ts` (the facts) and `messages/en.json` / `messages/ar.json` under `achievements` (the words)

## What it is

The complete list of Al Leith Racing's wins that could be confirmed in public race records — official results, the Emirates Racing Authority, France Galop, Racing Post and press releases — oldest first. Each win has a link to where it was checked.

The homepage's "Featured Wins" only shows the biggest ones, newest first (the file itself stays oldest first — the homepage flips the order). The rest are kept for the Achievements page, which isn't built yet.

## How it decides what's "featured"

Each win has a yes/no switch called `bigAchievement`. If it's `true`, the win appears in Featured Wins on the homepage; if it's `false`, it's only in the full list. To feature a win or take one off the homepage, flip that switch — nothing else needs to change.

## What's in it now (October 2026)

| Date | Horse | Win | Featured? |
|---|---|---|---|
| 18 Dec 2025 | Al Laith | UAE Breeders' Cup for Arabian Purebreds, Abu Dhabi (AED 500,000) | Yes |
| 9 Jan 2026 | Miss Yechance | DP World Express Handicap, Meydan | No |
| 16 Jan 2026 | Antrim | Azizi Milan Handicap, Meydan | No |
| 6 Mar 2026 | Vercors | Emaar Velocity Handicap, Meydan | Yes |
| 15 Mar 2026 | Al Leith Thunder | ESS Maiden Cup, Jebel Ali | Yes |
| Aug 2026 | Miss Yechance | Sprint handicap at York's Ebor meeting | No |
| 19 Sep 2026 | Miss Yechance | Group 3 World Trophy, Newbury | Yes |
| 4 Oct 2026 | Miss Yechance | Group 1 Prix de l'Abbaye, ParisLongchamp (also earned a Breeders' Cup Turf Sprint place) | Yes |

Al Laith's write-up also mentions his whole career: 12 wins from 25 starts and AED 1,637,400 in prize money (Emirates Racing Authority, October 2026).

## How each win is written

- **In the data file:** a short name (`key`), the horse, the date, the country, the Group level when it was a Group race (`grade`, used to count Group 1 wins in the About section), the trainers (using the Team section's short names, when they're on the team), the `bigAchievement` switch, which stand-in photo to use, and the source links. When only the month is known (the York win), the date is just year and month.
- **In the translation files:** the category ("Group 1 · France"), the race, the venue and a one-line note, in English and Arabic. The photo descriptions are listed once per photo under `achievements.photos`.

## Left out on purpose

- **Breeders' Cup Turf Sprint "win"** — winning the Abbaye earned the place; it's part of that win, not a separate one.
- **Laith (Jérôme Reynier)** — finished third (not first) in a handicap at ParisLongchamp on 4 October 2026.
- **Jouncy** — his only win (Goodwood, July 2024) came before the Al Leith records.
- **Honest Desert** (Meydan, 6 March 2026) — trained by Ahmad Bin Harmash, but the records found don't confirm Al Leith Racing as the owner.
- **Older wins of Vercors, Antrim and Al Laith** — their career totals include races without a confirmed date, owner or name.

## Things to confirm with the owner

- The York race's exact name and date (only "a valuable 5-furlong handicap at the Ebor meeting, August 2026" was found).
- Al Leith Thunder's trainer: official results list **Musabbeh Al Mheiri**, so that's what the win says — but the Team section treats him and Ahmed Al Mehairbi as the same person, so his name isn't linked to a Team card.

**To add a win:** add it to `src/lib/achievements.ts` in date order, then add its words under `achievements.items` in both translation files. A check in the test suite (`tests/e2e/achievements-data.spec.ts`) fails if a win is missing its English or Arabic words, is out of date order, or has no source.
