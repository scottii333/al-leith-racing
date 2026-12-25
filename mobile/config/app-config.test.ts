import type { ExpoConfig } from 'expo/config';

import appJson from '../app.json';
import {
  assertBuildSettings,
  buildAppConfig,
  buildProblems,
  goesToPhones,
  KNOWN,
  readAppVariant,
  type AppVariant,
  type BuildSettings,
  type Known,
} from '../app.config';

const live: BuildSettings = {
  apiUrl: 'https://api.al-leithracing.com',
  userPoolId: 'eu-north-1_WKUsrXtmj',
  clientId: '2k1li5lsmvffd4ot5jti6tvggh',
};
const preview: BuildSettings = {
  apiUrl: 'https://api-preview.al-leithracing.com',
  userPoolId: 'eu-north-1_bQJeWzA9g',
  clientId: '1aepfm7pe15jto5k326lmsiepi',
};
const development: BuildSettings = {
  apiUrl: undefined,
  userPoolId: 'eu-north-1_iZByxbCxz',
  clientId: '82grtij1d98if5jc703e5n9vj',
};
const nothing: BuildSettings = { apiUrl: undefined, userPoolId: undefined, clientId: undefined };

/** A list without production's sign-in values, to keep the "not set up yet" stop tested. */
const withoutProduction: Known = {
  ...KNOWN,
  production: { ...KNOWN.production, userPoolIds: [], clientIds: [] },
};
const productionProblems = (settings: BuildSettings) => buildProblems('production', settings);

