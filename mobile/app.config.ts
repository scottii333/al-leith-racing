import type { ConfigContext, ExpoConfig } from 'expo/config';

// Expo loads only this file, not other files next to it, so the build rules live here and are tested
// from config/app-config.test.ts. app.json holds what is the same in every build.

/** The three kinds of build (decision 0035, docs/environments.md). */
export type AppVariant = 'development' | 'preview' | 'production';

/** The public settings a build carries. All three are public by design: no secret is ever read here. */
export type BuildSettings = {
  apiUrl: string | undefined;
  userPoolId: string | undefined;
  clientId: string | undefined;
};

/** Every kind of build signs in to a pool in Stockholm (decisions 0054, 0104, 0115), so KNOWN below is what tells the pools apart. */
const REGION_OF: Record<AppVariant, string> = {
  development: 'eu-north-1',
  preview: 'eu-north-1',
  production: 'eu-north-1',
};

/**
 * The addresses we already know for each kind of build, so one can never be built with another's.
 * An empty list means "not created yet": fill it in the day the stack exists (docs/environments.md).
 */
const KNOWN: Record<AppVariant, { userPoolIds: string[]; apiHosts: string[] }> = {
  development: { userPoolIds: ['eu-north-1_iZByxbCxz'], apiHosts: [] },
  preview: {
    userPoolIds: ['eu-north-1_bQJeWzA9g'],
    apiHosts: ['api-preview.al-leithracing.com'],
  },
  production: { userPoolIds: [], apiHosts: ['api.al-leithracing.com'] },
};

const DEPLOYED: AppVariant[] = ['preview', 'production'];
const NOT_LIVE_WORDS = ['dev', 'development', 'preview', 'staging', 'test', 'localhost'];
const PRIVATE_HOST = /^(localhost|\d{1,3}(\.\d{1,3}){3}|\[.*\]|.*\.(local|internal|lan))$/;
const POOL_ID = /^([a-z]{2}(?:-[a-z]+)+-\d)_[A-Za-z0-9]+$/;

