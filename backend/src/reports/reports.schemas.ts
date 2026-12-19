import { z } from 'zod';
import { limitSchema } from '../common/paging.js';
import { safeText } from '../common/safe-text.js';

// Spam or advertising; rude, abusive or hateful; false or misleading; something else (decision 0075).
const REPORT_REASONS = ['spam', 'abuse', 'false', 'other'] as const;

// The same limits as the database (app.reports): trimmed, at most 500, and required for "Something else".
export const createReportSchema = z
  .object({
    kind: z.enum(['update', 'comment', 'member']),
    id: z.uuid(),
    reason: z.enum(REPORT_REASONS),
    details: safeText(500, { multiline: true, min: 0 })
      .optional()
      .transform((value) => value || undefined),
  })
  .refine((report) => report.reason !== 'other' || report.details, {
    message: 'Say what is wrong',
    path: ['details'],
  });
export type CreateReport = z.infer<typeof createReportSchema>;

// Remove content, Remove access or No action: the same words as the database's reports_action check.
const REPORT_ACTIONS = [
  'remove_content',
  'remove_access',
  'no_action',
] as const;
export type ReportAction = (typeof REPORT_ACTIONS)[number];

export const closeReportSchema = z.object({ action: z.enum(REPORT_ACTIONS) });
export type CloseReport = z.infer<typeof closeReportSchema>;

// Open reports come first and closed ones after, so the cursor says which part of the list it is in.
const REPORTS_CURSOR =
  /^(open|closed)_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

export const reportsPageSchema = z.object({
  limit: limitSchema,
  after: z.string().regex(REPORTS_CURSOR).optional(),
});
export type ReportsPage = z.infer<typeof reportsPageSchema>;

export function readReportsCursor(after: string | undefined) {
  const match = after ? REPORTS_CURSOR.exec(after) : null;
  return match
    ? { state: match[1] as 'open' | 'closed', id: match[2]! }
    : undefined;
}
