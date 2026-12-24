import { saveProblemFor, WORDS_NOT_ALLOWED_CODE } from '@/lib/api/save-problem';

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
    expect(saveProblemFor({ ok: false, problem })).toBe(shown);
  });

  it('asks for other words only when our server says the words are the reason', () => {
    const refused = { ok: false, problem: 'refused' } as const;
    expect(saveProblemFor({ ...refused, code: WORDS_NOT_ALLOWED_CODE })).toBe('words');
    expect(saveProblemFor({ ...refused, code: 'something_else' })).toBe('refused');
  });
});
