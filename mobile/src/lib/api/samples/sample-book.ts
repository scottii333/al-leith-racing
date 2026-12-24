import {
  type ApiAnswer,
  type ApiRequest,
  createApiClient,
  createPublicClient,
} from '@/lib/api/client';
import { createVisitorClient } from '@/lib/api/visitor-client';

/** What was asked of our server, as its own tests saved it (decision 0120). */
type Asked = { method: string; path: string; noAccount?: boolean; body?: unknown };
type Sample = { request: Asked; status: number; answer?: unknown };

const BASE = 'https://api.test';

/** The nth id of the samples, as `testId` writes it in backend/test/samples/steady.ts. */
export const sampleId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** The link our server gave to a photo of a sample. */
export const samplePhoto = (folder: string, owner: number, n: number) =>
  `https://storage.test/${folder}/${sampleId(owner)}/${sampleId(n)}.jpg?view`;

function askedBy(url: string, init: RequestInit): Asked {
  const headers = init.headers as Record<string, string>;
  return {
    method: init.method ?? 'GET',
    path: url.slice(BASE.length),
    ...(!headers.Authorization && { noAccount: true }),
    ...(init.body !== undefined && { body: JSON.parse(init.body as string) as unknown }),
  };
}

const responseOf = ({ status, answer }: Sample) =>
  new Response(status === 204 ? null : JSON.stringify(answer), { status });

/** One file of samples, for testing the app's readers and senders on what our server really said. */
export function sampleBook(file: object) {
  const samples = file as Record<string, Sample | undefined>;
  const read = new Set<string>();

  function sampleOf(name: string): Sample {
    const sample = samples[name];
    if (!sample) throw new Error(`Our server has no sample named "${name}"`);
    read.add(name);
    return sample;
  }

  /**
   * Runs `work` with our server's part played by the named samples. It fails unless the app asked
   * for exactly those, in that order: the same address, and the same body to the last box.
   */
  async function ask<T>(names: string | string[], work: (calls: Calls) => Promise<T>): Promise<T> {
    const wanted = [names].flat().map(sampleOf);
    const sent: Asked[] = [];
    const answer = (url: string, init: RequestInit) => {
      const next = wanted[sent.length];
      sent.push(askedBy(url, init));
      return next ? responseOf(next) : new Response(null, { status: 404 });
    };
    try {
      return await work(callsThrough(answer));
    } finally {
      // Checked even after a failure: a wrong address or body is the reason to show, not what it led to.
      expect(sent).toEqual(wanted.map((sample) => sample.request));
    }
  }

  return {
    ask,
    /** An answer on its own, for a reader the app gives it to. */
    answerOf: (name: string) => sampleOf(name).answer,
    unread: () => Object.keys(samples).filter((name) => !read.has(name)),
  };
}

export type Calls = {
  /** Signed in, as `callApi`. */
  call: (path: string, request?: ApiRequest) => Promise<ApiAnswer>;
  /** With no account, as `callPublic` and `callVisitor`. */
  callPublic: ReturnType<typeof createPublicClient>;
  callVisitor: ReturnType<typeof createVisitorClient>;
  fetch: typeof fetch;
};

function callsThrough(answer: (url: string, init: RequestInit) => Response): Calls {
  const send = ((url: string, init: RequestInit) =>
    Promise.resolve(answer(url, init))) as unknown as typeof fetch;
  const parts = { baseUrl: BASE, fetch: send };
  return {
    call: createApiClient({ ...parts, getPass: () => Promise.resolve('the-pass') }),
    callPublic: createPublicClient(parts),
    callVisitor: createVisitorClient(parts),
    fetch: send,
  };
}
