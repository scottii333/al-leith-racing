import { winAfterPhoto } from '@/lib/api/admin-content-wins-photo';
import { winOfAnswer, winWrites } from '@/lib/api/admin-content-wins-write';
import { bareHorse, bareWin, fullHorse, fullTrainer } from '@/lib/api/samples/public-rows';
import { sampleBook, sampleId, samplePhoto } from '@/lib/api/samples/sample-book';
import { contentChange, photoOf } from '@/lib/api/samples/sample-changes';

import samples from '../../../../../backend/samples/admin-wins.json';

import { emptyWinForm, winBody } from './win-form';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));
jest.mock('@/lib/upload-file', () => ({ sizeOfFile: jest.fn(), uploadFile: jest.fn() }));

const book = sampleBook(samples);

const done = { ok: true };

describe('the wins, as our server takes them from the admin', () => {
  const named = {
    raceDate: '2026-03-01',
    raceNameEn: 'The Sample Trophy',
    racecourseEn: 'Chantilly',
    categoryEn: 'Group 1',
  };

  it('adds a win with every box', async () => {
    const form = {
      ...emptyWinForm(),
      ...named,
      horseId: fullHorse.id,
      trainerIds: [fullTrainer.id],
      country: 'france',
      grade: 'G1',
      surface: 'all_weather',
      winningTime: '1:12.90',
      odds: '11/4',
      fieldSize: '9',
      prizeAed: '80000',
      distanceEn: '1,200m',
      goingEn: 'Standard',
      jockeyEn: 'Jo Jockey',
      marginEn: 'a head',
      reportEn: 'A brave finish.',
      photoAltEn: 'Public Star wins again',
      newsPhotoAltEn: 'The trophy',
      photoFocusX: 55,
    };
    const added = await contentChange(book, 'add a win', (write) =>
      winWrites(write).create(winBody(form)),
    );
    expect(winOfAnswer(added)).toMatchObject({
      id: sampleId(901),
      country: 'france',
      fieldSize: 9,
    });
  });

  it('edits a win with the boxes it needs, hides it and brings it back', async () => {
    const form = {
      ...emptyWinForm(),
      ...named,
      horseId: bareHorse.id,
      country: 'morocco',
      otherTrainerEn: 'Oscar Other',
      reportEn: 'A first win.',
      photoAltEn: 'Plain Moon at the post',
      newsPhotoAltEn: 'Plain Moon at home',
    };
    const kept = (name: string, work: (all: ReturnType<typeof winWrites>) => Promise<unknown>) =>
      expect(contentChange(book, name, (write) => work(winWrites(write)))).resolves.toMatchObject(
        done,
      );
    await kept('edit a win', (all) => all.update(bareWin.id, winBody(form), 1));
    await kept('hide a win', (all) => all.hide(bareWin.id));
    await kept('bring a win back', (all) => all.restore(bareWin.id));
  });

  it.each([
    { slot: 'photo', words: "a win's photo", key: 'photoUrl', folder: 'content/wins', n: 902 },
    {
      slot: 'news-photo',
      words: "a win's second photo",
      key: 'newsPhotoUrl',
      folder: 'content/wins-news',
      n: 903,
    },
  ] as const)('sets and removes $words', async ({ slot, words, key, folder, n }) => {
    const photo = await photoOf(book, words, { kind: 'content-win', id: bareWin.id, slot });
    expect(winAfterPhoto(photo)?.[key]).toBe(samplePhoto(folder, 122, n));
  });
});

it('reads every sample', () => expect(book.unread()).toEqual([]));
