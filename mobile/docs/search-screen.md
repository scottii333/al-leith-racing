# Search screen

**In plain words:** the Search page, opened from the Search button beside the bell on Home (it was a tab until 2026-12-15, [decision 0059](./decisions/0059-public-menu-sign-in-and-search.md)). The search box is ready to type in as soon as it opens. People type a horse, a trainer, a race or a place, and the matching **wins and trainers** appear as photo cards. Chips above the cards (**All**, **Wins**, **Team**, each with a count) narrow the list. The owner chose this design ("option B, photo cards") on 2026-11-07 from three previews.

## What the person sees and can do

1. **Before typing:** a short line explaining what can be searched.
2. **While typing:** the cards update with every letter. Capital letters do not matter, and every word typed must match (so "Miss Yechance" finds her, "Miss Nobody" finds nothing).
3. **The chips:** "All 6 · Wins 5 · Team 1" (for "Yechance"). A chip with nothing in it is not shown. A new search always starts on All, so a chip chosen earlier never hides new results.
4. **The cards,** two per row on phones and three on tablets:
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

The words come from the app's own data and translation files, so Arabic searches work on the Arabic words. Everything is on the phone: no internet is needed and nothing is sent anywhere.

## Flow (what a tap does)

```mermaid
flowchart LR
  tab["Tap Search on Home"] --> bar["Type in the search bar (keyboard ready)"]
  bar --> find["Matching trainers, then wins (src/features/search)"]
  find --> chips["Chips: All / Wins / Team"]
  chips --> cards["Photo cards"]
  cards -->|"tap a win"| report["Race report /win/[key]"]
  cards -->|"tap a trainer"| sheet["Trainer sheet /trainer/[key]"]
```

## Parts and where they live

| Part | File | Job |
|---|---|---|
| The route and its header | `src/app/search.tsx` | Shows the screen and sets its header (see-through on iPhone, solid on Android), so the system can draw its search bar |
| The screen | `src/features/search/search-screen.tsx` | Search bar, chips, the grid of cards, the messages, and what a tap opens |
| Finding and filtering (with tests) | `src/features/search/search-results.ts` | Which wins and trainers match, the chip counts. Tested in `search-results.test.ts` |
| The chips | `src/features/search/search-chips.tsx` | All, Wins, Team |
| One card | `src/features/search/result-card.tsx` | The photo card for a win or a trainer |
| Matching words | `src/lib/search-match.ts` | "Every word typed appears somewhere", ignoring capitals |
| Every word | `src/messages/en.json`, `ar.json` (`search.*`) | See [translations.md](./translations.md) |

## Looks right for everyone

- The list draws only the cards on screen, so it stays fast as wins and trainers grow.
- Screen readers read each card as one button with all its words, and each chip says whether it is selected.
- Chips and cards are at least 44 points tall to tap.

## What was checked, and what was not

- **Checked (2026-11-07):** `npm run check` (93 tests, 6 of them for search). iPhone 18 Pro simulator, English, light: typing "Yechance" shows Karl Burke and five wins, the chips filter, and tapping Karl Burke opens his sheet. Maestro `.maestro/search.yaml` passes.
- **Not checked yet:** dark mode, Arabic, larger text, Android and tablets on a simulator (part of the full device check before a release).
