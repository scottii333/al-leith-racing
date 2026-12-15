import { ApiFailure } from '@/lib/api/client';
import { addHorse, loadHorses, readHorse, readHorseList } from '@/lib/api/horses';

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
