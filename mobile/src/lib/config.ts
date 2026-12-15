import Constants from 'expo-constants';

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

/** Which Cognito account list the app signs in to, and the app's own door into it. Both are public. */
export type CognitoConfig = { userPoolId: string; clientId: string };

/**
 * The Cognito settings for this build type, or nothing when they are missing or malformed. The
 * region is not a setting of its own: it is the start of the pool ID, so the two can never disagree.
 */
export function readCognitoConfig(
  userPoolId: string | undefined,
  clientId: string | undefined,
): CognitoConfig | undefined {
  if (!userPoolId || !clientId) return undefined;
  if (!/^[a-z]{2}(-[a-z]+)+-\d_[A-Za-z0-9]+$/.test(userPoolId)) return undefined;
  if (!/^[a-z0-9]+$/.test(clientId)) return undefined;
  return { userPoolId, clientId };
}

export const cognitoConfig = readCognitoConfig(
  process.env.EXPO_PUBLIC_COGNITO_USER_POOL_ID,
  process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID,
);

/** The port our API listens on when it runs on this computer (backend/.env). */
const DEV_API_PORT = 3000;

/**
 * Where our API is: set by each build, or in development the computer Metro runs on, so a change of
 * Wi-Fi does not break it. Plain http is only allowed in development.
 */
export function readApiUrl(
  url: string | undefined,
  devHostUri: string | undefined,
  isDev: boolean,
): string | undefined {
  if (url) {
    const address = isDev ? /^https?:\/\/[^\s/]+(\/[^\s]*)?$/ : /^https:\/\/[^\s/]+(\/[^\s]*)?$/;
    return address.test(url) ? url.replace(/\/+$/, '') : undefined;
  }
  const host = isDev ? devHostUri?.split(':')[0] : undefined;
  return host && /^[A-Za-z0-9.-]+$/.test(host) ? `http://${host}:${DEV_API_PORT}` : undefined;
}

export const apiUrl = readApiUrl(
  process.env.EXPO_PUBLIC_API_URL,
  Constants.expoConfig?.hostUri,
  __DEV__,
);
