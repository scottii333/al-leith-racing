import { addHorse, horseBody, readHorse, toStableHorse } from '@/lib/api/horses';

const row = {
  id: '01900000-0000-7000-8000-000000000001',
  slug: 'sample-star',
  name: 'Sample Star',
  bredIn: 'GB',
  sex: 'colt',
  foaledYear: 2023,
  breed: 'Quarter Horse',
  colour: 'Dark bay',
  sire: 'Dubawi',
  dam: 'Zarkava',
  trainers: [{ id: 'trainer-1', fullName: 'Karl Burke' }],
};

describe('the breed, colour, sire and dam of a horse', () => {
  it('reads the four boxes from a server row', () => {
    expect(readHorse(row)).toMatchObject({
      breed: 'Quarter Horse',
      colour: 'Dark bay',
      sire: 'Dubawi',
      dam: 'Zarkava',
    });
  });

  it('leaves out a box that is null, missing or blank', () => {
    const none = readHorse({ ...row, breed: null, colour: ' ', sire: undefined, dam: 3 });
    expect(none).toMatchObject({
      breed: undefined,
      colour: undefined,
      sire: undefined,
      dam: undefined,
    });
  });

  it.each(['Pony', 'thoroughbred', 7])('drops a breed the app does not know: %p', (breed) => {
    expect(readHorse({ ...row, breed })?.breed).toBeUndefined();
  });

  it('hands the four facts to the horse page', () => {
    const horse = readHorse(row);
    if (!horse) throw new Error('The sample row should read as a horse');
    expect(toStableHorse(horse, []).details).toEqual({
      sex: 'colt',
      foaled: 2023,
      breed: 'Quarter Horse',
      colour: 'Dark bay',
      sire: 'Dubawi',
      dam: 'Zarkava',
    });
  });

  it('sends them to our server, and leaves out the ones that are blank', () => {
    expect(
      horseBody({ name: 'Sample Star', breed: 'Arabian', colour: 'Grey', sire: 'A', dam: 'B' }),
    ).toEqual({ name: 'Sample Star', breed: 'Arabian', colour: 'Grey', sire: 'A', dam: 'B' });
    const bare = horseBody({ name: 'Sample Star' });
    expect(JSON.parse(JSON.stringify(bare))).toEqual({ name: 'Sample Star' });
  });

  it('adds a horse with the four boxes', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: row });
    await addHorse(
      { name: 'Sample Star', breed: 'Thoroughbred', colour: 'Bay', sire: 'S', dam: 'D' },
      call,
    );
    expect(call).toHaveBeenCalledWith('/horses', {
      post: { name: 'Sample Star', breed: 'Thoroughbred', colour: 'Bay', sire: 'S', dam: 'D' },
    });
  });
});
