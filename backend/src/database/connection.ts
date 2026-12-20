import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { PoolConfig } from 'pg';
import { z } from 'zod';
import { databaseEnvSchema } from '../config/database-env.js';

type DatabaseSettings = z.infer<typeof databaseEnvSchema>;

// Two folders up from src/database and from dist/database, so it works built and not built.
const RDS_BUNDLE = fileURLToPath(
  new URL('../../certs/rds-global-bundle.pem', import.meta.url),
);

// The address with the separately given password put in (URL-encoded by the URL class).
export function addressWithPassword(url: string, password?: string) {
  if (password === undefined) return url;
  const address = new URL(url);
  address.password = password;
  return address.href;
}

// The one place that decides how to reach the database; the server and every one-off task use it.
export function databaseConnection(settings: DatabaseSettings): PoolConfig {
  const connection: PoolConfig = {
    connectionString: addressWithPassword(
      settings.DATABASE_URL,
      settings.DATABASE_PASSWORD,
    ),
  };
  if (settings.DATABASE_SSL)
    // Verification stays on: an encrypted link to the wrong server is no protection.
    connection.ssl = {
      ca: readFileSync(settings.DATABASE_SSL_CA_FILE ?? RDS_BUNDLE, 'utf8'),
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2',
    };
  return connection;
}

// For the one-off tasks, which are not part of the Nest server.
export function databaseConnectionFromProcess(
  environment: NodeJS.ProcessEnv = process.env,
) {
  const settings = databaseEnvSchema.safeParse(environment);
  if (!settings.success) throw new Error(z.prettifyError(settings.error));
  return databaseConnection(settings.data);
}
