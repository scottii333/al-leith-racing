import {
  type ApiProblem,
  exchange,
  problemFor,
  type PublicClientParts,
  staysOnApi,
} from '@/lib/api/client';

export type VisitorAnswer = { ok: true } | { ok: false; problem: ApiProblem };

/**
 * Sends one JSON message to an address that anyone may use, with no Cognito pass and no
 * Authorization header, such as a visitor's phone asking for new-win pushes. It never sends a pass,
 * so it cannot leak one.
 */
export function createVisitorClient(parts: PublicClientParts) {
  const send = parts.fetch ?? fetch;
  const timeoutMs = parts.timeoutMs ?? 15_000;

  return async function callVisitor(path: string, body: unknown): Promise<VisitorAnswer> {
    if (!parts.baseUrl || !staysOnApi(path)) return { ok: false, problem: 'unavailable' };
    return exchange<VisitorAnswer>(
      { send, timeoutMs },
      `${parts.baseUrl}${path}`,
      {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      async (response) =>
        response.ok ? { ok: true } : { ok: false, problem: problemFor(response.status) },
    );
  };
}
