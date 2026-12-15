/** Why a call to our API gave nothing back, in words a screen turns into a message. */
export type ApiProblem = 'no-pass' | 'signed-out' | 'refused' | 'network' | 'unavailable';

export type ApiAnswer = { ok: true; data: unknown } | { ok: false; problem: ApiProblem };

export type ApiClientParts = {
  /** Our API's address, or nothing when this build has none. */
  baseUrl: string | undefined;
  /** The Cognito pass for this person, or nothing when nobody is signed in. */
  getPass: () => Promise<string | undefined>;
  fetch?: typeof fetch;
  timeoutMs?: number;
};

/** Long enough for a slow phone network, short enough that a stuck call does not spin forever. */
const TIMEOUT_MS = 15_000;

function problemFor(status: number): ApiProblem {
  if (status === 401) return 'signed-out';
  if (status >= 500) return 'unavailable';
  return 'refused';
}

/**
 * Calls our API with the person's Cognito pass. The answer is not trusted yet: each caller checks
 * its shape before using it.
 */
export function createApiClient(parts: ApiClientParts) {
  const send = parts.fetch ?? fetch;
  const timeoutMs = parts.timeoutMs ?? TIMEOUT_MS;

  return async function get(path: string): Promise<ApiAnswer> {
    // A path must stay on our API: one without a leading slash could join the address to another host.
    if (!parts.baseUrl || !/^\/(?!\/)/.test(path)) return { ok: false, problem: 'unavailable' };
    const pass = await parts.getPass();
    // Kept apart from a 401: a pass that could not be renewed offline is not a refusal by our API.
    if (!pass) return { ok: false, problem: 'no-pass' };
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), timeoutMs);
    try {
      const response = await send(`${parts.baseUrl}${path}`, {
        headers: { Authorization: `Bearer ${pass}`, Accept: 'application/json' },
        signal: stop.signal,
      });
      if (!response.ok) return { ok: false, problem: problemFor(response.status) };
      return { ok: true, data: await response.json() };
    } catch {
      // No internet, a timeout and an answer that is not JSON all mean: try again later.
      return { ok: false, problem: 'network' };
    } finally {
      clearTimeout(timer);
    }
  };
}
