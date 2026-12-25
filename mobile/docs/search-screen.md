# Search screen

**In plain words:** the Search page, opened from the Search button beside the bell on Home (it was a tab until 2026-12-15, [decision 0059](./decisions/0059-public-menu-sign-in-and-search.md)). The search box is ready to type in as soon as it opens. Before typing, **quick picks** show what can be found: short rows of horses, trainers and places to tap. People tap a pick or type a horse, a trainer, a race or a place, and the matching **wins and trainers** appear as photo cards. Chips above the cards (**All**, **Wins**, **Team**, each with a count) narrow the list. The owner chose this design ("option B, photo cards") on 2026-11-07 from three previews, and the quick picks ("option A, quick picks as chips", page "Search before typing (15 Dec)" on the design canvas) on 2026-12-15.

## What the person sees and can do

1. **Before typing:** "Search" is said once, as the hint inside the search bar (the header shows only the Back button). Below it, three sections of chips, each at most 6:
   - **Horses:** the horses with the most wins first; the same number of wins puts the newest win first. Each chip has a small round photo of the horse's newest win that has one, or the logo when none has.
   - **Trainers:** in the Team page's order (the UAE trainers, then France, then the UK), each with a portrait. A trainer with no portrait yet is left out.
   - **Places:** the racecourses where the horses won, each once, the most wins first, with a pin. A UAE racecourse (Meydan, Abu Dhabi, Jebel Ali, Al Ain, Sharjah) gets a solid pin in its own colour from the Races tab (`venue-*` in [design-system.md](./design-system.md)); other places keep a plain grey pin (owner's choice, 2026-12-16).

   Tapping a chip puts its words in the search bar, puts the keyboard away and shows the results, as if they had been typed. Clearing the search (or Cancel) brings the picks back.
2. **While typing:** the cards update with every letter. Capital letters do not matter, and every word typed must match (so "Miss Yechance" finds her, "Miss Nobody" finds nothing).
3. **The chips:** "All 6 · Wins 5 · Team 1" (for "Yechance"). A chip with nothing in it is not shown. A new search always starts on All, so a chip chosen earlier never hides new results.
4. **The cards,** two per row:
   - **A win:** the win's photo (with a "Group 1" gold label or a "Group 2/3" label when it was a Group race), the horse, the race, and the place and date.
   - **A trainer:** their portrait with a "Team" label, their name, the horse they are known for ("Trains Miss Yechance") and their role and country.
5. **Tapping a card:** a win opens its race report; a trainer opens their sheet, the same one as on the Team tab.
6. **Nothing found:** "No Search Results", with the word that was typed.

Trainers come first in the results: there are few of them, and someone typing a name usually wants the person.

## What can be found

| Kind | Found by |
|---|---|
| Wins | Horse, race name, place, race type (for example "Handicap · UAE") |
| Trainers | Name, role and country (for example "Trainer · UK"), the horse they are known for |

The words come from the public content (`usePublicContent`, see [data-flow.md](./data-flow.md) section 9), in the app's language, so Arabic searches work on the Arabic words. The copy of the content inside the app is used until our server answers, so Search works with no internet and nothing typed is ever sent anywhere.

## Flow (what a tap does)

```mermaid
flowchart LR
  tab["Tap Search on Home"] --> picks["Quick picks: Horses, Trainers, Places"]
  tab --> bar["Type in the search bar (keyboard ready)"]
  picks -->|"tap a chip: its words go in the bar"| bar
  bar --> find["Matching trainers, then wins (src/features/search)"]
  find --> chips["Chips: All / Wins / Team"]
  chips --> cards["Photo cards"]
  cards -->|"tap a win"| report["Race report /win/[key]"]
  cards -->|"tap a trainer"| sheet["Trainer sheet /trainer/[key]"]
```

## Parts and where they live

| Part | File | Job |
|---|---|---|
| The route and its header | `src/app/search.tsx` | Shows the screen and sets its header (see-through glass on iPhone with iOS 26 or newer, solid on older iPhones and on Android), so the system can draw its search bar |
| The screen | `src/features/search/search-screen.tsx` | Search bar, chips, the grid of cards, the messages, and what a tap opens |
| Finding and filtering (with tests) | `src/features/search/search-results.ts` | Which wins and trainers match, the chip counts. Tested in `search-results.test.ts` |
| The chips | `src/features/search/search-chips.tsx` | All, Wins, Team |
| Quick picks (with tests) | `src/features/search/quick-picks.ts` | Which horses, trainers and places show before typing, in what order, at most 6 each; a UAE racecourse is recognised by its English name. Tested in `quick-picks.test.ts` |
| The quick picks on screen | `src/features/search/quick-picks-view.tsx`, `quick-pick-chip.tsx` | The three sections, and one chip: a filled pill with a round photo or a pin |
| One card | `src/features/search/result-card.tsx` | The photo card for a win or a trainer |
| Matching words | `src/lib/search-match.ts` | "Every word typed appears somewhere", ignoring capitals and accents (also used by the Trainers, Horses and Races searches) |
| Every word | `src/messages/en.json`, `ar.json` (`search.*`) | See [translations.md](./translations.md) |

## Looks right for everyone

- The list draws only the cards on screen, so it stays fast as wins and trainers grow.
- Screen readers read each card as one button with all its words, and each chip says whether it is selected.
- Chips and cards are at least 44 points tall to tap. Quick-pick chips wrap onto more lines rather than scroll sideways, so every pick can be seen, also with larger text.
- The quick picks are filled pills (the `field` colour, as in [decision 0070](./decisions/0070-filled-input-fields.md)); their photos are hidden from screen readers, which read each chip as one button with its words. Each section name (Horses, Trainers, Places) is read as a heading.
- A tap on a chip works with the keyboard up (`keyboardShouldPersistTaps="handled"`), and dragging the list puts the keyboard away.

## Screen readers

The header has no title words any more, so "Search" is not said three times. The screen keeps its name (`title`) for the system. On iPhone, VoiceOver starts on the Back button ("Al Leith Racing, Back") and the search field says "Search, search field" from its hint; when the box is ready to type in, VoiceOver reads it as the field being edited. On Android, TalkBack reads the search box as "Search, edit box" from the same hint.

## What was checked, and what was not

- **Checked (2026-11-07):** `npm run check` (93 tests, 6 of them for search). iPhone 18 Pro simulator, English, light: typing "Yechance" shows Karl Burke and five wins, the chips filter, and tapping Karl Burke opens his sheet. Maestro `.maestro/search.yaml` passes.
- **Not checked yet:** dark mode, Arabic, larger text, Android and tablets on a simulator (part of the full device check before a release).
