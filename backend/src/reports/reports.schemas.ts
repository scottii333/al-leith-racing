import { z } from 'zod';

// Spam or advertising; rude, abusive or hateful; false or misleading; something else (decision 0075).
export const REPORT_REASONS = ['spam', 'abuse', 'false', 'other'] as const;

// The same limits as the database (app.reports): trimmed, at most 500, and required for "Something else".
export const createReportSchema = z
  .object({
    kind: z.enum(['update', 'comment', 'member']),
    id: z.uuid(),
    reason: z.enum(REPORT_REASONS),
    details: z
      .string()
      .trim()
      .max(500)
      .optional()
      .transform((value) => value || undefined),
  })
  .refine((report) => report.reason !== 'other' || report.details, {
    message: 'Say what is wrong',
    path: ['details'],
  });
export type CreateReport = z.infer<typeof createReportSchema>;
