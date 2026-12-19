import { useQuery } from '@tanstack/react-query';

import { adminContentQuery } from '@/lib/api/admin-content-counts';
import type { ContentWrite } from '@/lib/api/admin-content-write';
import { writeContent } from '@/lib/api/admin-content-write';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { record, text, wholeNumber } from '@/lib/api/read';
import { useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

export const STABLE_FACTS_PATH = '/admin/content/stable-facts';

/** The eleven figures and the day they are true to, as the contract sends and takes them (backend/docs/content-api.md, section 5). */
export type StableFigures = {
  horsesTotal: number;
  stables: number;
  countries: number;
  winsTotal: number;
  uae: { wins: number; runs: number; placings: number; prizeAed: number };
  europe: { franceWins: number; ukWins: number; placings: number };
  /** The day the figures are true to, `YYYY-MM-DD`. */
  asOf: string;
};

/** What the admin reads: the figures and the version a save must name. */
export type StableFacts = StableFigures & { version: number };

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function figure(value: unknown): number | undefined {
  const found = wholeNumber(value);
  return found !== undefined && found >= 0 ? found : undefined;
}

/** The day the figures are true to and the version, or nothing when either is not as the contract says. */
function stampOf(root: Record<string, unknown>): { asOf: string; version: number } | undefined {
  const asOf = text(root.asOf);
  const version = wholeNumber(root.version);
  if (asOf === undefined || !DAY.test(asOf)) return undefined;
  return version !== undefined && version >= 1 ? { asOf, version } : undefined;
}

/** The eleven figures, or nothing when any is missing, fractional or negative. */
function figuresOf(root: Record<string, unknown>): Omit<StableFigures, 'asOf'> | undefined {
  const uae = record(root.uae);
  const europe = record(root.europe);
  if (!uae || !europe) return undefined;
  const found = {
    horsesTotal: figure(root.horsesTotal),
    stables: figure(root.stables),
    countries: figure(root.countries),
    winsTotal: figure(root.winsTotal),
    uae: {
      wins: figure(uae.wins),
      runs: figure(uae.runs),
      placings: figure(uae.placings),
      prizeAed: figure(uae.prizeAed),
    },
    europe: {
      franceWins: figure(europe.franceWins),
      ukWins: figure(europe.ukWins),
      placings: figure(europe.placings),
    },
  };
  const all = [
    found.horsesTotal,
    found.stables,
    found.countries,
    found.winsTotal,
    ...Object.values(found.uae),
    ...Object.values(found.europe),
  ];
  // Every figure was checked just above, which the type of `found` cannot show.
  return all.some((value) => value === undefined)
    ? undefined
    : (found as Omit<StableFigures, 'asOf'>);
}

/** The stable numbers of an answer, or nothing when any figure, the day or the version is not as the contract says. */
export function readStableFacts(data: unknown): StableFacts | undefined {
  const root = record(data);
  const stamp = root ? stampOf(root) : undefined;
  const figures = root ? figuresOf(root) : undefined;
  return stamp && figures ? { ...figures, ...stamp } : undefined;
}

/** Asks for the stable numbers. An answer of the wrong shape is our server misbehaving, so it fails like a busy server. */
export async function loadStableFacts(call: Call = callApi): Promise<StableFacts> {
  const answer = await call(STABLE_FACTS_PATH);
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const facts = readStableFacts(answer.data);
  if (!facts) throw new ApiFailure('unavailable');
  return facts;
}

/** The whole set of figures with the version the admin was looking at, so a change made meanwhile is refused (409). */
export function stableFactsRequest(figures: StableFigures, version: number): ApiRequest {
  const { horsesTotal, stables, countries, winsTotal, uae, europe, asOf } = figures;
  return {
    put: {
      horsesTotal,
      stables,
      countries,
      winsTotal,
      uae,
      europe,
      asOf,
      expectedVersion: version,
    },
  };
}

/** Saves the stable numbers and says how it ended. */
export function saveStableFacts(
  figures: StableFigures,
  version: number,
  call?: Call,
): Promise<ContentWrite> {
  return writeContent(STABLE_FACTS_PATH, stableFactsRequest(figures, version), call);
}

/** The stable numbers for the system admin's editor; it shows its error until the server answers. */
export function useStableFacts() {
  const { key, on } = adminContentQuery(useSession());
  const query = useQuery({
    queryKey: [...key, 'stable-facts'],
    queryFn: () => loadStableFacts(),
    enabled: on,
  });
  return {
    facts: query.data,
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError,
    reload: async () => {
      if (on) await query.refetch();
    },
  };
}
