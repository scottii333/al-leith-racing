import { photoLostWords, SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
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

  it('tells a member whose files of today are used up to come back tomorrow, not in a few minutes', () => {
    expect(wordsAt(en, SAVE_PROBLEM_WORDS['daily-files'])).toMatch(/tomorrow/i);
    expect(wordsAt(ar, SAVE_PROBLEM_WORDS['daily-files'])).toMatch(/غدًا/);
  });

  it('tells a trainer who added the most horses or races of a day to come back tomorrow', () => {
    expect(wordsAt(en, SAVE_PROBLEM_WORDS['daily-adds'])).toMatch(/tomorrow/i);
    expect(wordsAt(ar, SAVE_PROBLEM_WORDS['daily-adds'])).toMatch(/غدًا/);
  });

  it('names the 24 hours our server counts, because "today" is wrong just after midnight', () => {
    expect(wordsAt(en, SAVE_PROBLEM_WORDS['daily-adds'])).toMatch(/24 hours/);
    expect(wordsAt(ar, SAVE_PROBLEM_WORDS['daily-adds'])).toMatch(/24 ساعة/);
  });
});

describe('photoLostWords', () => {
  it('says nothing when the photo was kept, taken away or never chosen', () => {
    expect(photoLostWords(undefined)).toBeUndefined();
    expect(photoLostWords('removed')).toBeUndefined();
    expect(photoLostWords({ saved: {} })).toBeUndefined();
  });

  it('says why the photo is missing', () => {
    expect(photoLostWords('upload-failed')).toBe('photo.keptNotSent');
    expect(photoLostWords('network')).toBe('photo.keptNotSent');
    expect(photoLostWords('daily-files')).toBe('photo.keptDailyFiles');
    for (const messages of [en, ar])
      expect(typeof wordsAt(messages, 'photo.keptDailyFiles')).toBe('string');
  });
});