describe('buildProblems', () => {
  it('accepts a production build with the live address, pool and app client', () => {
    expect(productionProblems(live)).toEqual([]);
  });

  it('stops every build of a kind that has no pool and app client written down', () => {
    expect(buildProblems('production', live, withoutProduction)).toEqual([
      'production is not set up yet: add its sign-in pool and app client to KNOWN in app.config.ts.',
    ]);
  });

  it('stops a production build whose pool or app client is not ours', () => {
    const pool = productionProblems({ ...live, userPoolId: 'eu-north-1_AbC123xyz' });
    const client = productionProblems({ ...live, clientId: 'abc123def456' });

    expect(pool).toEqual([
      'eu-north-1_AbC123xyz is not a known production pool (KNOWN in app.config.ts).',
    ]);
    expect(client).toEqual([
      'abc123def456 is not a known production app client (KNOWN in app.config.ts).',
    ]);
  });

  it('stops a preview build that points at the production pool', () => {
    const problems = buildProblems('preview', { ...preview, userPoolId: live.userPoolId });
    expect(problems.join(' ')).toContain('belongs to production');
  });

  it('accepts a preview build with the real preview address and pool', () => {
    expect(buildProblems('preview', preview)).toEqual([]);
  });

  it('stops a preview build with a preview-looking address or pool that is not ours', () => {
    const address = buildProblems('preview', {
      ...preview,
      apiUrl: 'https://api.preview.al-leithracing.com',
    });
    const pool = buildProblems('preview', { ...preview, userPoolId: 'eu-north-1_PrEvIeW01' });

    expect(address[0]).toContain('is not a known preview address');
    expect(pool[0]).toContain('is not a known preview pool');
  });

  it('stops a preview build whose app client is not the one of the preview pool', () => {
    expect(buildProblems('preview', { ...preview, clientId: 'abc123def456' })).toEqual([
      'abc123def456 is not a known preview app client (KNOWN in app.config.ts).',
    ]);
    expect(
      buildProblems('preview', { ...preview, clientId: development.clientId }).join(' '),
    ).toContain('belongs to development');
  });

  it('stops a preview build whose pool is not in Stockholm', () => {
    const problems = buildProblems('preview', { ...preview, userPoolId: 'me-central-1_AbC123xyz' });
    expect(problems.join(' ')).toContain('runs in eu-north-1');
  });

  it('stops a preview build that points at the development pool', () => {
    const problems = buildProblems('preview', { ...preview, userPoolId: 'eu-north-1_iZByxbCxz' });
    expect(problems.join(' ')).toContain('belongs to development');
  });

  it('stops a production build that points at the preview pool', () => {
    const problems = productionProblems({ ...live, userPoolId: 'eu-north-1_bQJeWzA9g' });
    expect(problems.join(' ')).toContain('belongs to preview');
  });

  it('stops a production build whose pool is not in Stockholm', () => {
    const problems = productionProblems({ ...live, userPoolId: 'me-central-1_AbC123xyz' });
    expect(problems.join(' ')).toContain('runs in eu-north-1');
  });

  it('stops a production build whose address is not the live one', () => {
    const problems = productionProblems({ ...live, apiUrl: 'https://api.example.com' });
    expect(problems).toEqual([
      'api.example.com is not a known production address (KNOWN in app.config.ts).',
    ]);
  });

  it('stops a production build that points at the development pool', () => {
    const problems = productionProblems({ ...live, userPoolId: 'eu-north-1_iZByxbCxz' });
    expect(problems.join(' ')).toContain('belongs to development');
  });

  it('stops a production build that points at this computer or a plain http address', () => {
    expect(productionProblems({ ...live, apiUrl: 'http://localhost:3000' })).toHaveLength(1);
    expect(productionProblems({ ...live, apiUrl: 'https://localhost' })[0]).toContain(
      'not a public server',
    );
    expect(productionProblems({ ...live, apiUrl: 'https://192.168.1.4:3000' })[0]).toContain(
      'not a public server',
    );
  });

  it('stops a production build that names a non-live environment', () => {
    for (const host of [
      'api.preview.al-leithracing.com',
      'api-preview.al-leithracing.com',
      'api-dev.al-leithracing.com',
      'dev.al-leithracing.com',
    ]) {
      expect(productionProblems({ ...live, apiUrl: `https://${host}` })[0]).toContain('non-live');
    }
  });

  it('stops a preview build that points at an address without preview in its name', () => {
    expect(buildProblems('preview', live)[0]).toContain('preview address');
  });

  it('stops a deployed build with a missing or malformed setting', () => {
    expect(productionProblems({ ...live, apiUrl: undefined })).toEqual([
      'EXPO_PUBLIC_API_URL is missing.',
    ]);
    expect(productionProblems({ ...live, userPoolId: undefined })).toEqual([
      'EXPO_PUBLIC_COGNITO_USER_POOL_ID is missing.',
    ]);
    expect(productionProblems({ ...live, userPoolId: 'nope' })[0]).toContain('not a Cognito pool');
    expect(productionProblems({ ...live, clientId: undefined })[0]).toContain('CLIENT_ID');
  });

  it('lets development use anything but the addresses of a deployed environment', () => {
    expect(
      buildProblems('development', {
        apiUrl: undefined,
        userPoolId: undefined,
        clientId: undefined,
      }),
    ).toEqual([]);
    expect(
      buildProblems('development', {
        apiUrl: 'http://192.168.1.4:3000',
        userPoolId: 'eu-north-1_iZByxbCxz',
        clientId: 'x',
      }),
    ).toEqual([]);
  });

  it('stops a development build that uses the preview server, pool or app client', () => {
    expect(buildProblems('development', preview)).toEqual([
      'A development build must not use the preview server.',
      'A development build must not use the preview sign-in pool.',
      'A development build must not use the preview app client.',
    ]);
  });

  it('stops a development build that uses the live server, pool or app client', () => {
    expect(buildProblems('development', live)).toEqual([
      'A development build must not use the production server.',
      'A development build must not use the production sign-in pool.',
      'A development build must not use the production app client.',
    ]);
  });
});

// `eas update --environment` picks the values and APP_VARIANT the kind: every wrong pair must stop.
describe('an update whose kind does not match its environment', () => {
  const environments = { development, preview, production: live, none: nothing };
  const kinds: AppVariant[] = ['development', 'preview', 'production'];
  const pairs = kinds.flatMap((kind) =>
    Object.entries(environments).map(([name, settings]) => ({ kind, name, settings })),
  );

  it.each(pairs)('$kind with the values of $name', ({ kind, name, settings }) => {
    // With no values at all only development passes, as every command on this computer needs.
    const fits = kind === name || (kind === 'development' && name === 'none');
    expect(buildProblems(kind, settings).length === 0).toBe(fits);
  });
});

describe('assertBuildSettings', () => {
  it('does nothing when the settings fit the build', () => {
    expect(() => assertBuildSettings('preview', preview)).not.toThrow();
  });

  it('throws a message that lists every problem', () => {
    expect(() =>
      assertBuildSettings('production', {
        apiUrl: 'http://localhost:3000',
        userPoolId: undefined,
        clientId: undefined,
      }),
    ).toThrow(/production build is stopped[\s\S]*https[\s\S]*USER_POOL_ID is missing/);
  });
});

