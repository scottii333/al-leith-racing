import { saveProblemFor } from '@/lib/api/save-problem';

describe('saveProblemFor', () => {
  it.each([
    ['signed-out', 'signed-out'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
    ['refused', 'refused'],
    ['not-found', 'refused'],
    ['conflict', 'refused'],
  ] as const)('turns %s into %s', (problem, shown) => {
    expect(saveProblemFor(problem)).toBe(shown);
  });
});
