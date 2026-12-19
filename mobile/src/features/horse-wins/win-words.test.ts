import { translate } from '@/i18n';
import { WIN_COUNTRIES, WIN_LEVELS, WIN_SURFACES } from '@/lib/data/horse-win-input';

import { WIN_PROBLEM_WORDS } from './win-problem-words';

jest.mock('expo-sqlite/kv-store', () => ({ getItemSync: jest.fn(), setItemSync: jest.fn() }));

const languages = ['en', 'ar'] as const;
const written = (key: string, language: 'en' | 'ar') =>
  // @ts-expect-error The key is built from a list on purpose, to see that every choice has words.
  translate(language, key) !== key;

describe('the words of a win', () => {
  it.each(languages)('has %s words for every country, level, surface and problem', (language) => {
    const keys = [
      ...WIN_COUNTRIES.map((code) => `horses.countries.${code}`),
      ...WIN_LEVELS.flatMap((level) => [
        `horseWins.levels.${level}`,
        `horseWins.levelsShort.${level}`,
      ]),
      ...WIN_SURFACES.map((surface) => `horseWins.surfaces.${surface}`),
      ...Object.values(WIN_PROBLEM_WORDS),
    ];
    expect(keys.filter((key) => !written(key, language))).toEqual([]);
  });
});
