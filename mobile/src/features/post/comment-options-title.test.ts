import { translate } from '@/i18n';

import { commentOptionsTitle } from './comment-options-title';

const words = (language: 'en' | 'ar', own: boolean) => {
  const { key, values } = commentOptionsTitle(own, 'Khadija');
  return translate(language, key, values);
};

describe('the title of a comment menu', () => {
  it('says "Your comment" on the writer\'s own comment', () => {
    expect(words('en', true)).toBe('Your comment');
    expect(words('ar', true)).toBe('تعليقك');
  });

  it("names the writer on someone else's comment", () => {
    expect(words('en', false)).toBe('Comment by Khadija');
    expect(words('ar', false)).toBe('تعليق من Khadija');
  });
});
