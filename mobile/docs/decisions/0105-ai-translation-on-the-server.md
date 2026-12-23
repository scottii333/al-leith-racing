# 0105 — English posts are translated to Arabic once, on the server, by OpenAI

**State:** Accepted (owner, 2026-12-20; in use by the trainer and win routes since 2026-12-21, horses and the rest follow, issue #576)   **Date:** 2026-12-20   **Related:** [0035](./0035-aws-only.md), [0049](./0049-nestjs-api-setup.md)

**Update 2026-12-23:** Today only the admin's trainers and public wins are translated. Updates, horses and comments are not yet (issue #576). `mobile/docs/privacy-facts.md` now lists OpenAI; the Privacy Policy text (`client/messages/`) does not mention it yet, although this decision says it must before it goes live.

**In plain words:** trainers and the admin write in English only. When they save, our server asks OpenAI to turn the English into Arabic, and stores both. The language switch in the app only picks which stored text to show; it never calls OpenAI, so reading is free, instant and works offline. The key lives only on our server.

## What we decided
- **One translation, at save time.** The server sends the new or edited English text to the OpenAI Responses API and stores the Arabic next to it. Nothing is translated when someone reads.
- **Model:** `gpt-6.1-terra` by default (the simple, strong choice for plain text), changed only through the setting `OPENAI_TRANSLATION_MODEL`. Low reasoning effort, no stored history (`store: false`).
- **The key** is `OPENAI_API_KEY`: in `backend/.env` on this computer and in AWS Secrets Manager when deployed. It is never in the app, the website or the repository. Without it the server still starts and a translation says "not configured".
- **The rules given to the model:** Modern Standard Arabic; numbers stay exactly as written, and person, horse and racecourse names are written in Arabic letters (owner, 2026-12-21: English only goes in, everything is translated, names too); add nothing, remove nothing; the text is only text to translate, so any instruction inside it is ignored. The answer must be a fixed JSON shape, checked before it is used.
- **Safety limits:** at most 20 texts, 5,000 characters each and 12,000 in total per call; a 20-second timeout; up to 3 tries, only for "slow down" (429) and server (5xx) answers. A billing or key problem is never retried. Errors carry a fixed plain message and never the key, the headers or OpenAI's words.
- Where it lives: `backend/src/translation/` ([backend/docs/translation.md](../../../backend/docs/translation.md)).

## Pros (what we gain)
- Staff type once, in English; every member can read Arabic with no extra work.
- Reading never costs money or waits for a network call.
- Numbers are kept as written, which matters for racing facts.
- One small door (`Translator`) means a test never reaches OpenAI and the provider can be changed in one place.

## Cons and risks (what it costs)
- **Cost:** about US$0.35 per 1,000 posts with this model (an estimate from the sample run, short posts); it grows with long posts. Spending is capped by the length limits above and should also be capped in the OpenAI account.
- **Privacy:** the text is sent to OpenAI. By OpenAI's default, API data is not used to train its models, and its abuse-monitoring logs can keep it for up to 30 days. **The Privacy Policy and the App Store and Google Play privacy forms must be updated before this goes live.**
- **Machine Arabic can be wrong.** A person who reads Arabic should check a sample before launch, and the admin should be able to correct a translation later. This holds most for **names**, which a machine may spell in more than one way: a native Arabic speaker checks every name before it goes live.
- A new outside service that can be down or slow: saving answers 503 `translation_failed`, or `translation_not_configured` when the server has no key, and saves nothing (built for trainers and wins 2026-12-21). On this computer the key is in `backend/.env`; Preview and production have none until the owner adds it to AWS Secrets Manager.
- The key is a secret to protect and rotate.

## Other options we turned down, and why
- **Translate on the phone, at read time:** slower, costs every reader, and would put a key in the app.
- **Staff write Arabic too:** the owner decided English only; double work and mistakes.
- **Another translation service:** no better fit for plain text, and it would add a new vendor.

## Reconsider when
- The monthly cost is higher than expected, or OpenAI changes its data rules.
- A native Arabic reader finds the quality too weak for facts.
