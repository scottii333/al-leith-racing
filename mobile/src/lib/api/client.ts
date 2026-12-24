import { record } from '@/lib/api/read';
import { isRulesRefusal } from '@/lib/api/rules-refusal';

/** Why a call to our API gave nothing back, in words a screen turns into a message. */
export type ApiProblem =
  'no-pass' | 'signed-out' | 'refused' | 'not-found' | 'conflict' | 'network' | 'unavailable';

/**
 * A refusal may carry our server's `errorCode` (a 400, 409, 429 or 503 only), such as `version_conflict`, so a
 * form can tell "someone changed this" from "this name is taken". It is never the server's message.
 */
export type ApiAnswer =
  { ok: true; data: unknown } | { ok: false; problem: ApiProblem; code?: string };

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
  /** Runs when there is no pass to send; the call does not wait for it. */
  onNoPass?: () => Promise<void>;
};

/** Long enough for a slow phone network, short enough that a stuck call does not spin forever. */
const TIMEOUT_MS = 15_000;

export function problemFor(status: number): ApiProblem {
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

const ERROR_CODE = /^[a-z][a-z_]{0,39}$/;

/** The code on our server's 400, 409, 429 or 503, when it has one of the shape it makes; nothing otherwise. */
async function errorCodeOf(response: Response): Promise<string | undefined> {
  if (![400, 409, 429, 503].includes(response.status)) return undefined;
  try {
    const code = record(await response.json())?.errorCode;
    return typeof code === 'string' && ERROR_CODE.test(code) ? code : undefined;
  } catch {
    // A refusal whose body is empty or not JSON simply has no code.
    return undefined;
  }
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

/** How a call is sent and how long it may take. */
type Wire = { send: typeof fetch; timeoutMs: number };

/** What the shared send-and-wait step gives when nothing came back in time or at all. */
type NoAnswer = { ok: false; problem: 'network' };

/**
 * Sends one call and reads its answer, stopping it when it takes too long. No internet, a timeout
 * and an answer that is not JSON all mean the same: try again later.
 */
export async function exchange<T>(
  { send, timeoutMs }: Wire,
  url: string,
  init: RequestInit,
  read: (response: Response) => Promise<T>,
): Promise<T | NoAnswer> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), timeoutMs);
  try {
    return await read(await send(url, { ...init, signal: stop.signal }));
  } catch {
    return { ok: false, problem: 'network' };
  } finally {
    clearTimeout(timer);
  }
}

/** A path must stay on our API: one without a leading slash could join the address to another host. */
export const staysOnApi = (path: string) => /^\/(?!\/)/.test(path);

/**
 * Calls our API with the person's Cognito pass. The answer is not trusted yet: each caller checks
 * its shape before using it.
 */
export function createApiClient(parts: ApiClientParts) {
  const send = parts.fetch ?? fetch;
  const timeoutMs = parts.timeoutMs ?? TIMEOUT_MS;

  return async function call(path: string, request: ApiRequest = {}): Promise<ApiAnswer> {
    if (!parts.baseUrl || !staysOnApi(path)) return { ok: false, problem: 'unavailable' };
    const pass = await parts.getPass();
    // Kept apart from a 401: a pass that could not be renewed offline is not a refusal by our API.
    if (!pass) {
      void parts.onNoPass?.();
      return { ok: false, problem: 'no-pass' };
    }
    return exchange<ApiAnswer>(
      { send, timeoutMs },
      `${parts.baseUrl}${path}`,
      httpParts(pass, request),
      async (response) => {
        if (!response.ok) {
          const problem = await problemOf(response, path, parts);
          const code = await errorCodeOf(response);
          return code ? { ok: false, problem, code } : { ok: false, problem };
        }
        // A removal answers 204 with no body, which is not JSON but is still a yes.
        return { ok: true, data: response.status === 204 ? null : await response.json() };
      },
    );
  };
}

export type PublicClientParts = Pick<ApiClientParts, 'baseUrl' | 'fetch' | 'timeoutMs'>;

/** The tag of a copy the phone holds. Our server answers 304 when that copy is still the latest. */
export type PublicRequest = { ifNoneMatch?: string };

export type PublicAnswer =
  | { ok: true; data: unknown; etag?: string }
  | { ok: true; notModified: true }
  | { ok: false; problem: ApiProblem };

/**
 * Calls an address anyone may read, with no Cognito pass and no Authorization header, so a visitor
 * who is signed out gets the same answer (R32). It never sends a pass, so it cannot leak one.
 */
export function createPublicClient(parts: PublicClientParts) {
  const send = parts.fetch ?? fetch;
  const timeoutMs = parts.timeoutMs ?? TIMEOUT_MS;

  return async function callPublic(
    path: string,
    request: PublicRequest = {},
  ): Promise<PublicAnswer> {
    if (!parts.baseUrl || !staysOnApi(path)) return { ok: false, problem: 'unavailable' };
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (request.ifNoneMatch) headers['If-None-Match'] = request.ifNoneMatch;
    return exchange<PublicAnswer>(
      { send, timeoutMs },
      `${parts.baseUrl}${path}`,
      { method: 'GET', headers },
      async (response) => {
        if (response.status === 304) return { ok: true, notModified: true };
        if (!response.ok) return { ok: false, problem: problemFor(response.status) };
        return {
          ok: true,
          data: await response.json(),
          etag: response.headers.get('ETag') ?? undefined,
        };
      },
    );
  };
}
