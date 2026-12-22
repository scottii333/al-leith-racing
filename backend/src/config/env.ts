import { z } from 'zod';
import { appEnvSchema, checkAppEnv } from './app-env.js';
import {
  checkDatabaseTls,
  databaseShape,
  isLocalDatabase,
} from './database-env.js';

// A missing or wrong setting stops the server at start, not at the first request that needs it.
export const envSchema = z
  .object({
    // No default: a deployed server that forgets it must not start as "development" and show /docs.
    NODE_ENV: z.enum(['development', 'test', 'production']),
    // Which place this is: development, preview (testers) or production (live). Sample data and test accounts are allowed only in the first two (decision 0100).
    APP_ENV: appEnvSchema.optional(),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    ...databaseShape,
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
    // How many servers (API Gateway, a load balancer) sit in front of this one. Not set means 0 (none), so a visitor's address cannot be forged (OWASP API4); production must set it, see below.
    TRUSTED_PROXIES: z.coerce.number().int().min(0).max(5).optional(),
    // Database limits (OWASP API4): a slow query is cut off and a full pool fails fast, instead of every request hanging.
    DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
    DATABASE_STATEMENT_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .min(100)
      .max(60_000)
      .default(5000),
    DATABASE_CONNECT_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .min(100)
      .max(60_000)
      .default(3000),
    // A secret that API Gateway adds to every call (header x-origin-secret); a call without it never reaches a feature. Kept in AWS Secrets Manager, read when the task starts. Empty means no check, which only a computer with no gateway may do.
    ORIGIN_SECRET: z.string().min(32).max(256).optional(),
    // Cognito's account list and our app's id in it, to check sign-in passes. Public values, not secrets.
    COGNITO_USER_POOL_ID: z
      .string()
      .regex(/^[a-z]{2}(-[a-z]+)+-\d_[A-Za-z0-9]+$/),
    COGNITO_CLIENT_ID: z.string().regex(/^[a-z0-9]+$/),
    // The private bucket for update photos and videos (decision 0085). A public name, not a secret; none means posting says "not available".
    MEDIA_BUCKET: z
      .string()
      .regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/)
      .optional(),
    // The translation key lives only on the server (AWS Secrets Manager when deployed). Without it the server starts and translating says "not configured" (decision 0105).
    OPENAI_API_KEY: z
      .string()
      .trim()
      .max(300)
      .optional()
      .transform((value) => value || undefined),
    // The Apple push application in Amazon SNS (decision 0110), made by hand; it holds Apple's key. A public address, not a secret. Not set means no push is sent.
    PUSH_APNS_APPLICATION_ARN: z
      .string()
      .trim()
      .regex(
        /^arn:aws:sns:[a-z]{2}(-[a-z]+)+-\d:\d{12}:app\/APNS(_SANDBOX)?\/[A-Za-z0-9_.-]{1,256}$/,
      )
      .optional()
      .or(z.literal('').transform(() => undefined)),
    // Which OpenAI model translates; the code has a default, so this is only set to change it.
    OPENAI_TRANSLATION_MODEL: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9._-]{1,64}$/)
      .optional()
      .or(z.literal('').transform(() => undefined)),
  })
  .superRefine(checkDatabaseTls)
  .superRefine(checkAppEnv)
  // "development" and "test" skip the production guards and open /docs, so a server on a real database must never say either (OWASP API8, API9).
  .refine(
    (env) => env.NODE_ENV === 'production' || isLocalDatabase(env.DATABASE_URL),
    {
      path: ['NODE_ENV'],
      message:
        'development and test are only for a database on this computer; a deployed server says production',
    },
  )
  // Production is always behind API Gateway, so 0 or a forgotten setting would put every visitor in one rate-limit bucket (OWASP API4).
  .refine(
    (env) => env.NODE_ENV !== 'production' || (env.TRUSTED_PROXIES ?? 0) >= 1,
    {
      path: ['TRUSTED_PROXIES'],
      message: 'production must set TRUSTED_PROXIES to 1 or more',
    },
  )
  // Deployed servers are reachable on the internet through the gateway, so a missing secret would leave the back door open (OWASP API8).
  .refine((env) => env.NODE_ENV !== 'production' || !!env.ORIGIN_SECRET, {
    path: ['ORIGIN_SECRET'],
    message: 'production must set ORIGIN_SECRET (32 characters or more)',
  });

export type Env = z.infer<typeof envSchema>;
