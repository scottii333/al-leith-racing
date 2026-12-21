# 0111 — The OpenAI key lives in Secrets Manager, one secret in the `api` stack

**State:** Accepted (owner, 2026-12-21)   **Date:** 2026-12-21   **Updates:** [0105](./0105-ai-translation-on-the-server.md) (where the key is kept when deployed)

**In plain words:** the server writes the Arabic of trainers and wins with OpenAI, so it needs OpenAI's key. In AWS the key is kept in Secrets Manager, in a secret called `alr/<place>/api/openai-key`. The code creates the empty box; the owner puts the real key in by hand, and nobody else ever sees it.

## What we decided

- The `api` stack makes the secret `alr/<place>/api/openai-key` for every place (development is not deployed from here).
- The server's task gets it as `OPENAI_API_KEY` when the task starts. Our code never calls Secrets Manager.
- The code fills the box with a throwaway random value so the server can start. Until the owner replaces it, saving a trainer or win answers "Could not translate. Try again." and saves nothing.
- The owner types the real key with `read -s`, so it is never shown or kept in the shell's history. Claude only checks the secret's name and description.
- The owner also sets a monthly spending limit in OpenAI's own settings.

## Pros

- No key in the repository, the app or the task's plain settings.
- The server starts even before the key is there, so a deploy never fails because of it.
- A different key per place, each with its own limit.

## Cons and risks

- The key does not rotate by itself: the owner replaces it by hand and restarts the server.
- The server reads the key only when a task starts, so a new key needs a restart.
- Until the real key is put in, translating fails in a clear, harmless way (nothing is saved).

## Other options we turned down, and why

- **No value at all:** a task whose secret has no value cannot start, so the deploy would break the server.
- **The key as a plain setting or in GitHub:** a key must never sit in the task definition or the repository.
- **Our own code reading Secrets Manager:** one more permission and one more place that can break; ECS already does it safely at start.

## Reconsider when

OpenAI offers short-lived keys, or the monthly limit is hit often enough to want an alarm on spending.
