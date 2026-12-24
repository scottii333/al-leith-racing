import type { MessageKey } from '@/i18n';

/** The roles the admin can give. A new system admin is made by Al Leith Racing, not in the app. */
export const INVITE_ROLES = ['trainer', 'owner'] as const;
export type InviteRole = (typeof INVITE_ROLES)[number];

export const NAME_MAX = 80;
/** Cognito's limit for an account name, which is the email (decision 0060). */
export const EMAIL_MAX = 128;

/**
 * Letters in any alphabet (Arabic too), with the spaces, hyphens and apostrophes names use. No dots
 * and no one-letter words, so initials cannot be saved (facts rule: full names, never initials).
 */
const NAME_WORD = /^[\p{L}][\p{L}\p{M}'’-]*$/u;
/** One letter with its marks is one letter, exactly as our server counts it (profiles.schemas.ts). */
const ONE_LETTER = /^\p{L}\p{M}*$/u;
/** The same rule as our server (Zod's email check), so the app never lets through what the server refuses. */
const EMAIL =
  /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

export type NameProblem = 'nameMissing' | 'nameInitials' | 'nameLetters' | 'nameLong';
/** The words for each name problem, the same in every form that asks for a name. */
export const NAME_PROBLEM_WORDS: Record<NameProblem, MessageKey> = {
  nameMissing: 'admin.errors.nameMissing',
  nameInitials: 'admin.errors.nameInitials',
  nameLetters: 'admin.errors.nameLetters',
  nameLong: 'admin.errors.nameLong',
};
export type EmailProblem = 'emailMissing' | 'emailWrong';
export type InviteProblem = NameProblem | EmailProblem;

/** The name as it will be saved: trimmed, with single spaces. */
export function tidyName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

export function checkFullName(raw: string): NameProblem | undefined {
  const name = tidyName(raw);
  if (!name) return 'nameMissing';
  if (name.length > NAME_MAX) return 'nameLong';
  const words = name.split(' ');
  if (!words.every((word) => NAME_WORD.test(word))) return 'nameLetters';
  if (words.some((word) => ONE_LETTER.test(word))) return 'nameInitials';
  return undefined;
}

export function checkEmail(raw: string): EmailProblem | undefined {
  const email = raw.trim();
  if (!email) return 'emailMissing';
  return email.length <= EMAIL_MAX && EMAIL.test(email) ? undefined : 'emailWrong';
}

export type InviteForm = { name: string; email: string; role: InviteRole; isReview: boolean };

/** Every problem in the invite, in the order the boxes appear. */
export function checkInvite(form: InviteForm): InviteProblem[] {
  return [checkFullName(form.name), checkEmail(form.email)].filter(
    (problem): problem is InviteProblem => problem !== undefined,
  );
}
