export const REFUSALS = {
  production:
    'Not run: this is the production environment. Sample data and test accounts never go into the live database.',
  notPreview:
    'Not run: APP_ENV must be exactly "preview". Sample data and test accounts are for the preview environment only.',
  noDatabase:
    'Not run: DATABASE_URL is missing or is not a PostgreSQL address.',
} as const;

// Checked before any connection is made. The answer says only why, never the address, so no password reaches a log.
export function previewSeedRefusal(env: {
  APP_ENV?: string;
  DATABASE_URL?: string;
}): string | undefined {
  if (env.APP_ENV === 'production') return REFUSALS.production;
  // Exactly "preview": a missing, misspelt or differently-capitalised name is a stop, never a guess.
  if (env.APP_ENV !== 'preview') return REFUSALS.notPreview;
  try {
    const { protocol } = new URL(env.DATABASE_URL ?? '');
    if (protocol !== 'postgres:' && protocol !== 'postgresql:')
      return REFUSALS.noDatabase;
  } catch {
    return REFUSALS.noDatabase;
  }
  return undefined;
}
