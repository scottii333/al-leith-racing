# Words review (Arabic against English)

> **In plain words:** a helper that reads every fixed word of the app in English and in Arabic, asks an AI model whether the Arabic says the same thing in natural Modern Standard Arabic, and writes a list of the doubtful ones. It only gives advice: **Claude checks each suggestion before a word changes** (no hired Arabic reader, owner 2026-12-26), and the tool never changes `en.json` or `ar.json`.

## What it checks

1. **Free local checks** (no AI, no cost): both files have the same keys, the placeholders such as `{count}` or `{name}` are the same in both, and the Arabic has Arabic letters (brand names, Face ID, Touch ID and placeholders-only text are fine). Arabic plural forms (`.two`, `.few`...) may have no `{count}`.
2. **AI review**: the words go in batches of 60 pairs to the OpenAI Responses API. For each key the answer is `ok`, `suggest` (understandable, a better wording exists) or `wrong`, with a short reason and a suggested Arabic text. The prompt keeps brand, horse, racecourse and person names as written, treats the words strictly as data, and says the app is a horse-racing app in the UAE.

## How to run

From `mobile/`:

```
npm run words:review
```

This is the same as `node --env-file=../backend/.env scripts/review-words.mjs`. The key `OPENAI_API_KEY` is read from the environment only, and the model from `OPENAI_TRANSLATION_MODEL` (default `gpt-6.1-terra`). Without a key the tool stops with a short message and calls nothing. The terminal shows only counts and the report path, never the key.

The report is `mobile/.words-review/report.md` (ignored by git): a table with key, English, current Arabic, verdict, reason and suggestion, worst first.

## Good to know

- **Manual only.** It is not in `npm run check`, not in CI and not in the app.
- **Cost.** About 1,175 short pairs in about 20 requests with low reasoning effort: a small amount, in the order of cents. The exact use shows on the OpenAI usage page. Nothing is stored on OpenAI's side (`store: false`).
- **Errors.** A "slow down" answer (429) is retried with waiting. A billing or sign-in error stops at once and is never retried.
- **Not a truth machine.** The AI can be wrong or too picky. Claude checks each line of the report; only then does `ar.json` change.

The code is in `scripts/review-words.mjs` (the command) and `scripts/words-review-rules.js` (the checks, batches and report, with tests that never call the real service).
