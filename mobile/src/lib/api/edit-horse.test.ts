import { QueryClient } from '@tanstack/react-query';

import type { ApiAnswer } from '@/lib/api/client';

import { editHorse, showEditedHorse } from './edit-horse';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const answering = (answer: ApiAnswer) => jest.fn(() => Promise.resolve(answer));
const horse = { name: 'Sample Star', bredIn: 'GB', sex: 'colt', foaled: 2023 } as const;
const saved = (slug: string) => ({ id: 'h1', slug, name: 'Sample Star', trainers: [] });

describe('editHorse', () => {
  it('sends the whole horse to that horse, with the year foaled under our server name', async () => {
    const call = answering({ ok: true, data: saved('sample-star') });
    await expect(editHorse('h1', horse, call)).resolves.toMatchObject({ result: 'saved' });
    expect(call).toHaveBeenCalledWith('/horses/h1', {
      patch: { name: 'Sample Star', bredIn: 'GB', sex: 'colt', foaledYear: 2023 },
    });
  });

  it.each([
    ["a member's horse", 'sample-star'],
    ["a review account's horse", 'sample-star-r1'],
  ])(
    'gives the link our server made for %s, never one made from the name',
    async (_whose, slug) => {
      const call = answering({ ok: true, data: saved(slug) });
      const edited = await editHorse('h1', horse, call);
      expect(edited).toMatchObject({ result: 'saved', horse: { key: slug } });
    },
  );

  it('is saved without a link when the answer has none the app can use', async () => {
    for (const data of [{}, saved('../members/admin')]) {
      const edited = await editHorse('h1', horse, answering({ ok: true, data }));
      expect(edited).toEqual({ result: 'saved', horse: undefined });
    }
  });

  it('sends the breed, colour, sire and dam with the rest of the horse', async () => {
    const call = answering({ ok: true, data: {} });
    await editHorse(
      'h1',
      { ...horse, breed: 'Other', colour: 'Chestnut', sire: 'Frankel', dam: 'Kind' },
      call,
    );
    expect(call).toHaveBeenCalledWith('/horses/h1', {
      patch: {
        name: 'Sample Star',
        bredIn: 'GB',
        sex: 'colt',
        foaledYear: 2023,
        breed: 'Other',
        colour: 'Chestnut',
        sire: 'Frankel',
        dam: 'Kind',
      },
    });
  });

  it('leaves out what was cleared, so our server clears it', async () => {
    const call = answering({ ok: true, data: {} });
    await editHorse('h1', { name: 'Sample Star' }, call);
    const [, request] = call.mock.calls[0] as unknown as [string, { patch: unknown }];
    expect(JSON.parse(JSON.stringify(request.patch))).toEqual({ name: 'Sample Star' });
  });

  it('keeps an odd id inside the path', async () => {
    const call = answering({ ok: true, data: {} });
    await editHorse('a/b?c', horse, call);
    expect(call).toHaveBeenCalledWith('/horses/a%2Fb%3Fc', expect.anything());
  });

  it('never sends who added the horse, so it cannot be moved to another trainer', async () => {
    const call = answering({ ok: true, data: {} });
    await editHorse('h1', horse, call);
    const [, request] = call.mock.calls[0] as unknown as [string, { patch: object }];
    expect(Object.keys(request.patch)).not.toContain('addedBy');
    expect(Object.keys(request.patch)).not.toContain('trainerId');
  });

  it.each([
    ['conflict', 'duplicate'],
    ['signed-out', 'signed-out'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
    ['refused', 'refused'],
    ['not-found', 'refused'],
  ] as const)('explains a %s answer as %s', async (problem, result) => {
    const edited = editHorse('h1', horse, answering({ ok: false, problem }));
    await expect(edited).resolves.toEqual({ result });
  });
});

describe('showEditedHorse', () => {
  const client = new QueryClient();
  // Its timers keep Jest waiting for minutes, so they go also when a test fails.
  afterEach(() => client.clear());

  const star = { id: 'h1', key: 'sample-star', name: 'Sample Star', trainers: [] };
  const other = { id: 'h2', key: 'other-star', name: 'Other Star', trainers: [] };

  // Nothing answers here, like a phone that lost its connection right after the save.
  it.each(['new-star', 'new-star-r1'])(
    'puts the horse with its new link %s in the saved list at once, without waiting for our server',
    (key) => {
      client.setQueryData(['horses', 'me'], [star, other]);
      client.setQueryData(['races', 'me'], ['a race']);
      const renamed = { ...star, key, name: 'New Star' };
      showEditedHorse(client, renamed);
      expect(client.getQueryData(['horses', 'me'])).toEqual([renamed, other]);
      for (const list of ['horses', 'races'])
        expect(client.getQueryState([list, 'me'])?.isInvalidated).toBe(true);
    },
  );

  it('only asks the lists again when there is no saved horse to show', () => {
    client.setQueryData(['horses', 'me'], [star, other]);
    showEditedHorse(client, undefined);
    expect(client.getQueryData(['horses', 'me'])).toEqual([star, other]);
    expect(client.getQueryState(['horses', 'me'])?.isInvalidated).toBe(true);
  });
});
