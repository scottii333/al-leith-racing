import rawSnapshot from '@/lib/content/snapshot.json';
import { readContent } from '@/lib/content/read-content';
import type { Content } from '@/lib/content/types';

/** What the public screens show until a real answer arrives, and when there is no internet. */
const NOTHING: Content = {
  asOf: '1970-01-01T00:00:00.000Z',
  trainers: [],
  horses: [],
  wins: [],
  stableFacts: {
    horsesTotal: 0,
    stables: 0,
    countries: 0,
    winsTotal: 0,
    uae: { wins: 0, runs: 0, placings: 0, prizeAed: 0 },
    europe: { franceWins: 0, ukWins: 0, placings: 0 },
    asOf: '1970-01-01',
  },
};

/** The bundled copy, checked like any answer; a test fails when the file is not a good one. */
export const SNAPSHOT: Content = readContent(rawSnapshot) ?? NOTHING;
