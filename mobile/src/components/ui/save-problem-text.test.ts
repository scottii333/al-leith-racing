import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import ar from '@/messages/ar.json';
import en from '@/messages/en.json';

const wordsAt = (messages: unknown, key: string) =>
  key
    .split('.')
    .reduce<unknown>((part, name) => (part as Record<string, unknown>)?.[name], messages);

describe('SAVE_PROBLEM_WORDS', () => {
  it.each(Object.entries(SAVE_PROBLEM_WORDS))(
    'has words in English and Arabic for %s',
    (_, key) => {
      expect(typeof wordsAt(en, key)).toBe('string');
      expect(typeof wordsAt(ar, key)).toBe('string');
    },
  );

  it('says something different for each reason, so the member knows what to do next', () => {
    const lines = Object.values(SAVE_PROBLEM_WORDS).map((key) => wordsAt(en, key));
    expect(new Set(lines).size).toBe(lines.length);
  });

  it('tells a member whose sign-in ended to sign in again', () => {
    expect(wordsAt(en, SAVE_PROBLEM_WORDS['signed-out'])).toMatch(/sign in again/i);
  });
});
