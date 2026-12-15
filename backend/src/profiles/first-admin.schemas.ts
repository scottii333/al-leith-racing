import { z } from 'zod';
import { fullNameSchema } from './profiles.schemas.js';

// Cognito's account id ("sub") looks like a UUID but does not follow its version rules, so only the shape is checked.
const COGNITO_SUB =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const firstAdminSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  fullName: fullNameSchema,
  cognitoId: z.string().trim().toLowerCase().regex(COGNITO_SUB),
});
export type FirstAdmin = z.infer<typeof firstAdminSchema>;
