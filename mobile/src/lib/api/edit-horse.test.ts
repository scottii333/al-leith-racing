import type { ApiAnswer } from '@/lib/api/client';

import { editHorse } from './edit-horse';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const answering = (answer: ApiAnswer) => jest.fn(() => Promise.resolve(answer));
const horse = { name: 'Sample Star', bredIn: 'GB', sex: 'colt', foaled: 2023 } as const;

describe('editHorse', () => {
  it('sends the whole horse to that horse, with the year foaled under our server name', async () => {
    const call = answering({ ok: true, data: {} });
    await expect(editHorse('h1', horse, call)).resolves.toBe('saved');
    expect(call).toHaveBeenCalledWith('/horses/h1', {
      patch: { name: 'Sample Star', bredIn: 'GB', sex: 'colt', foaledYear: 2023 },
    });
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
    await expect(editHorse('h1', horse, answering({ ok: false, problem }))).resolves.toBe(result);
  });
});
