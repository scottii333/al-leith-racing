import { QueryClient } from '@tanstack/react-query';

import type { ApiAnswer } from '@/lib/api/client';
import type { SavedFeed } from '@/lib/api/saved-updates';
import { feedPages } from '@/lib/api/updates-feed';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const PAGES = 4;
const idOf = (n: number) => `01900000-0000-7000-8000-${String(n).padStart(12, '0')}`;

it('asks for no further page once a like has stopped a refresh of a long feed', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const answers: ((answer: ApiAnswer) => void)[] = [];
  const call = () => new Promise<ApiAnswer>((resolve) => answers.push(resolve));
  const options = feedPages({ role: 'owner', userId: 'owner-1' }, call);
  const saved: SavedFeed = {
    pages: Array.from({ length: PAGES }, (_, n) => ({ updates: [], next: idOf(n), at: 0 })),
    pageParams: [null, ...Array.from({ length: PAGES - 1 }, (_, n) => idOf(n))],
  };
  client.setQueryData(options.queryKey, saved);

  const refresh = client.fetchInfiniteQuery({ ...options, staleTime: 0 }).catch(() => undefined);
  await client.cancelQueries({ queryKey: options.queryKey });
  answers[0]?.({ ok: true, data: { items: [], next: idOf(0) } });
  await refresh;
  await new Promise((resolve) => setTimeout(resolve, 5));

  expect(answers).toHaveLength(1);
  expect(client.getQueryData(options.queryKey)).toEqual(saved);
});
