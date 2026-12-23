# Horses list (saved data)

[← back to the guide](./README.md)

**File:** `src/lib/horses.ts`

## What it is

The list of Al Leith Racing's horses, grouped under the trainer who has them — one group for the UAE and one for Europe (France and the UK; the Europe list is the France Galop trainer & horses list). It was copied from the owner's own lists. The Team page's scrolling line shows every horse name, and the Home, About and Team pages count their numbers from it; the Team page's list of horses under each stable is hidden for now.

Right now it counts 29 horses in the UAE (Cintra & Olascoaga 13, Doug Watson 8, Ahmad Bin Harmash 3, Tahnon Helal Alalawi 2, Ibrahim Al Hadhrami 2, Ahmed Al Mehairbi 1) and 21 in Europe (Karl Burke 4, Fourcy 4, Thomas-Demeaulte 4, Reynier 3, Bietolini 2, Monfort 2, Watrigant 2) — 50 horses at 13 stables in all. For Cintra & Olascoaga, Watson, Al Hadhrami, Thomas-Demeaulte and Bietolini the count is the owner's figure (December 2026, the optional `count` of the entry) and differs from the names listed under them, which are not complete; the site shows the count.

## How it's written

Each entry has the country the stable is in (`uae`, `uk` or `france` — Karl Burke's horses are the UK ones), the trainer (using the same short names as the Team section — `cintra`, `burke`, …) and that trainer's horses. The About page and the homepage count their numbers from this list. A horse can carry the country letters the owner wrote next to it (for example `FR`, `IRE`, `USA`); some had none. Horse names are not translated.

## Things to confirm with the owner

- "Al Laith" (Ahmed Al Mehairbi) is spelled correctly — that is how race results list the horse. "Highh Country" (Doug Watson) is kept as written; it couldn't be found in public records, so the spelling is unconfirmed (it may be "High Country").

**To change it:** edit `src/lib/horses.ts` — add or remove a horse in its trainer's group.

**Libya (Leith Stable).** The home stable in Libya has over 50 horses (the owner's figure, October 2026). There is no trainer or horse list for it yet, so it is not in `src/lib/horses.ts`; it is counted in `LIBYA_STABLE` in `src/lib/stable-stats.ts` instead. That is why the site's totals read **100+ horses at 14 stables in 4 countries**: the 50 counted horses plus Libya's 50+. When the Libyan list arrives, add it to `horses.ts` and remove `LIBYA_STABLE`, and the "+" can go.
