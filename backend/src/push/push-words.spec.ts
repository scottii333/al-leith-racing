import { PUSH_KINDS, PUSH_TITLE, pushWords } from './push-words.js';

describe('pushWords', () => {
  it('has the nine kinds of notification the bell has', () => {
    expect(PUSH_KINDS.sort()).toEqual(
      [
        'horseAdded',
        'newComment',
        'newPost',
        'newReply',
        'newReport',
        'newWin',
        'postLiked',
        'raceAdded',
        'raceDay',
      ].sort(),
    );
  });

  it.each(PUSH_KINDS)(
    'says %s in both languages, short and without names',
    (kind) => {
      const en = pushWords(kind, 'en')!;
      const ar = pushWords(kind, 'ar')!;

      expect(en.title).toBe(PUSH_TITLE);
      expect(en.body).toMatch(/^[A-Za-z ,.]+$/);
      expect(ar.body).toMatch(/[\u0600-\u06FF]/);
      expect(ar.body).not.toBe(en.body);
      expect(
        Buffer.byteLength(en.body) + Buffer.byteLength(ar.body),
      ).toBeLessThan(300);
    },
  );

  it('sends nothing for a kind it has no words for, and English for an unknown language', () => {
    expect(pushWords('somethingNew', 'en')).toBeUndefined();
    expect(pushWords('newWin', 'fr')!.body).toBe('A new win was added.');
  });
});
