import { translate } from '@/i18n';
import { CONTENT_REFUSALS, type ContentProblem } from '@/lib/api/admin-content-write';

import { contentProblemWords } from './content-problem';

jest.mock('expo-sqlite/kv-store', () => ({ getItemSync: jest.fn(), setItemSync: jest.fn() }));
// The words are read from the files, so the answer layer is not needed.
jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));

const EVERY_PROBLEM: readonly ContentProblem[] = [
  'signed-out',
  'refused',
  'network',
  'unavailable',
  'conflict',
  'not-found',
  ...CONTENT_REFUSALS,
];

describe('contentProblemWords', () => {
  it.each(EVERY_PROBLEM)('has real words in both languages for %s', (problem) => {
    const key = contentProblemWords(problem, 'trainer');
    expect(translate('en', key)).not.toBe(key);
    expect(translate('ar', key)).not.toBe(translate('en', key));
  });

  it('says which kind already has the name', () => {
    expect(translate('en', contentProblemWords('name_taken', 'horse'))).toContain('horse');
    expect(translate('en', contentProblemWords('name_taken', 'trainer'))).toContain('trainer');
  });

  it('reuses the shared save words for the usual problems', () => {
    expect(contentProblemWords('refused', 'win')).toBe('saveProblem.refused');
    expect(contentProblemWords('signed-out', 'win')).toBe('saveProblem.signedOut');
  });
});
