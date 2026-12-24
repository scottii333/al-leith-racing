import { z } from 'zod';
import { envSchema } from './env.js';

// What the nightly clean-up needs besides the database, so it runs without the server's sign-in settings.
export const cleanUpEnvSchema = z.object({
  // Needed here, unlike for the server: without a bucket there is nothing to clean.
  MEDIA_BUCKET: envSchema.shape.MEDIA_BUCKET.unwrap(),
});
