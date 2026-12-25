import { z } from 'zod';
import { hasHiddenCharacters } from '../common/invisible-text.js';

// The same rule as the app (mobile/src/features/admin/member-input.ts): letters in any alphabet, no initials.
const NAME_WORD = /^[\p{L}][\p{L}\p{M}'’-]*$/u;
const ONE_LETTER = /^\p{L}\p{M}*$/u;

export const fullNameSchema = z
  .string()
  .transform((name) => name.trim().replace(/\s+/g, ' '))
  .pipe(
    z
      .string()
      .min(1)
      .max(80)
      .refine(
        (name) => name.split(' ').every((word) => NAME_WORD.test(word)),
        'Use letters only',
      )
      .refine((name) => !hasHiddenCharacters(name), 'Use letters only')
      .refine(
        (name) => !name.split(' ').some((word) => ONE_LETTER.test(word)),
        'Write full names, never initials',
      ),
  );

// Small letters, as the database keeps them, so one person cannot get two accounts. 128 is Cognito's limit.
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(128));

export const renameSchema = z.object({ fullName: fullNameSchema });
export type Rename = z.infer<typeof renameSchema>;

// A new system admin is made by Al Leith Racing, never in the app (R2).
const invitedRoleSchema = z.enum(['owner', 'trainer']);

// An account is a full name, an email and a role, never a place on the public team (decision 0063).
export const inviteSchema = z.object({
  role: invitedRoleSchema,
  fullName: fullNameSchema,
  email: emailSchema,
  // For the stores' reviewers only (decision 0125); an older app does not send it, and the account is then a member's.
  isReview: z.boolean().default(false),
});
export type Invite = z.infer<typeof inviteSchema>;

// The rules version the app showed; whether it is the current one is checked in the service (409).
export const acceptRulesSchema = z.object({
  version: z.number().int().min(1).max(32_767),
});
export type AcceptRules = z.infer<typeof acceptRulesSchema>;

// The admin and owner screens load whole lists, so a page holds up to 100 accounts; the cursor is the last id seen.
export const accountsPageSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(100),
  after: z.uuid().optional(),
});
export type AccountsPage = z.infer<typeof accountsPageSchema>;
