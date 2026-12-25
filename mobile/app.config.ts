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

/** The public values that belong to one kind of build. */
type KnownValues = { userPoolIds: string[]; clientIds: string[]; apiHosts: string[] };
export type Known = Record<AppVariant, KnownValues>;

/**
 * The public values of each kind of build, so one can never be built or updated with another's.
 * Production's pool and app client go in the day they exist; until then it is refused (docs/environments.md).
 */
export const KNOWN: Known = {
  development: {
    userPoolIds: ['eu-north-1_iZByxbCxz'],
    clientIds: ['82grtij1d98if5jc703e5n9vj'],
    apiHosts: [],
  },
  preview: {
    userPoolIds: ['eu-north-1_bQJeWzA9g'],
    clientIds: ['1aepfm7pe15jto5k326lmsiepi'],
    apiHosts: ['api-preview.al-leithracing.com'],
  },
  production: { userPoolIds: [], clientIds: [], apiHosts: ['api.al-leithracing.com'] },
};

const WORD_FOR: Record<keyof KnownValues, string> = {
  userPoolIds: 'pool',
  clientIds: 'app client',
  apiHosts: 'address',
};

const VARIANTS: AppVariant[] = ['development', 'preview', 'production'];
const DEPLOYED: AppVariant[] = ['preview', 'production'];
const NOT_LIVE_WORDS = ['dev', 'development', 'preview', 'staging', 'test', 'localhost'];
const PRIVATE_HOST = /^(localhost|\d{1,3}(\.\d{1,3}){3}|\[.*\]|.*\.(local|internal|lan))$/;
const POOL_ID = /^([a-z]{2}(?:-[a-z]+)+-\d)_[A-Za-z0-9]+$/;

