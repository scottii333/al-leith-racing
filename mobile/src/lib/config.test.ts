import { readApiUrl, readCognitoConfig, readSupabaseConfig } from '@/lib/config';

describe('readSupabaseConfig', () => {
  it('reads a good address and key, without a trailing slash', () => {
    expect(readSupabaseConfig('http://127.0.0.1:57321/', 'sb_publishable_x', true)).toEqual({
      url: 'http://127.0.0.1:57321',
      publishableKey: 'sb_publishable_x',
    });
  });

  it('gives nothing when a setting is missing', () => {
    expect(readSupabaseConfig(undefined, 'key', true)).toBeUndefined();
    expect(readSupabaseConfig('https://example.supabase.co', '', true)).toBeUndefined();
  });

  it('gives nothing for an address that is not a web address', () => {
    expect(readSupabaseConfig('127.0.0.1:57321', 'key', true)).toBeUndefined();
    expect(readSupabaseConfig('javascript:alert(1)', 'key', true)).toBeUndefined();
  });

  it('accepts only https outside development, so a store build never signs in over plain http', () => {
    expect(readSupabaseConfig('http://127.0.0.1:57321', 'key', false)).toBeUndefined();
    expect(readSupabaseConfig('https://example.supabase.co', 'key', false)).toEqual({
      url: 'https://example.supabase.co',
      publishableKey: 'key',
    });
  });
});

describe('readCognitoConfig', () => {
  it('reads a good pool ID and app client ID', () => {
    expect(readCognitoConfig('eu-north-1_AbC123', 'abc123def456')).toEqual({
      userPoolId: 'eu-north-1_AbC123',
      clientId: 'abc123def456',
    });
  });

  it('gives nothing when a setting is missing, so sign-in says it is not available', () => {
    expect(readCognitoConfig(undefined, 'abc123')).toBeUndefined();
    expect(readCognitoConfig('eu-north-1_AbC123', '')).toBeUndefined();
  });

  it('gives nothing for a pool ID without its region, or a malformed client ID', () => {
    expect(readCognitoConfig('AbC123', 'abc123')).toBeUndefined();
    expect(readCognitoConfig('eu-north-1_AbC123', 'abc 123')).toBeUndefined();
  });
});

describe('readApiUrl', () => {
  it('uses the address a build sets, without a trailing slash', () => {
    expect(readApiUrl('https://api.example.com/', undefined, false)).toBe(
      'https://api.example.com',
    );
  });

  it('accepts only https outside development', () => {
    expect(readApiUrl('http://api.example.com', undefined, false)).toBeUndefined();
    expect(readApiUrl('http://192.168.1.5:3000', undefined, true)).toBe('http://192.168.1.5:3000');
  });

  it('refuses something that is not a web address', () => {
    expect(readApiUrl('javascript:alert(1)', undefined, true)).toBeUndefined();
    expect(readApiUrl('api.example.com', undefined, true)).toBeUndefined();
  });

  it('in development, without a setting, uses the computer Metro runs on', () => {
    expect(readApiUrl(undefined, '192.168.1.5:8082', true)).toBe('http://192.168.1.5:3000');
    expect(readApiUrl(undefined, 'localhost:8082', true)).toBe('http://localhost:3000');
  });

  it('never guesses an address outside development', () => {
    expect(readApiUrl(undefined, '192.168.1.5:8082', false)).toBeUndefined();
    expect(readApiUrl(undefined, undefined, true)).toBeUndefined();
  });
});
