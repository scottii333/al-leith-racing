import { ApiFailure } from '@/lib/api/client';
import {
  addHorse,
  loadHorses,
  horsesQuery,
  ownHorsesQuery,
  readHorse,
  readHorseList,
  refreshesHorses,
  toStableHorse,
} from '@/lib/api/horses';
import { getAllWins } from '@/lib/data/wins';

const row = {
  id: '01900000-0000-7000-8000-000000000001',
  slug: 'sample-star',
  name: 'Sample Star',
  bredIn: 'GB',
  sex: 'colt',
  foaledYear: 2023,
  colour: null,
  sire: null,
  dam: null,
  trainers: [{ id: 'trainer-1', fullName: 'Karl Burke' }],
};

describe('readHorse', () => {
  it('turns a server row into a horse', () => {
    expect(readHorse(row)).toEqual({
      id: row.id,
      key: 'sample-star',
      name: 'Sample Star',
      bredIn: 'GB',
      sex: 'colt',
      foaled: 2023,
      trainers: [{ id: 'trainer-1', name: 'Karl Burke' }],
    });
  });

  it('leaves out what the trainer did not fill in', () => {
    const horse = readHorse({ ...row, bredIn: null, sex: null, foaledYear: null });
    expect(horse).toMatchObject({ bredIn: undefined, sex: undefined, foaled: undefined });
  });

  it('drops a country or sex the app does not know, and a trainer without a name', () => {
    const horse = readHorse({
      ...row,
      bredIn: 'XX',
      sex: 'unicorn',
      trainers: [{ id: 'trainer-2' }, { id: 'trainer-1', fullName: 'Karl Burke' }],
    });
    expect(horse).toMatchObject({ bredIn: undefined, sex: undefined });
    expect(horse?.trainers).toEqual([{ id: 'trainer-1', name: 'Karl Burke' }]);
  });

  it.each([
    ['no id', { ...row, id: undefined }],
    ['a blank name', { ...row, name: ' ' }],
    ['a link key that could leave the horse page', { ...row, slug: '../members/admin' }],
    ['a link key with capitals', { ...row, slug: 'Sample-Star' }],
    ['not an object', 'horse'],
  ])('refuses a row with %s', (_, bad) => {
    expect(readHorse(bad)).toBeUndefined();
  });
});

describe('toStableHorse', () => {
  it('keeps the facts the trainer gave and names the trainers by their accounts', () => {
    const horse = readHorse(row);
    if (!horse) throw new Error('The sample row should read as a horse');
    expect(toStableHorse(horse, [])).toEqual({
      id: horse.id,
      key: 'sample-star',
      name: 'Sample Star',
      bredIn: 'GB',
      trainers: [],
      accounts: [{ id: 'trainer-1', name: 'Karl Burke' }],
      details: { sex: 'colt', foaled: 2023 },
      wins: [],
    });
  });
});

describe('toStableHorse and the wins list', () => {
  const [win] = getAllWins();

  it('gives a horse its wins by name, whatever the capitals or spacing', () => {
    if (!win) throw new Error('The wins list should not be empty');
    const horse = readHorse({ ...row, name: `  ${win.horse.toLowerCase()} ` });
    if (!horse) throw new Error('The sample row should read as a horse');
    const wins = toStableHorse(horse).wins;
    expect(wins.length).toBeGreaterThan(0);
    expect(wins.every((own) => own.horse === win.horse)).toBe(true);
  });

  it('gives no wins to a horse the wins list does not name', () => {
    const horse = readHorse(row);
    if (!horse) throw new Error('The sample row should read as a horse');
    expect(toStableHorse(horse).wins).toEqual([]);
  });
});

