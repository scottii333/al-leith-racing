# Translating English into Arabic

**In plain words:** when a trainer or the admin saves English text, the server turns it into Arabic once and stores both. The app's language switch only shows the stored text, so it never calls OpenAI. Why: [decision 0105](../../mobile/docs/decisions/0105-ai-translation-on-the-server.md).

**State (2026-12-21):** the trainer and win routes use it: adding or editing a trainer takes English only and the server stores the Arabic of the name, the bio and the photo description (`src/content/arabic-of.ts`, `src/content/trainers/trainer-translation.ts`); a win does the same for its 11 words (`src/content/wins/win-translation.ts`). Horses and the other forms follow, one at a time (issue #576). Person, horse and racecourse names are written in Arabic letters; numbers stay as written.

**Wording rules given to the model:** Al Leith Racing and Al Leith Racing Club stay in Latin letters, and a race's going is written in the feminine (جيدة، عادية) so it agrees with the surface word. A short list fixes the Arabic of common racing words, the same ones the app uses ([translations.md](../../mobile/docs/translations.md#arabic-racing-words)).

## How a later feature uses it

Import `TranslationModule`, inject `Translator`, and call `translateToArabic(text)` (one text gives one text) or `translateToArabic([a, b])` (a list gives a list, same order). Call it when saving, never when reading. It throws `TranslationError` with a `code`; the feature decides what the person sees (for example, save the English and say the Arabic is missing).

| Code | Meaning | Retried |
|---|---|---|
| `not_configured` | No `OPENAI_API_KEY` on this server | no |
| `invalid_input`, `input_too_long` | Empty text, or over 20 texts, 5,000 characters each, 12,000 in total | no |
| `timeout`, `network` | No answer in 20 seconds, or no connection | no |
| `rate_limited` | OpenAI said slow down (429 `rate_limit_exceeded` or `slow_down`) | yes, up to 3 tries |
| `provider_unavailable` | OpenAI answered 5xx | yes, up to 3 tries |
| `billing` | Other 429, such as no credit left | no |
| `auth`, `rejected` | Key refused (401, 403) or request refused (other 4xx) | no |
| `bad_output` | The answer was cut off, not the agreed JSON, or had the wrong number of texts | no |

## Files

| File | Job |
|---|---|
| `src/translation/translator.ts` | The `Translator` door, `TranslationError`, and `NoTranslator` (no key) |
| `src/translation/openai-translator.ts` | The OpenAI Responses API call, its rules, limits and retries |
| `src/content/arabic-of.ts` | Asks the translator, checks each answer has Arabic letters and fits its box, and turns a failure into 503 `translation_not_configured` or `translation_failed` |
| `src/content/wins/win-translation.ts` | Which English box of a win gets which Arabic box, and which boxes changed and must be translated again |
| `src/translation/translation.module.ts` | Picks the real or the empty translator from the settings |
| `src/translation/openai-translator.spec.ts` | Tests with a fake `fetch`; the real OpenAI is never called |

## Safety

- The key is read only from `OPENAI_API_KEY` and sent only in the request header. Errors have fixed messages: no key, headers, request or OpenAI text.
- The text is sent as data inside a JSON object, with a rule to ignore any instruction inside it. The answer must match a JSON shape or it is refused.
- OpenAI gets `store: false`. Text still goes to OpenAI, so the Privacy Policy and the store privacy forms must say so before this goes live.
