import { createContentLoader } from '@/lib/content/load-content';

import samples from '../../../../../backend/samples/content.json';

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
import { sampleBook } from './sample-book';

const { ask, unread } = sampleBook(samples);

it('reads the public content with no account, every box and empty ones', async () => {
  await expect(
    ask('the public content', ({ callPublic }) => createContentLoader(callPublic).load()),
  ).resolves.toEqual({
    asOf: '2026-06-15T08:00:00.000Z',
    trainers: [
      { ...fullTrainer, slug: 'paula-public', position: 1 },
      { ...bareTrainer, slug: 'peter-plain', position: 1 },
    ],
    horses: [
      { ...bareHorse, slug: 'plain-moon' },
      { ...fullHorse, slug: 'public-star' },
      { ...spareHorse, slug: 'spare-sun' },
    ],
    wins: [fullWin, bareWin],
    stableFacts,
  });
});

it('reads every sample', () => expect(unread()).toEqual([]));
