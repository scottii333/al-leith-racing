import {
  DAILY_ADDS_CODE,
  DAILY_FILES_CODE,
  saveProblemFor,
  WORDS_NOT_ALLOWED_CODE,
} from '@/lib/api/save-problem';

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

  it('knows a full day from a busy server, because only one of them passes in a minute', () => {
    const tooMany = { ok: false, problem: 'unavailable' } as const;
    expect(saveProblemFor({ ...tooMany, code: DAILY_FILES_CODE })).toBe('daily-files');
    expect(saveProblemFor({ ...tooMany, code: DAILY_ADDS_CODE })).toBe('daily-adds');
    expect(saveProblemFor(tooMany)).toBe('unavailable');
  });
});
