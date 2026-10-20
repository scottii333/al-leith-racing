# Site search

[← back to the guide](./README.md)

**Files:** `src/components/layout/SearchTrigger.tsx` (the search window), `src/lib/search-index.ts` (what can be found), `src/lib/search-match.ts` (how typed words are matched), `src/app/api/search/[locale]/route.ts` (hands the list to the browser), words in the translation files under `search`

## What it does

The magnifying-glass button in the header opens a search window. Before you type, it shows the **five latest race reports**, newest first ("Latest race reports"), each opening that report on the News page. As you type, it searches the site's actual content and groups what it finds:

| Group | What's in it | Where a result takes you |
|---|---|---|
| **Pages** | The seven pages in the menu | That page |
| **Race reports** | One report per win ("Miss Yechance wins at ParisLongchamp"), with the date and race | That report on the [News page](./news-page.md) |
| **Wins** | Every win by race name, with the horse, racecourse and date | That win's card on the [Achievements page](./achievements-page.md) |
| **Team** | Every trainer, with their role | Their card on the [Team page](./team-page.md) |

Each group shows its best five matches. Results whose title matches come first; a result can also be found by words that aren't shown, such as the jockey's name in a race note or a trainer's country.

**Horses are hidden from search for now**, because the Team page no longer lists them under each trainer. The code is commented out in `search-index.ts` (restore it, and `...horses` in the return, to bring the group back).

Everything comes from the same lists the pages use (the wins list and the team), so a new win or trainer becomes searchable by itself. Nothing is typed in twice.

## Typing tips it handles

- **Every word counts:** "vercors meydan" finds only results with both words.
- **Accents are optional:** "jerome" finds "Jérôme Reynier".
- **Arabic spelling variants:** "احمد" finds "أحمد"; vowel marks and the long-stroke letter are ignored.
- **English names on the Arabic site:** typing "Karl Burke" on the Arabic site finds "كارل بيرك".
- The typed words are highlighted in each result's title.

## Keyboard

- **Enter** opens the first result.
- **Arrow down** moves from the search box into the results, **up/down** moves between them, and **up** from the first result goes back to the box.
- **Escape** or the **Close** button closes the window.
- Screen readers hear how many results there are as you type.

## Speed

The list of things to search (about 20 KB) is not part of any page. It is fetched only when someone hovers over, focuses or opens the search button, then reused for the rest of the visit. It is built once per language when the site is built, so it's served as a ready-made file.

## Language and layout details

- On phones the window fills most of the screen; a long list of results scrolls inside it, while the search box and Close button stay put.
- The window stays light in dark mode, like the WhatsApp window.

## Tests

`tests/e2e/search.spec.ts` checks that the list is only fetched once search is opened, that a horse's name still finds its race reports and wins (with the words highlighted and the result count announced), that a win, a report and a trainer each open the right spot on the right page, that accents are optional, the arrow keys and Enter, and Arabic (Arabic or English names, letters with or without the hamza). `tests/e2e/header.spec.ts` checks the window opens on the five latest race reports (in English and Arabic), finds pages as you type, and says when nothing matches. `tests/e2e/search.spec.ts` also checks that a latest report opens on the News page. `tests/e2e/search.mobile.spec.ts` checks it fits a phone.

The test that a horse result opens its trainer is marked `test.skip` while horses are out of search.