const fromAppJson: ExpoConfig = {
  name: 'Al Leith Racing',
  slug: 'al-leith-racing',
  ios: { bundleIdentifier: 'com.alleithracing.app', supportsTablet: false },
  android: { package: 'com.alleithracing.app', predictiveBackGestureEnabled: false },
};

describe('readAppVariant', () => {
  it('reads the three kinds of build', () => {
    expect(readAppVariant('development', true)).toBe('development');
    expect(readAppVariant('preview', true)).toBe('preview');
    expect(readAppVariant('production', true)).toBe('production');
  });

  it('means development on this computer when nothing is set', () => {
    expect(readAppVariant(undefined, false)).toBe('development');
  });

  it('refuses a cloud build or an update with no kind, so it is never mistaken for another', () => {
    expect(() => readAppVariant(undefined, true)).toThrow('APP_VARIANT is missing');
  });

  it('refuses a name it does not know', () => {
    expect(() => readAppVariant('staging', false)).toThrow(
      'is not development, preview or production',
    );
  });
});

describe('goesToPhones', () => {
  it('is true for a cloud build and for the export that an update sends out', () => {
    expect(goesToPhones({ EAS_BUILD: 'true' } as unknown as NodeJS.ProcessEnv, undefined)).toBe(
      true,
    );
    expect(goesToPhones({} as NodeJS.ProcessEnv, 'export')).toBe(true);
  });

  it.each(['start', 'run:ios', 'export:embed', 'config', undefined])(
    'is false for %s on this computer',
    (command) => {
      expect(goesToPhones({} as NodeJS.ProcessEnv, command)).toBe(false);
    },
  );
});

describe('the iPhone questions in app.json', () => {
  it('have an Arabic version for Face ID and photos, for iPhone only', () => {
    const arabic = expect.stringMatching(/[\u0600-\u06FF]/);
    expect(appJson.expo.locales.ar).toEqual({
      ios: { NSFaceIDUsageDescription: arabic, NSPhotoLibraryUsageDescription: arabic },
    });
  });
});

describe('buildAppConfig', () => {
  it('gives preview its own name, ID, package and link scheme, so it sits beside the store app', () => {
    const config = buildAppConfig(fromAppJson, 'preview');
    expect(config.name).toBe('Al Leith Preview');
    expect(config.scheme).toBe('alleithracing-preview');
    expect(config.ios?.bundleIdentifier).toBe('com.alleithracing.app.preview');
    expect(config.android?.package).toBe('com.alleithracing.app.preview');
  });

  it('keeps the store ID and name in production and the same ID in development', () => {
    for (const variant of ['development', 'production'] as const) {
      const config = buildAppConfig(fromAppJson, variant);
      expect(config.ios?.bundleIdentifier).toBe('com.alleithracing.app');
      expect(config.android?.package).toBe('com.alleithracing.app');
      expect(config.scheme).toBe('alleithracing');
    }
  });

  const blocked = (variant: AppVariant) =>
    buildAppConfig(fromAppJson, variant).android?.blockedPermissions;

  it.each(['preview', 'production'] as const)(
    'removes the permissions the app does not use from %s',
    (variant) => {
      expect(blocked(variant)).toEqual(
        expect.arrayContaining([
          'android.permission.SYSTEM_ALERT_WINDOW',
          'android.permission.READ_EXTERNAL_STORAGE',
          'android.permission.WRITE_EXTERNAL_STORAGE',
          'com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE',
          'com.sec.android.provider.badge.permission.WRITE',
        ]),
      );
    },
  );

  it('removes nothing from development, whose menu needs the overlay', () => {
    expect(blocked('development')).toEqual([]);
  });

  const pluginsOf = (variant: AppVariant) =>
    buildAppConfig({ ...fromAppJson, plugins: ['expo-router'] }, variant).plugins;

  it.each(['preview', 'production'] as const)(
    'leaves the developer link start out of %s and keeps the other plugins',
    (variant) => {
      expect(pluginsOf(variant)).toEqual([
        'expo-router',
        ['expo-dev-client', { addGeneratedScheme: false }],
      ]);
    },
  );

  it('keeps the developer link start in development', () => {
    expect(pluginsOf('development')).toEqual(['expo-router']);
  });

  it('keeps every other setting from app.json', () => {
    const config = buildAppConfig(fromAppJson, 'production');
    expect(config.slug).toBe('al-leith-racing');
    expect(config.ios?.supportsTablet).toBe(false);
    expect(config.android?.predictiveBackGestureEnabled).toBe(false);
  });
});
