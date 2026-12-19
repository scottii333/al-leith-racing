import { isRulesRefusal } from '@/lib/api/rules-refusal';

/** Why a call to our API gave nothing back, in words a screen turns into a message. */
export type ApiProblem =
  'no-pass' | 'signed-out' | 'refused' | 'not-found' | 'conflict' | 'network' | 'unavailable';

export type ApiAnswer = { ok: true; data: unknown } | { ok: false; problem: ApiProblem };

/** What a list's loader throws when our API gave nothing, so the shared rules can tell a passing problem from a refusal. */
export class ApiFailure extends Error {
  readonly problem: ApiProblem;

  constructor(problem: ApiProblem) {
    super(`Our API gave nothing back: ${problem}`);
    this.name = 'ApiFailure';
    this.problem = problem;
  }
}

export type ApiClientParts = {
  /** Our API's address, or nothing when this build has none. */
  baseUrl: string | undefined;
  /** The Cognito pass for this person, or nothing when nobody is signed in. */
  getPass: () => Promise<string | undefined>;
  fetch?: typeof fetch;
  timeoutMs?: number;
  /** Runs when our server refuses a call until the rules are agreed; it never fails (decision 0076). */
  onRulesNotAgreed?: () => Promise<void>;
};

/** Long enough for a slow phone network, short enough that a stuck call does not spin forever. */
const TIMEOUT_MS = 15_000;

function problemFor(status: number): ApiProblem {
  if (status === 401) return 'signed-out';
  if (status === 404) return 'not-found';
  if (status === 409) return 'conflict';
  // Too many requests in a minute: the advice is the same as for a busy server, try again shortly.
  if (status === 429 || status >= 500) return 'unavailable';
  return 'refused';
}

/**
 * The problem for a refused answer. A refusal for the community rules waits for the account to be
 * asked again first, so the members' area already shows the rules when the caller hears of it.
 */
async function problemOf(
  response: Response,
  path: string,
  parts: ApiClientParts,
): Promise<ApiProblem> {
  // Asking who this is never waits on itself, whatever its answer says.
  if (path !== '/me' && (await isRulesRefusal(response))) await parts.onRulesNotAgreed?.();
  return problemFor(response.status);
}

/**
 * What a call sends: nothing for reading, a JSON body to post, a JSON body that changes part of a
 * record, a mark set with no body (such as a like) or with a JSON body (such as a photo), or a removal.
 */
export type ApiRequest = { post?: unknown; patch?: unknown; put?: true | object; remove?: true };

function httpParts(pass: string, request: ApiRequest): RequestInit {
  const headers = { Authorization: `Bearer ${pass}`, Accept: 'application/json' };
  if (request.remove) return { method: 'DELETE', headers };
  if (request.put === true) return { method: 'PUT', headers };
  if (request.put) {
    return {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(request.put),
    };
  }
  const [method, body] =
    request.patch !== undefined ? ['PATCH', request.patch] : ['POST', request.post];
  if (body === undefined) return { method: 'GET', headers };
  return {
    method,
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

/**
 * Calls our API with the person's Cognito pass. The answer is not trusted yet: each caller checks
 * its shape before using it.
 */
export function createApiClient(parts: ApiClientParts) {
  const send = parts.fetch ?? fetch;
  const timeoutMs = parts.timeoutMs ?? TIMEOUT_MS;

  return async function call(path: string, request: ApiRequest = {}): Promise<ApiAnswer> {
    // A path must stay on our API: one without a leading slash could join the address to another host.
    if (!parts.baseUrl || !/^\/(?!\/)/.test(path)) return { ok: false, problem: 'unavailable' };
    const pass = await parts.getPass();
    // Kept apart from a 401: a pass that could not be renewed offline is not a refusal by our API.
    if (!pass) return { ok: false, problem: 'no-pass' };
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), timeoutMs);
    try {
      const response = await send(`${parts.baseUrl}${path}`, {
        ...httpParts(pass, request),
        signal: stop.signal,
      });
      if (!response.ok) return { ok: false, problem: await problemOf(response, path, parts) };
      // A removal answers 204 with no body, which is not JSON but is still a yes.
      return { ok: true, data: response.status === 204 ? null : await response.json() };
    } catch {
      // No internet, a timeout and an answer that is not JSON all mean: try again later.
      return { ok: false, problem: 'network' };
    } finally {
      clearTimeout(timer);
    }
  };
}
