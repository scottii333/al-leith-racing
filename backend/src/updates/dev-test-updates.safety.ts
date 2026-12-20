// Only addresses of this computer: a deployed database (RDS) is always reached by a name on the network.
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export const REFUSALS = {
  notDevelopment:
    'Not run: NODE_ENV must be "development". Test updates are fake data for this computer only.',
  noDatabase:
    'Not run: DATABASE_URL is missing or is not a PostgreSQL address.',
  notLocal:
    'Not run: the database is not on this computer. Test updates never go into a deployed database.',
} as const;

// The answer says only why, never the address itself, so no password can end up in a terminal log.
export function devSeedRefusal(env: {
  NODE_ENV?: string;
  APP_ENV?: string;
  DATABASE_URL?: string;
}): string | undefined {
  if (env.NODE_ENV !== 'development') return REFUSALS.notDevelopment;
  // A computer that says it is preview or production is a mistake worth stopping, even with a local database.
  if (env.APP_ENV && env.APP_ENV !== 'development')
    return REFUSALS.notDevelopment;
  let url: URL;
  try {
    url = new URL(env.DATABASE_URL ?? '');
  } catch {
    return REFUSALS.noDatabase;
  }
  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:')
    return REFUSALS.noDatabase;
  // The PostgreSQL driver lets "?host=" replace the address, so it must not sneak a remote one in.
  const hostInQuery =
    url.searchParams.has('host') || url.searchParams.has('hostaddr');
  if (!LOCAL_HOSTS.has(url.hostname) || hostInQuery) return REFUSALS.notLocal;
  return undefined;
}
