/** Where our Supabase is and its public key. Both are public: they ship inside the app. */
export type SupabaseConfig = { url: string; publishableKey: string };

/**
 * The settings for this build type, or nothing when they are missing or malformed (for example a
 * released app before the live project exists). Sign-in then says it is not available yet.
 */
export function readSupabaseConfig(
  url: string | undefined,
  publishableKey: string | undefined,
  allowHttp: boolean,
): SupabaseConfig | undefined {
  if (!url || !publishableKey) return undefined;
  // Plain http is only for the practice copy on this computer; a store build must use https.
  const address = allowHttp ? /^https?:\/\/[^\s]+$/ : /^https:\/\/[^\s]+$/;
  if (!address.test(url)) return undefined;
  return { url: url.replace(/\/+$/, ''), publishableKey };
}

// Expo replaces these names with their values when the app is built, so they must be written out in full.
export const supabaseConfig = readSupabaseConfig(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  __DEV__,
);
