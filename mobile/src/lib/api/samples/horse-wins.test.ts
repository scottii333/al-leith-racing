import { addWin, editWin, removeWin } from '@/lib/api/horse-win-save';
import { loadHorseWins, readHorseWinsPage } from '@/lib/api/horse-wins';

import samples from '../../../../../backend/samples/horse-wins.json';

import { sampleBook, sampleId } from './sample-book';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const { answerOf, ask, unread } = sampleBook(samples);

const HORSE = sampleId(11);
const full = {
  id: sampleId(71),
  horseId: HORSE,
  raceName: 'The Sample Cup',
  racecourse: 'Meydan',
  country: 'AE',
  raceDate: '2026-02-14',
  level: 'G2',
  jockey: 'Jo Jockey',
  metres: 1600,
  winningTime: '1:36.20',
  margin: '2 lengths',
  odds: '5/1',
  fieldSize: 12,
  surface: 'turf',
  prize: 'AED 500,000',
  report: 'She led all the way.',
};
const bare = {
  id: sampleId(72),
  horseId: HORSE,
  raceName: 'The Plain Race',
  racecourse: 'Ascot',
  country: 'GB',
  raceDate: '2025-07-01',
};

describe("a horse's record, as our server answers it", () => {
  it('reads the wins, page after page', async () => {
    await expect(
      ask('the record', ({ call }) => loadHorseWins('full-star', null, call)),
    ).resolves.toEqual({ wins: [full, bare], next: null });
    const first = readHorseWinsPage(answerOf('the record, a page with more'));
    expect(first?.wins).toEqual([full]);
    await expect(
      ask('the record, the next page', ({ call }) =>
        loadHorseWins('full-star', first?.next ?? null, call),
      ),
    ).resolves.toEqual({ wins: [bare], next: null });
  });
});

describe("a horse's record, as our server takes it", () => {
  const least = {
    raceName: 'The Small Race',
    racecourse: 'Deauville',
    country: 'FR',
    raceDate: '2025-08-02',
  } as const;

  it('adds a win with every box, and with only what is required', async () => {
    const win = {
      raceName: 'The Sample Trophy',
      racecourse: 'Jebel Ali',
      country: 'AE',
      raceDate: '2026-03-01',
      level: 'handicap',
      jockey: 'Jo Jockey',
      metres: 1200,
      winningTime: '1:12.90',
      margin: 'a head',
      odds: '11/4',
      fieldSize: 9,
      surface: 'dirt',
      prize: 'AED 80,000',
      report: 'A brave finish.',
    } as const;
    await expect(ask('add a win', ({ call }) => addWin(HORSE, win, call))).resolves.toBe('saved');
    await expect(
      ask('add a win with only what is required', ({ call }) => addWin(HORSE, least, call)),
    ).resolves.toBe('saved');
  });

  it('says when the win is there already', async () => {
    await expect(
      ask('add the same win again', ({ call }) => addWin(HORSE, least, call)),
    ).resolves.toBe('duplicate');
  });

  it('edits and removes a win', async () => {
    const changed = { ...least, raceName: 'The Plain Stakes', surface: 'all_weather' } as const;
    await expect(ask('edit a win', ({ call }) => editWin(bare.id, changed, call))).resolves.toBe(
      'saved',
    );
    await expect(ask('remove a win', ({ call }) => removeWin(full.id, call))).resolves.toBe(
      'removed',
    );
  });
});

it('reads every sample', () => expect(unread()).toEqual([]));