describe('ownHorsesQuery', () => {
  it("asks for a trainer, under that trainer's own label", () => {
    expect(ownHorsesQuery({ role: 'trainer', userId: 'trainer-1' })).toEqual({
      key: ['horses', 'trainer-1'],
      on: true,
    });
  });

  it('keeps two trainers on the same phone under different labels', () => {
    const first = ownHorsesQuery({ role: 'trainer', userId: 'trainer-1' }).key;
    const second = ownHorsesQuery({ role: 'trainer', userId: 'trainer-2' }).key;
    expect(first).not.toEqual(second);
  });

  it.each([
    ['an owner', { role: 'owner', userId: 'owner-1' } as const],
    ['the system admin', { role: 'system_admin', userId: 'admin-1' } as const],
    ['nobody signed in', undefined],
  ])('does not ask for %s', (_, session) => {
    expect(ownHorsesQuery(session).on).toBe(false);
  });
});

describe('horsesQuery', () => {
  it.each([
    ['a trainer', { role: 'trainer', userId: 'trainer-1' } as const],
    ['an owner', { role: 'owner', userId: 'owner-1' } as const],
    ['the system admin', { role: 'system_admin', userId: 'admin-1' } as const],
  ])('asks for %s, under their own label', (_, session) => {
    expect(horsesQuery(session)).toEqual({ key: ['horses', session.userId], on: true });
  });

  it("shares a trainer's saved copy with their own horses", () => {
    const session = { role: 'trainer', userId: 'trainer-1' } as const;
    expect(horsesQuery(session).key).toEqual(ownHorsesQuery(session).key);
  });

  it('does not ask when nobody is signed in', () => {
    expect(horsesQuery(undefined).on).toBe(false);
  });
});

describe('refreshesHorses', () => {
  it('asks for the list again after a save, and after "already in the stable"', () => {
    expect(refreshesHorses('added')).toBe(true);
    expect(refreshesHorses('duplicate')).toBe(true);
  });

  it.each(['signed-out', 'refused', 'network', 'unavailable'] as const)(
    'leaves the list alone when the save failed with %s',
    (problem) => {
      expect(refreshesHorses(problem)).toBe(false);
    },
  );
});

describe('readHorseList', () => {
  it('keeps the good rows when one row is broken', () => {
    expect(readHorseList({ items: [row, { id: 'x' }] })).toHaveLength(1);
  });

  it('refuses an answer that is not a list', () => {
    expect(readHorseList([row])).toBeUndefined();
    expect(readHorseList(null)).toBeUndefined();
  });
});

describe('loadHorses', () => {
  it('asks our server for the horses', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: { items: [row] } });
    const horses = await loadHorses(call);
    expect(call).toHaveBeenCalledWith('/horses');
    expect(horses.map((horse) => horse.key)).toEqual(['sample-star']);
  });

  it('says why when our API gives nothing back', async () => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem: 'network' });
    await expect(loadHorses(call)).rejects.toEqual(new ApiFailure('network'));
  });

  it('treats an answer of the wrong shape as a server problem', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: 'not a list' });
    await expect(loadHorses(call)).rejects.toMatchObject({ problem: 'unavailable' });
  });
});

describe('addHorse', () => {
  it('sends the checked horse, with the year foaled under our server name', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: row });
    const result = await addHorse(
      { name: 'Sample Star', bredIn: 'GB', sex: 'colt', foaled: 2023 },
      call,
    );
    expect(result).toBe('added');
    expect(call).toHaveBeenCalledWith('/horses', {
      post: { name: 'Sample Star', bredIn: 'GB', sex: 'colt', foaledYear: 2023 },
    });
  });

  it('never sends a trainer, so a horse can only be added for the caller', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: row });
    await addHorse({ name: 'Sample Star' }, call);
    const [, request] = call.mock.calls[0] as [string, { post: Record<string, unknown> }];
    expect(Object.keys(request.post)).not.toContain('trainerId');
  });

  it.each([
    ['conflict', 'duplicate'],
    ['signed-out', 'signed-out'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
    ['refused', 'refused'],
    ['not-found', 'refused'],
  ])('turns %s into %s', async (problem, result) => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem });
    await expect(addHorse({ name: 'Sample Star' }, call)).resolves.toBe(result);
  });
});