function hostOf(url: string): string | undefined {
  const match = /^https:\/\/([^\s/:?#]+)(:\d+)?([/?#]\S*)?$/.exec(url);
  return match?.[1]?.toLowerCase();
}

/** Says when a value is not one of this kind of build, and whose it is. */
function ownerProblems(
  known: Known,
  variant: AppVariant,
  kind: keyof KnownValues,
  value: string,
): string[] {
  const problems: string[] = [];
  const own = known[variant][kind];
  if (own.length > 0 && !own.includes(value)) {
    problems.push(`${value} is not a known ${variant} ${WORD_FOR[kind]} (KNOWN in app.config.ts).`);
  }
  const other = VARIANTS.find((name) => name !== variant && known[name][kind].includes(value));
  if (other) problems.push(`${value} belongs to ${other}, so a ${variant} build must not use it.`);
  return problems;
}

function addressProblems(known: Known, variant: AppVariant, apiUrl: string | undefined): string[] {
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
  return [...problems, ...ownerProblems(known, variant, 'apiHosts', host)];
}

function poolProblems(known: Known, variant: AppVariant, userPoolId: string | undefined): string[] {
  if (!userPoolId) return ['EXPO_PUBLIC_COGNITO_USER_POOL_ID is missing.'];
  const problems: string[] = [];
  const region = POOL_ID.exec(userPoolId)?.[1];
  if (!region) problems.push('EXPO_PUBLIC_COGNITO_USER_POOL_ID is not a Cognito pool ID.');
  else if (region !== REGION_OF[variant]) {
    problems.push(`The pool is in ${region}, but ${variant} runs in ${REGION_OF[variant]}.`);
  }
  return [...problems, ...ownerProblems(known, variant, 'userPoolIds', userPoolId)];
}

function clientProblems(known: Known, variant: AppVariant, clientId: string | undefined): string[] {
  if (!clientId || !/^[a-z0-9]+$/.test(clientId)) {
    return ['EXPO_PUBLIC_COGNITO_CLIENT_ID is missing or not a Cognito client ID.'];
  }
  return ownerProblems(known, variant, 'clientIds', clientId);
}

/** Without a pool and an app client to compare with, a wrong one could not be told from the right one. */
function notSetUpYet(known: Known, variant: AppVariant): string[] {
  const { userPoolIds, clientIds } = known[variant];
  if (userPoolIds.length > 0 && clientIds.length > 0) return [];
  return [
    `${variant} is not set up yet: add its sign-in pool and app client to KNOWN in app.config.ts.`,
  ];
}

/** Development may use anything except what belongs to a deployed environment. */
function developmentProblems(known: Known, { apiUrl, userPoolId, clientId }: BuildSettings) {
  const host = /^https?:\/\/([^\s/:?#]+)/.exec(apiUrl ?? '')?.[1]?.toLowerCase();
  const ownerOf = (kind: keyof KnownValues, value: string | undefined) =>
    DEPLOYED.find((name) => value && known[name][kind].includes(value));
  return [
    { owner: ownerOf('apiHosts', host), what: 'server' },
    { owner: ownerOf('userPoolIds', userPoolId), what: 'sign-in pool' },
    { owner: ownerOf('clientIds', clientId), what: 'app client' },
  ].flatMap(({ owner, what }) =>
    owner ? [`A development build must not use the ${owner} ${what}.`] : [],
  );
}

/**
 * What is wrong with the settings of this kind of build, as plain sentences. A deployed build
 * (preview, production) needs a public https server and its own sign-in pool; development may use
 * anything except the addresses of a deployed environment.
 */
export function buildProblems(
  variant: AppVariant,
  settings: BuildSettings,
  known: Known = KNOWN,
): string[] {
  if (!DEPLOYED.includes(variant)) return developmentProblems(known, settings);
  return [
    ...notSetUpYet(known, variant),
    ...addressProblems(known, variant, settings.apiUrl),
    ...poolProblems(known, variant, settings.userPoolId),
    ...clientProblems(known, variant, settings.clientId),
  ];
}

/** Stops the build, with every problem listed, when a deployed build points at the wrong environment. */
export function assertBuildSettings(variant: AppVariant, settings: BuildSettings): void {
  const problems = buildProblems(variant, settings);
  if (problems.length === 0) return;
  throw new Error(`The ${variant} build is stopped:\n- ${problems.join('\n- ')}`);
}

/** True for a cloud build and for `expo export`, which `eas update` runs to make what phones download. */
export function goesToPhones(env: NodeJS.ProcessEnv, command: string | undefined): boolean {
  return env.EAS_BUILD === 'true' || command === 'export';
}

/**
 * Which kind of build this is. A missing value means development for local commands; what goes to
 * phones must name its kind, so it can never be mistaken for another.
 */
export function readAppVariant(value: string | undefined, mustBeNamed: boolean): AppVariant {
  if (!value) {
    if (mustBeNamed)
      throw new Error(
        'APP_VARIANT is missing: a build takes it from eas.json, an update from its command (docs/environments.md).',
      );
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

/** The unread number on the app's icon, which this app never sets: each phone maker has its own permission for it. */
const ICON_BADGE_PERMISSIONS = [
  'android.permission.READ_APP_BADGE',
  'com.anddoes.launcher.permission.UPDATE_COUNT',
  'com.htc.launcher.permission.READ_SETTINGS',
  'com.htc.launcher.permission.UPDATE_SHORTCUT',
  'com.huawei.android.launcher.permission.CHANGE_BADGE',
  'com.huawei.android.launcher.permission.READ_SETTINGS',
  'com.huawei.android.launcher.permission.WRITE_SETTINGS',
  'com.majeur.launcher.permission.UPDATE_BADGE',
  'com.oppo.launcher.permission.READ_SETTINGS',
  'com.oppo.launcher.permission.WRITE_SETTINGS',
  'com.sec.android.provider.badge.permission.READ',
  'com.sec.android.provider.badge.permission.WRITE',
  'com.sonyericsson.home.permission.BROADCAST_BADGE',
  'com.sonymobile.home.permission.PROVIDER_INSERT_BADGE',
  'me.everything.badger.permission.BADGE_COUNT_READ',
  'me.everything.badger.permission.BADGE_COUNT_WRITE',
];

/**
 * Asked for by a library but not needed by a store build (docs/releasing.md says why for each).
 * Google Play reviews every permission a release asks for.
 */
const RELEASE_BLOCKED_PERMISSIONS = [
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE',
  ...ICON_BADGE_PERMISSIONS,
];

/** Without this, the developer package gives a store build a second link start that only development needs. */
const NO_DEVELOPER_LINK: NonNullable<ExpoConfig['plugins']> = [
  ['expo-dev-client', { addGeneratedScheme: false }],
];

/** The app's settings for one kind of build, on top of the fixed ones in app.json. */
export function buildAppConfig(config: ExpoConfig, variant: AppVariant): ExpoConfig {
  const { name, id, scheme } = IDENTITY[variant];
  const isDevelopment = variant === 'development';
  const blocked = isDevelopment ? [] : RELEASE_BLOCKED_PERMISSIONS;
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
    plugins: [...(config.plugins ?? []), ...(isDevelopment ? [] : NO_DEVELOPER_LINK)],
  };
}

/** What Expo reads: app.json plus what differs per kind of build, after the build guard passes. */
export default ({ config }: ConfigContext): ExpoConfig => {
  const variant = readAppVariant(
    process.env.APP_VARIANT,
    goesToPhones(process.env, process.argv[2]),
  );
  assertBuildSettings(variant, {
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
    userPoolId: process.env.EXPO_PUBLIC_COGNITO_USER_POOL_ID,
    clientId: process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID,
  });
  return buildAppConfig(config as ExpoConfig, variant);
};
