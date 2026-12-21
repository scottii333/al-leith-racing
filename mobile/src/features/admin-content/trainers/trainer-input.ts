import type { MessageKey } from '@/i18n';
import { checkFullName } from '@/features/admin/member-input';

import { tidy, type TrainerForm } from './trainer-form';

/** The boxes that can have a problem of their own, shown under the box. */
export type TrainerBox = 'fullName' | 'country' | 'knownFor' | 'bioEn' | 'photoAltEn';
export type TrainerProblems = Partial<Record<TrainerBox, MessageKey>>;

export const BIO_MAX = 240;
export const ALT_MAX = 300;
export const KNOWN_FOR_MAX = 30;

// The same rules as our server (backend/src/content/trainers/trainers-admin.schemas.ts), so the app never lets through what it refuses.
const LATIN_NAME = /^[\p{Script=Latin}\p{M}'’ -]+$/u;
const HORSE_LETTERS = /^[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF' .-]+$/;
const LATIN_LETTER = /\p{Script=Latin}/u;
// Markup, control marks and the invisible marks that reorder text are never saved (content-api.md, section 6).
const FORBIDDEN = /[<>\p{Cc}\u200B\u2028\u2029\u202A-\u202E\u2066-\u2069\uFEFF]/u;

const NAME_WORDS = {
  nameMissing: 'admin.errors.nameMissing',
  nameInitials: 'admin.errors.nameInitials',
  nameLetters: 'admin.errors.nameLetters',
  nameLong: 'admin.errors.nameLong',
} as const;

function checkName(raw: string): MessageKey | undefined {
  const name = tidy(raw);
  if (FORBIDDEN.test(name)) return 'adminContent.trainers.errors.characters';
  const problem = checkFullName(name);
  if (problem) return NAME_WORDS[problem];
  return LATIN_NAME.test(name) ? undefined : 'adminContent.trainers.errors.nameEnglish';
}

function checkKnownFor(raw: string): MessageKey | undefined {
  const name = tidy(raw);
  if (!name) return undefined;
  if (FORBIDDEN.test(name)) return 'adminContent.trainers.errors.characters';
  if (Array.from(name).length > KNOWN_FOR_MAX) return 'adminContent.trainers.errors.tooLong';
  return HORSE_LETTERS.test(name) ? undefined : 'adminContent.trainers.errors.knownLetters';
}

type Text = { value: string; max: number; letter: RegExp };

function checkText({ value, max, letter }: Text): MessageKey | undefined {
  const text = tidy(value);
  if (!text) return undefined;
  if (FORBIDDEN.test(text)) return 'adminContent.trainers.errors.characters';
  if (Array.from(text).length > max) return 'adminContent.trainers.errors.tooLong';
  return letter.test(text) ? undefined : 'adminContent.trainers.errors.letters';
}

/** An optional English text; a photo that is already kept needs its description (a description cannot be cleared under a photo). */
function checkOptional(value: string, max: number, whenEmpty?: MessageKey): MessageKey | undefined {
  return checkText({ value, max, letter: LATIN_LETTER }) ?? (tidy(value) ? undefined : whenEmpty);
}

/** Every box that breaks a rule, with its words. */
export function checkTrainerForm(form: TrainerForm, hasPhoto: boolean): TrainerProblems {
  const problems: TrainerProblems = {
    fullName: checkName(form.fullName),
    country: form.country ? undefined : 'adminContent.trainers.errors.country',
    knownFor: checkKnownFor(form.knownFor),
    bioEn: checkOptional(form.bioEn, BIO_MAX),
    photoAltEn: checkOptional(
      form.photoAltEn,
      ALT_MAX,
      hasPhoto ? 'adminContent.trainers.errors.photoText' : undefined,
    ),
  };
  return Object.fromEntries(
    Object.entries(problems).filter(([, words]) => words),
  ) as TrainerProblems;
}

/** True when the form has no problem. */
export const isValid = (problems: TrainerProblems) => Object.keys(problems).length === 0;
