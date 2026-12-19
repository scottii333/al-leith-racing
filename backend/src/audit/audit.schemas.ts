import { z } from 'zod';
import { limitSchema } from '../common/paging.js';

// The kinds of entry the admin can ask to see; each is one line of the app's Filter sheet.
const SHOW_KINDS = [
  'invites',
  'name_corrections',
  'access_removed',
  'reports_closed',
  'hidden_or_restored',
  'race_days_removed',
  'content_changes',
] as const;

// The parts of the public content, as the Filter sheet's "Content" line names them.
const CONTENT_KINDS = ['wins', 'team', 'horses', 'stable_numbers'] as const;

// What a closed report was about, as the record keeps it in `details.kind`.
const REPORTED_KINDS = ['update', 'comment', 'member'] as const;

// Only named zones: Postgres reads an offset such as +05:00 with the opposite sign, or fails on it.
const NAMED_ZONE = /^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/;

const timeZoneSchema = z.string().refine((zone) => {
  if (!NAMED_ZONE.test(zone)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}, 'Not a time zone');

export const auditPageSchema = z
  .object({
    limit: limitSchema,
    after: z.coerce.number().int().positive().optional(),
    show: z.enum(SHOW_KINDS).optional(),
    reported: z.enum(REPORTED_KINDS).optional(),
    content: z.enum(CONTENT_KINDS).optional(),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    month: z.coerce.number().int().min(1).max(12).optional(),
    timeZone: timeZoneSchema.default('UTC'),
  })
  .refine(
    (page) => page.reported === undefined || page.show === 'reports_closed',
    {
      path: ['reported'],
      message: 'Only closed reports have something they were reported for',
    },
  )
  .refine(
    (page) => page.content === undefined || page.show === 'content_changes',
    {
      path: ['content'],
      message: 'Only content changes have a part of the content',
    },
  );
export type AuditPage = z.infer<typeof auditPageSchema>;
