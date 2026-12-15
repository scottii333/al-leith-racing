import { z } from 'zod';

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

// A new system admin is made by Al Leith Racing, never in the app; a trainer account needs its trainer (R2).
export const changeRoleSchema = z.discriminatedUnion('role', [
  z.object({ role: z.literal('owner') }),
  z.object({ role: z.literal('trainer'), trainerId: z.uuid() }),
]);
export type ChangeRole = z.infer<typeof changeRoleSchema>;

// The same choices as the app's Invite screen (mobile/src/features/admin/member-input.ts).
export const inviteSchema = z.discriminatedUnion('role', [
  z.object({
    role: z.literal('owner'),
    fullName: fullNameSchema,
    email: emailSchema,
  }),
  z.object({
    role: z.literal('trainer'),
    trainerId: z.uuid(),
    fullName: fullNameSchema,
    email: emailSchema,
  }),
]);
export type Invite = z.infer<typeof inviteSchema>;
