# Horses list (saved data)

[← back to the guide](./README.md)

**File:** `src/lib/horses.ts`

## What it is

The list of Al Leith Racing's horses, grouped under the trainer who has them — one group for the UAE and one for Europe (France and the UK). It was copied from the owner's own lists. **Nothing on the website shows it yet**; it is saved so a horses section or page can be built from it later.

Right now it holds 30 horses in the UAE (Cintra & Olascoaga 15, Doug Watson 10, Ahmad Bin Harmash 3, Ahmed Al Mehairbi 1, Ibrahim Al Hadhrami 1) and 21 in Europe (Karl Burke 4, Fourcy 3, Reynier 3, Thomas-Demeaulte 3, Bietolini 3, Monfort 2, Watrigant 2, Bernard 1).

## How it's written

Each entry has the trainer (using the same short names as the Team section — `cintra`, `burke`, …) and that trainer's horses. A horse can carry the country letters the owner wrote next to it (for example `FR`, `IRE`, `USA`); some had none. Horse names are not translated.

## Things to confirm with the owner

- "Al Laith" (Ahmed Al Mehairbi) is spelled correctly — that is how race results list the horse. "Highh Country" (Doug Watson) is kept as written; it couldn't be found in public records, so the spelling is unconfirmed (it may be "High Country").
- Audrey de Clerck (Team section) has no horses in either list, because she runs a breaking-in centre rather than training racehorses.

**To change it:** edit `src/lib/horses.ts` — add or remove a horse in its trainer's group.
