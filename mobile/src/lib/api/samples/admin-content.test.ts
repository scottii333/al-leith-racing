import { loadContentCounts } from '@/lib/api/admin-content-counts';
import {
  createHorseRequest,
  HIDE_HORSE,
  HORSES_PATH,
  loadContentHorses,
  readContentHorse,
  RESTORE_HORSE,
  updateHorseRequest,
} from '@/lib/api/admin-content-horses';
import { loadStableFacts, saveStableFacts } from '@/lib/api/admin-content-stable';
import { loadContentTrainers } from '@/lib/api/admin-content-trainers';
import { loadPickableHorses } from '@/lib/api/admin-content-trainers-horses';
import { trainerAfterPhoto } from '@/lib/api/admin-content-trainers-photo';
import { savedTrainer, trainerWrites } from '@/lib/api/admin-content-trainers-write';
import { loadWinsData } from '@/lib/api/admin-content-wins';

import samples from '../../../../../backend/samples/admin-content.json';

import {
  bareHorse,
  bareTrainer,
  bareWin,
  fullHorse,
  fullTrainer,
  fullWin,
  spareHorse,
  stableFacts,
} from './public-rows';
import { sampleBook, sampleId, samplePhoto } from './sample-book';
import { contentChange, photoOf } from './sample-changes';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));
jest.mock('@/lib/upload-file', () => ({ sizeOfFile: jest.fn(), uploadFile: jest.fn() }));

const book = sampleBook(samples);
const { ask } = book;

const asSaved = { hidden: false, version: 1 };
const done = { ok: true };
const choice = (id: string, name: string) => ({ id, name, hidden: false });

describe('the public content, as our server answers it to the admin', () => {
  it('reads the trainers, the horses and the horses to pick from', async () => {
    await expect(ask('the trainers', ({ call }) => loadContentTrainers(call))).resolves.toEqual([
      { ...fullTrainer, ...asSaved },
      { ...bareTrainer, ...asSaved },
    ]);
    const horses = [bareHorse, fullHorse, spareHorse];
    await expect(ask('the horses', ({ call }) => loadContentHorses(call))).resolves.toEqual(
      horses.map((horse) => ({ ...horse, ...asSaved })),
    );
    await expect(ask('the horses', ({ call }) => loadPickableHorses(call))).resolves.toEqual(
      horses,
    );
  });

  it('reads the wins with the names they point to', async () => {
    const names = ['the wins', 'the horses', 'the trainers'];
    await expect(ask(names, ({ call }) => loadWinsData(call))).resolves.toEqual({
      wins: [
        { ...fullWin, ...asSaved },
        { ...bareWin, ...asSaved },
      ],
      horses: [bareHorse, fullHorse, spareHorse].map(({ id, name }) => choice(id, name)),
      trainers: [fullTrainer, bareTrainer].map(({ id, fullName }) => choice(id, fullName)),
    });
  });

  it('reads the stable numbers and counts everything', async () => {
    await expect(ask('the stable numbers', ({ call }) => loadStableFacts(call))).resolves.toEqual({
      ...stableFacts,
      version: 1,
    });
    const names = ['the trainers', 'the horses', 'the wins', 'the stable numbers'];
    await expect(ask(names, ({ call }) => loadContentCounts(call))).resolves.toEqual({
      trainers: 2,
      horses: 3,
      wins: 2,
      stable: 11,
    });
  });
});

describe('the public content, as our server takes it from the admin', () => {
  it('adds, edits, hides and brings back a horse', async () => {
    const added = await contentChange(book, 'add a horse', (write) =>
      write(HORSES_PATH, createHorseRequest({ name: 'New Dawn', bredIn: 'AE' })),
    );
    expect(added.ok && readContentHorse(added.data)).toEqual({
      id: sampleId(901),
      name: 'New Dawn',
      bredIn: 'AE',
      ...asSaved,
    });
    const path = `${HORSES_PATH}/${spareHorse.id}`;
    const edit = updateHorseRequest({ name: 'Spare Sunrise', bredIn: undefined }, 1);
    await expect(
      contentChange(book, 'edit a horse', (write) => write(path, edit)),
    ).resolves.toMatchObject(done);
    await expect(
      contentChange(book, 'hide a horse', (write) => write(path, HIDE_HORSE)),
    ).resolves.toMatchObject(done);
    await expect(
      contentChange(book, 'bring a horse back', (write) => write(`${path}/restore`, RESTORE_HORSE)),
    ).resolves.toMatchObject(done);
  });

  it('adds and edits a trainer', async () => {
    const added = await contentChange(book, 'add a trainer', (write) =>
      trainerWrites(write).create({ fullName: 'Nora New', country: 'uk' }),
    );
    expect(savedTrainer(added)).toMatchObject({ id: sampleId(902), fullName: 'Nora New' });
    const edited = {
      fullName: 'Peter Plainer',
      country: 'uk',
      knownFor: 'Plain Moon',
      bioEn: 'Trains Plain Moon.',
      photoAltEn: 'Peter Plainer at the yard',
    } as const;
    const saved = await contentChange(book, 'edit a trainer', (write) =>
      trainerWrites(write).edit(bareTrainer.id, edited, 1),
    );
    expect(savedTrainer(saved)).toMatchObject({ ...edited, version: 2 });
  });

  it("sets a trainer's horses, order and photo, and hides and brings back", async () => {
    const { id } = bareTrainer;
    const horseIds = [spareHorse.id, bareHorse.id];
    const saved = await contentChange(book, "set a trainer's horses", (write) =>
      trainerWrites(write).setHorses(id, horseIds, 2),
    );
    expect(savedTrainer(saved)).toMatchObject({ horseIds, version: 3 });
    const kept = (
      name: string,
      work: (all: ReturnType<typeof trainerWrites>) => Promise<unknown>,
    ) =>
      expect(
        contentChange(book, name, (write) => work(trainerWrites(write))),
      ).resolves.toMatchObject(done);
    await kept('change the order', (all) => all.reorder('uk', [sampleId(902), id]));
    await kept('hide a trainer', (all) => all.hide(id));
    await kept('bring a trainer back', (all) => all.restore(id));
    const photo = await photoOf(book, "a trainer's photo", { kind: 'content-trainer', id });
    expect(trainerAfterPhoto(photo)?.photoUrl).toBe(samplePhoto('content/trainers', 102, 903));
  });

  it('saves the stable numbers', async () => {
    const figures = {
      horsesTotal: 102,
      stables: 12,
      countries: 4,
      winsTotal: 203,
      uae: { wins: 22, runs: 123, placings: 44, prizeAed: 5_100_000 },
      europe: { franceWins: 15, ukWins: 26, placings: 37 },
      asOf: '2026-06-14',
    };
    await expect(
      ask('save the stable numbers', ({ call }) => saveStableFacts(figures, 1, call)),
    ).resolves.toMatchObject(done);
  });
});

it('reads every sample', () => expect(book.unread()).toEqual([]));
