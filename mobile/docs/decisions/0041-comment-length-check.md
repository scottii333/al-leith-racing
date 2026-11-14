# 0041 — Comment length is checked automatically

**State:** Accepted (owner's rule, 2026-11-14)   **Date:** 2026-11-14

**In plain words:** the rule "every code comment is at most 2 sentences" ([conventions.md](../conventions.md) rule 2) used to be checked only by people reading the code, and about 40 longer comments slipped through. Now a small script counts the sentences in every comment in `src/` and `npm run check` fails, naming the file and line, when one has more than 2. All existing comments were shortened in the same change.

## What we decided
- **`npm run comments:check`** runs `scripts/check-comments.mjs`, and `npm run check` runs it (so the automatic checks on GitHub run it too).
- It reads every `.ts` and `.tsx` file in `src/` and finds each comment: back-to-back `//` lines count as one comment, plus `/* */`, `/** */` and the `{/* */}` comments inside screens.
- A sentence ends with `.`, `!` or `?` straight after a word and before a space or the end. Dots that do not end a sentence are ignored: numbers (`1.5`), file names (`horses.ts`), web links, short forms (e.g., i.e., etc.) and anything in backticks.
- The counter lives in `scripts/comment-rules.js`, plain JavaScript with no packages, so Node runs it directly and Jest tests it (`scripts/comment-rules.test.js`; Jest now also looks in `scripts/`).
- An explanation that does not fit in 2 sentences goes in the feature's doc or a decision record, not in the code.

## Pros (what we gain)
- The rule enforces itself; nobody has to count sentences in review.
- No new package: about 90 lines of our own code, tested.
- The error names the file and line, so it is quick to fix.

## Cons and risks (what it costs)
- It counts by punctuation, not by meaning, so an unusual comment could be counted wrongly. The fix is to reword it (or to teach the counter, with a test).
- A little more time for `npm run check` (well under a second).

## Other options we turned down, and why
- **An ESLint plugin:** none of the well-known ESLint rules counts sentences, and adding a package for this needs the owner's approval and a weekly update to follow.
- **Checking in review only:** that is what let about 40 long comments in.

## Reconsider when
ESLint or the Expo lint settings gain a maintained rule for comment length, or the counter gets too many words wrong.
