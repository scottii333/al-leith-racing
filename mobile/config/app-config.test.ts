import type { ExpoConfig } from 'expo/config';

import {
  assertBuildSettings,
  buildAppConfig,
  buildProblems,
  readAppVariant,
  type BuildSettings,
} from '../app.config';

const live: BuildSettings = {
  apiUrl: 'https://api.al-leithracing.com',
  userPoolId: 'eu-north-1_AbC123xyz',
  clientId: 'abc123def456',
};
const preview: BuildSettings = {
  apiUrl: 'https://api-preview.al-leithracing.com',
  userPoolId: 'eu-north-1_bQJeWzA9g',
  clientId: 'abc123def456',
};

describe('buildProblems', () => {
  it('accepts a production build with the live address and a Stockholm pool', () => {
    expect(buildProblems('production', live)).toEqual([]);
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

  it('stops a preview build whose pool is not in Stockholm', () => {
    const problems = buildProblems('preview', { ...preview, userPoolId: 'me-central-1_AbC123xyz' });
    expect(problems.join(' ')).toContain('runs in eu-north-1');
  });

  it('stops a preview build that points at the development pool', () => {
    const problems = buildProblems('preview', { ...preview, userPoolId: 'eu-north-1_iZByxbCxz' });
    expect(problems.join(' ')).toContain('belongs to development');
  });

  it('stops a production build that points at the preview pool', () => {
    const problems = buildProblems('production', { ...live, userPoolId: 'eu-north-1_bQJeWzA9g' });
    expect(problems.join(' ')).toContain('belongs to preview');
  });

  it('stops a production build whose pool is not in Stockholm', () => {
    const problems = buildProblems('production', { ...live, userPoolId: 'me-central-1_AbC123xyz' });
    expect(problems.join(' ')).toContain('runs in eu-north-1');
  });

  it('stops a production build whose address is not the live one', () => {
    const problems = buildProblems('production', { ...live, apiUrl: 'https://api.example.com' });
    expect(problems).toEqual([
      'api.example.com is not a known production address (KNOWN in app.config.ts).',
    ]);
  });

  it('stops a production build that points at the development pool', () => {
    const problems = buildProblems('production', { ...live, userPoolId: 'eu-north-1_iZByxbCxz' });
    expect(problems.join(' ')).toContain('belongs to development');
  });

  it('stops a production build that points at this computer or a plain http address', () => {
    expect(buildProblems('production', { ...live, apiUrl: 'http://localhost:3000' })).toHaveLength(
      1,
    );
    expect(buildProblems('production', { ...live, apiUrl: 'https://localhost' })[0]).toContain(
      'not a public server',
    );
    expect(
      buildProblems('production', { ...live, apiUrl: 'https://192.168.1.4:3000' })[0],
    ).toContain('not a public server');
  });

  it('stops a production build that names a non-live environment', () => {
    for (const host of [
      'api.preview.al-leithracing.com',
      'api-preview.al-leithracing.com',
      'api-dev.al-leithracing.com',
      'dev.al-leithracing.com',
    ]) {
      expect(buildProblems('production', { ...live, apiUrl: `https://${host}` })[0]).toContain(
        'non-live',
      );
    }
  });

  it('stops a preview build that points at an address without preview in its name', () => {
    expect(buildProblems('preview', live)[0]).toContain('preview address');
  });

  it('stops a deployed build with a missing or malformed setting', () => {
    expect(buildProblems('production', { ...live, apiUrl: undefined })).toEqual([
      'EXPO_PUBLIC_API_URL is missing.',
    ]);
    expect(buildProblems('production', { ...live, userPoolId: undefined })).toEqual([
      'EXPO_PUBLIC_COGNITO_USER_POOL_ID is missing.',
    ]);
    expect(buildProblems('production', { ...live, userPoolId: 'nope' })[0]).toContain(
      'not a Cognito pool',
    );
    expect(buildProblems('production', { ...live, clientId: undefined })[0]).toContain('CLIENT_ID');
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

  it('stops a development build that uses the preview server or the preview pool', () => {
    const problems = buildProblems('development', {
      apiUrl: preview.apiUrl,
      userPoolId: preview.userPoolId,
      clientId: 'x',
    });

    expect(problems).toEqual([
      'A development build must not use the preview server.',
      'A development build must not use the preview sign-in pool.',
    ]);
  });

  it('stops a development build that uses the live server', () => {
    const problems = buildProblems('development', { ...live, userPoolId: undefined });
    expect(problems).toEqual(['A development build must not use the production server.']);
  });
});

describe('assertBuildSettings', () => {
  it('does nothing when the settings fit the build', () => {
    expect(() => assertBuildSettings('production', live)).not.toThrow();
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

  it('refuses a cloud build with no kind, so it is never mistaken for another', () => {
    expect(() => readAppVariant(undefined, true)).toThrow('APP_VARIANT is missing');
  });

  it('refuses a name it does not know', () => {
    expect(() => readAppVariant('staging', false)).toThrow(
      'is not development, preview or production',
    );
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

  it('removes the overlay and storage permissions from preview and production, not development', () => {
    const blocked = (variant: 'development' | 'preview' | 'production') =>
      buildAppConfig(fromAppJson, variant).android?.blockedPermissions;
    for (const variant of ['preview', 'production'] as const) {
      expect(blocked(variant)).toEqual(
        expect.arrayContaining([
          'android.permission.SYSTEM_ALERT_WINDOW',
          'android.permission.READ_EXTERNAL_STORAGE',
          'android.permission.WRITE_EXTERNAL_STORAGE',
        ]),
      );
    }
    expect(blocked('development')).toEqual([]);
  });

  it('keeps every other setting from app.json', () => {
    const config = buildAppConfig(fromAppJson, 'production');
    expect(config.slug).toBe('al-leith-racing');
    expect(config.ios?.supportsTablet).toBe(false);
    expect(config.android?.predictiveBackGestureEnabled).toBe(false);
  });
});
