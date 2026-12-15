# 0065 — Words on screen are short and said once, checked automatically

**State:** Accepted (owner's rule, 2026-12-15)   **Date:** 2026-12-15

**In plain words:** long explanations, slogans and repeated lines make an app look generic, as if a machine wrote it. The owner set a rule: words on screen are short, on point and said once. The limits are in [conventions.md](../conventions.md) rule 9, and a small script checks every word in the app's words file, so `npm run check` fails when a new text breaks them.

## What we decided

- **The limits:** a button 1 to 3 words, a title at most 4, other labels at most 6, a note one sentence of at most 12 words, an explanation or error at most 2 sentences and 16 words. No filler or advert words, no exclamation marks, long dashes or emoji. The same words on two screens come from one shared key.
- **`npm run words:check`** runs `scripts/check-words.mjs`, and `npm run check` runs it, so the automatic checks on GitHub run it too.
- The rules live in `scripts/word-rules.js`, plain JavaScript with no packages, tested in `scripts/word-rules.test.js`, the same way as the comment check ([decision 0041](./0041-comment-length-check.md)).
- It knows the kind of each text from its key (`title`, `note`, a name that starts with an action word such as `save` or `sendAll`, anything under `tabs.`) and from its last mark (. ? or ! means a sentence; … is only a pause).
- **Published facts may be longer and may repeat:** every word under `wins.*` and `team.members.*`, the text sent through the share sheet, and photo descriptions that only screen readers say aloud. The filler and marks rules still apply to them.
- **Older words:** the 53 keys that broke the rule on 2026-12-15 are listed in `scripts/words-to-shorten.json`, each with what it breaks. They are shortened screen by screen, each shown on the design canvas first because those screens were already approved. A listed text may only get shorter: the check fails when it gets longer or breaks a new rule, and when it is fixed or gone, so the list only shrinks.
- **What the script cannot see:** whether two lines on the same screen say the same thing in different words. That stays in the design review ([design-system.md](../design-system.md)).

## Pros (what we gain)

- The rule enforces itself on every change, for people and AI helpers alike.
- No new package: about 200 lines of our own code, tested.
- The error names the key and the limit, so it is quick to fix.

## Cons and risks (what it costs)

- It counts words, not meaning: a short text can still be unclear, and a key with an unusual name may be checked as the wrong kind. The fix is to rename the key or teach the script, with a test.
- The limits are on the English. Arabic is only checked for marks (exclamation marks, long dashes, emoji), because word counts differ between the two languages.
- 53 older texts wait on the list until their screens are shortened.
- The words iOS shows when it asks for a permission (photos, Face ID) live in `app.json`, not in `src/messages`, so the script does not see them; they are kept short by review.

## Other options we turned down, and why

- **Checking in review only:** that is how the long texts got in.
- **Shortening all 53 texts in the same change:** they sit on screens the owner already approved, so each change is shown on the design canvas first, one screen at a time.
- **A lint or writing tool from npm:** the well-known ones check English style in documents, not the length of app labels by kind, and a new package needs the owner's approval and weekly updates.

## Reconsider when

The list is empty (then remove the list and its code), or the limits block a text the owner wants on screen.
