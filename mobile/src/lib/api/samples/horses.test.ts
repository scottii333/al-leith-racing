import { editHorse } from '@/lib/api/edit-horse';
import { addHorse, addHorseWithId, loadHorses, readHorse } from '@/lib/api/horses';
import { removeHorse } from '@/lib/api/remove-horse';

import samples from '../../../../../backend/samples/horses.json';

import { sampleBook, sampleId, samplePhoto } from './sample-book';
import { photoOf } from './sample-changes';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/upload-file', () => ({ sizeOfFile: jest.fn(), uploadFile: jest.fn() }));

const book = sampleBook(samples);
const { ask } = book;

const trainers = [
  { id: sampleId(2), name: 'Thomas Trainer', photoUrl: samplePhoto('profiles', 2, 802) },
];
const bare = {
  id: sampleId(12),
  key: 'bare-moon',
  name: 'Bare Moon',
  addedBy: sampleId(2),
  trainers,
};

describe('horses, as our server answers them', () => {
  it('reads the horses, with every detail and with none', async () => {
    await expect(ask('the horses', ({ call }) => loadHorses(call))).resolves.toEqual([
      bare,
      {
        id: sampleId(11),
        key: 'full-star',
        name: 'Full Star',
        bredIn: 'IRE',
        sex: 'filly',
        foaled: 2022,
        breed: 'Thoroughbred',
        colour: 'Bay',
        sire: 'Sample Sire',
        dam: 'Sample Dam',
        addedBy: sampleId(2),
        photoUrl: samplePhoto('horses', 11, 811),
        trainers,
      },
    ]);
  });
});

describe('horses, as our server takes them', () => {
  it('adds a horse with every box, and with only a name', async () => {
    const horse = {
      name: 'New Dawn',
      bredIn: 'AE',
      sex: 'colt',
      foaled: 2023,
      breed: 'Arabian',
      colour: 'Grey',
      sire: 'Old Dawn',
      dam: 'Early Light',
    } as const;
    const added = await ask('add a horse', ({ call }) => addHorseWithId(horse, call));
    expect(added).toEqual({ result: 'added', id: sampleId(901) });
    await expect(
      ask('add a horse with only a name', ({ call }) => addHorse({ name: 'Quiet Hour' }, call)),
    ).resolves.toBe('added');
  });

  it('says when the name is taken', async () => {
    await expect(
      ask('add a horse whose name is taken', ({ call }) => addHorse({ name: 'Full Star' }, call)),
    ).resolves.toBe('duplicate');
  });

  it('edits and removes a horse', async () => {
    await expect(
      ask('edit a horse', ({ call }) =>
        editHorse(sampleId(11), { name: 'Fuller Star', sex: 'mare' }, call),
      ),
    ).resolves.toMatchObject({ result: 'saved', horse: { key: 'fuller-star' } });
    await expect(
      ask('remove a horse', ({ call }) => removeHorse(sampleId(11), call)),
    ).resolves.toBe('removed');
  });

  it('sets and removes the photo', async () => {
    const result = await photoOf(book, 'the photo', { kind: 'horse', id: bare.id });
    const saved = typeof result === 'string' ? undefined : readHorse(result.saved);
    expect(saved).toEqual({ ...bare, photoUrl: samplePhoto('horses', 12, 903) });
  });
});

it('reads every sample', () => expect(book.unread()).toEqual([]));
