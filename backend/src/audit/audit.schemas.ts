import { z } from 'zod';
import { limitSchema } from '../common/paging.js';

export const auditPageSchema = z.object({
  limit: limitSchema,
  after: z.coerce.number().int().positive().optional(),
});
export type AuditPage = z.infer<typeof auditPageSchema>;
