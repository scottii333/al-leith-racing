import { QueryClient } from '@tanstack/react-query';

import { horseWinsKeys, refreshKeys, updateListKeys } from '@/lib/api/refresh-lists';

const session = { role: 'owner', userId: 'owner-1' } as const;
const UPDATE = '0b1c3a2e-5d4f-4a6b-8c7d-9e0f1a2b3c4d';

describe('horseWinsKeys', () => {
  it('names the saved Record of one horse under the person who asks', () => {
    expect(horseWinsKeys(session, 'miss-yechance')).toEqual([
      ['horse-wins', 'owner-1', 'miss-yechance'],
    ]);
  });

  it('names nothing for a link that is not a horse, or when signed out', () => {
    expect(horseWinsKeys(session, '../x')).toEqual([]);
    expect(horseWinsKeys(undefined, 'miss-yechance')).toEqual([]);
  });
});

describe('updateListKeys', () => {
  it('names the comments, likers and viewers of one update', () => {
    expect(updateListKeys(session, UPDATE)).toEqual([
      ['update-comments', 'owner-1', UPDATE],
      ['update-likers', 'owner-1', UPDATE],
      ['update-views', 'owner-1', UPDATE],
    ]);
  });

  it('names nothing for an id that is not an update, or when signed out', () => {
    expect(updateListKeys(session, 'nope')).toEqual([]);
    expect(updateListKeys(undefined, UPDATE)).toEqual([]);
  });
});

describe('refreshKeys', () => {
  it('marks only the named saved lists old', async () => {
    const client = new QueryClient();
    client.setQueryData(['update-comments', 'owner-1', UPDATE], []);
    client.setQueryData(['update-comments', 'owner-1', UPDATE, 'replies', 'c1'], []);
    client.setQueryData(['horses', 'owner-1'], []);

    await refreshKeys(client, updateListKeys(session, UPDATE));

    expect(client.getQueryState(['update-comments', 'owner-1', UPDATE])?.isInvalidated).toBe(true);
    expect(
      client.getQueryState(['update-comments', 'owner-1', UPDATE, 'replies', 'c1'])?.isInvalidated,
    ).toBe(true);
    expect(client.getQueryState(['horses', 'owner-1'])?.isInvalidated).toBe(false);
    client.clear();
  });
});