function hostOf(url: string): string | undefined {
  const match = /^https:\/\/([^\s/:?#]+)(:\d+)?([/?#]\S*)?$/.exec(url);
  return match?.[1]?.toLowerCase();
}

function addressProblems(variant: AppVariant, apiUrl: string | undefined): string[] {
  if (!apiUrl) return ['EXPO_PUBLIC_API_URL is missing.'];
  const host = hostOf(apiUrl);
  if (!host) return ['EXPO_PUBLIC_API_URL must be an https address.'];
  const problems: string[] = [];
  // Split on dots and dashes, so both api.preview.example.com and api-preview.example.com name their environment.
  const words = host.split(/[.-]/);
  if (PRIVATE_HOST.test(host)) {
    problems.push(`EXPO_PUBLIC_API_URL points at ${host}, which is not a public server.`);
  }
  if (variant === 'production' && words.some((word) => NOT_LIVE_WORDS.includes(word))) {
    problems.push(`A production build must not use ${host}: it names a non-live environment.`);
  }
  if (variant === 'preview' && !words.includes('preview')) {
    problems.push(`A preview build must use a preview address, not ${host}.`);
  }
  const own = KNOWN[variant].apiHosts;
  if (own.length > 0 && !own.includes(host)) {
    problems.push(`${host} is not a known ${variant} address (KNOWN in app.config.ts).`);
  }
  const other = (Object.keys(KNOWN) as AppVariant[]).find(
    (name) => name !== variant && KNOWN[name].apiHosts.includes(host),
  );
  if (other) problems.push(`${host} belongs to ${other}, so a ${variant} build must not use it.`);
  return problems;
}

function poolProblems(variant: AppVariant, userPoolId: string, clientId: string | undefined) {
  const problems: string[] = [];
  const region = POOL_ID.exec(userPoolId)?.[1];
  if (!region) problems.push('EXPO_PUBLIC_COGNITO_USER_POOL_ID is not a Cognito pool ID.');
  else if (region !== REGION_OF[variant]) {
    problems.push(`The pool is in ${region}, but ${variant} runs in ${REGION_OF[variant]}.`);
  }
  if (!clientId || !/^[a-z0-9]+$/.test(clientId)) {
    problems.push('EXPO_PUBLIC_COGNITO_CLIENT_ID is missing or not a Cognito client ID.');
  }
  const own = KNOWN[variant].userPoolIds;
  if (own.length > 0 && !own.includes(userPoolId)) {
    problems.push(`${userPoolId} is not a known ${variant} pool (KNOWN in app.config.ts).`);
  }
  const other = (Object.keys(KNOWN) as AppVariant[]).find(
    (name) => name !== variant && KNOWN[name].userPoolIds.includes(userPoolId),
  );
  if (other)
    problems.push(`${userPoolId} belongs to ${other}, so a ${variant} build must not use it.`);
  return problems;
}

/**
 * What is wrong with the settings of this kind of build, as plain sentences. A deployed build
 * (preview, production) needs a public https server and its own sign-in pool; development may use
 * anything except the addresses of a deployed environment.
 */
export function buildProblems(variant: AppVariant, settings: BuildSettings): string[] {
  const { apiUrl, userPoolId, clientId } = settings;
  if (!DEPLOYED.includes(variant)) {
    const host = /^https?:\/\/([^\s/:?#]+)/.exec(apiUrl ?? '')?.[1]?.toLowerCase();
    const hostOwner = DEPLOYED.find((name) => host && KNOWN[name].apiHosts.includes(host));
    const poolOwner = DEPLOYED.find(
      (name) => userPoolId && KNOWN[name].userPoolIds.includes(userPoolId),
    );
    return [
      ...(hostOwner ? [`A development build must not use the ${hostOwner} server.`] : []),
      ...(poolOwner ? [`A development build must not use the ${poolOwner} sign-in pool.`] : []),
    ];
  }
  return [
    ...addressProblems(variant, apiUrl),
    ...(userPoolId
      ? poolProblems(variant, userPoolId, clientId)
      : ['EXPO_PUBLIC_COGNITO_USER_POOL_ID is missing.']),
  ];
}

/** Stops the build, with every problem listed, when a deployed build points at the wrong environment. */
export function assertBuildSettings(variant: AppVariant, settings: BuildSettings): void {
  const problems = buildProblems(variant, settings);
  if (problems.length === 0) return;
  throw new Error(`The ${variant} build is stopped:\n- ${problems.join('\n- ')}`);
}

const VARIANTS: AppVariant[] = ['development', 'preview', 'production'];

/**
 * Which kind of build this is. Outside a cloud build a missing value means development, so local
 * commands need no setting; a cloud build without one stops, so it can never be mistaken for another.
 */
export function readAppVariant(value: string | undefined, isCloudBuild: boolean): AppVariant {
  if (!value) {
    if (isCloudBuild)
      throw new Error('APP_VARIANT is missing: set it in the build profile in eas.json.');
    return 'development';
  }
  const variant = VARIANTS.find((name) => name === value);
  if (!variant)
    throw new Error(`APP_VARIANT "${value}" is not development, preview or production.`);
  return variant;
}

/**
 * What tells the builds apart on a phone. Development keeps today's name and ID because it is never
 * sent to a store, and a new one would change every Maestro flow and the generated folder names.
 */
const IDENTITY: Record<AppVariant, { name: string; id: string; scheme: string }> = {
  development: { name: 'Al Leith Racing', id: 'com.alleithracing.app', scheme: 'alleithracing' },
  preview: {
    name: 'Al Leith Preview',
    id: 'com.alleithracing.app.preview',
    scheme: 'alleithracing-preview',
  },
  production: { name: 'Al Leith Racing', id: 'com.alleithracing.app', scheme: 'alleithracing' },
};

/**
 * Not needed by a store build: the development menu overlay and storage access that the phone's own
 * photo picker makes unnecessary. Google Play reviews every permission a release asks for.
 */
const RELEASE_BLOCKED_PERMISSIONS = [
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
];

/** The app's settings for one kind of build, on top of the fixed ones in app.json. */
export function buildAppConfig(config: ExpoConfig, variant: AppVariant): ExpoConfig {
  const { name, id, scheme } = IDENTITY[variant];
  const blocked = variant === 'development' ? [] : RELEASE_BLOCKED_PERMISSIONS;
  return {
    ...config,
    name,
    scheme,
    ios: { ...config.ios, bundleIdentifier: id },
    android: {
      ...config.android,
      package: id,
      blockedPermissions: [...(config.android?.blockedPermissions ?? []), ...blocked],
    },
  };
}

/** What Expo reads: app.json plus what differs per kind of build, after the build guard passes. */
export default ({ config }: ConfigContext): ExpoConfig => {
  const variant = readAppVariant(process.env.APP_VARIANT, process.env.EAS_BUILD === 'true');
  assertBuildSettings(variant, {
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
    userPoolId: process.env.EXPO_PUBLIC_COGNITO_USER_POOL_ID,
    clientId: process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID,
  });
  return buildAppConfig(config as ExpoConfig, variant);
};
