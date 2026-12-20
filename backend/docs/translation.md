# Translating English into Arabic

**In plain words:** when a trainer or the admin saves English text, the server turns it into Arabic once and stores both. The app's language switch only shows the stored text, so it never calls OpenAI. Why: [decision 0105](../../mobile/docs/decisions/0105-ai-translation-on-the-server.md).

**State (2026-12-20):** the translator is built and wired into `AppModule`, but no address uses it yet.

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
| `src/translation/translation.module.ts` | Picks the real or the empty translator from the settings |
| `src/translation/openai-translator.spec.ts` | Tests with a fake `fetch`; the real OpenAI is never called |

## Safety

- The key is read only from `OPENAI_API_KEY` and sent only in the request header. Errors have fixed messages: no key, headers, request or OpenAI text.
- The text is sent as data inside a JSON object, with a rule to ignore any instruction inside it. The answer must match a JSON shape or it is refused.
- OpenAI gets `store: false`. Text still goes to OpenAI, so the Privacy Policy and the store privacy forms must say so before this goes live.
