import { readSupabaseConfig } from '@/lib/config';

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
