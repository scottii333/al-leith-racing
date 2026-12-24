import { BadRequestException } from '@nestjs/common';
import { hasBlockedWord } from './word-filter.js';

// For a form a member fills in for others to read (decision 0116). Every box is checked, so one added later is covered too.
export function requireAllowedWords(form: Record<string, unknown>): void {
  const fields = Object.keys(form).filter((field) => {
    const value = form[field];
    return typeof value === 'string' && hasBlockedWord(value);
  });
  if (fields.length === 0) return;
  // The app decides by errorCode and marks the boxes in fields. The word itself is never repeated, so it reaches no log.
  throw new BadRequestException({
    statusCode: 400,
    error: 'Bad Request',
    message: 'Some words are not allowed. Change them and try again.',
    errorCode: 'words_not_allowed',
    fields,
  });
}
