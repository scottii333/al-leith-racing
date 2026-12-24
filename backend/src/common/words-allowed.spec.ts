import { BadRequestException } from '@nestjs/common';
import { requireAllowedWords } from './words-allowed.js';

describe('requireAllowedWords (decision 0116)', () => {
  it('refuses with 400, the words code and every box to change, and never repeats the word', () => {
    let error: unknown;
    try {
      requireAllowedWords({
        raceName: 'Shitty Stakes',
        racecourse: 'Meydan',
        report: 'What a shitty ride',
      });
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: 'Some words are not allowed. Change them and try again.',
      errorCode: 'words_not_allowed',
      fields: ['raceName', 'report'],
    });
    expect(String((error as Error).stack)).not.toMatch(/shitty/i);
  });

  it('lets ordinary words, empty boxes and values that are not words through', () => {
    expect(() =>
      requireAllowedWords({
        description: 'Looks well',
        blank: '',
        cleared: null,
        leftOut: undefined,
        metres: 1600,
        media: [{ key: 'updates/p1/a.jpg' }],
      }),
    ).not.toThrow();
  });
});
