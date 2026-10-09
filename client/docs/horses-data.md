# Horses list (saved data)

[← back to the guide](./README.md)

**File:** `src/lib/horses.ts`

## What it is

The list of Al Leith Racing's horses, grouped under the trainer who has them — one group for the UAE and one for Europe (France and the UK; the Europe list is the France Galop trainer & horses list). It was copied from the owner's own lists. **Nothing on the website shows it yet**; it is saved so a horses section or page can be built from it later.

Right now it holds 30 horses in the UAE (Cintra & Olascoaga 15, Doug Watson 10, Ahmad Bin Harmash 3, Ahmed Al Mehairbi 1, Ibrahim Al Hadhrami 1) and 25 in Europe (Karl Burke 4, Audrey de Clerck 4, Fourcy 3, Reynier 3, Thomas-Demeaulte 3, Bietolini 3, Monfort 2, Watrigant 2, Bernard 1) — 55 horses at 14 stables in all.

## How it's written

Each entry has the country the stable is in (`uae`, `uk` or `france` — Karl Burke's horses are the UK ones), the trainer (using the same short names as the Team section — `cintra`, `burke`, …) and that trainer's horses. The About page and the homepage count their numbers from this list. A horse can carry the country letters the owner wrote next to it (for example `FR`, `IRE`, `USA`); some had none. Horse names are not translated.

## Things to confirm with the owner

- "Al Laith" (Ahmed Al Mehairbi) is spelled correctly — that is how race results list the horse. "Highh Country" (Doug Watson) is kept as written; it couldn't be found in public records, so the spelling is unconfirmed (it may be "High Country").
- The Europe list shows "Audrey" with four horses (Gelios, Irada, Samaya, Shelly); it is saved under Audrey de Clerck from the Team section. Her Team card calls her an "Equestrian" and mentions only her breaking-in centre — it may need updating now that she appears as a trainer on the list.

**To change it:** edit `src/lib/horses.ts` — add or remove a horse in its trainer's group.

**Libya (Leith Stable).** The home stable in Libya has over 50 horses (the owner's figure, October 2026). There is no trainer or horse list for it yet, so it is not in `src/lib/horses.ts`; it is counted in `LIBYA_STABLE` in `src/lib/stable-stats.ts` instead. That is why the site's totals read **105+ horses at 15 stables in 4 countries**: the 55 listed horses plus Libya's 50+. When the Libyan list arrives, add it to `horses.ts` and remove `LIBYA_STABLE`, and the "+" can go.
