import { z } from 'zod';

// A missing or wrong setting stops the server at start, not at the first request that needs it.
export const envSchema = z.object({
  // No default: a deployed server that forgets it must not start as "development" and show /docs.
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // Websites allowed to call from a browser, comma-separated (https only); empty means none.
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((list) =>
      list
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.url({ protocol: /^https$/ }))),
});

export type Env = z.infer<typeof envSchema>;
