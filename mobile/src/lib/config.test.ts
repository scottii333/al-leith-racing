import { readSupabaseConfig } from '@/lib/config';

describe('readSupabaseConfig', () => {
  it('reads a good address and key, without a trailing slash', () => {
    expect(readSupabaseConfig('http://127.0.0.1:57321/', 'sb_publishable_x')).toEqual({
      url: 'http://127.0.0.1:57321',
      publishableKey: 'sb_publishable_x',
    });
  });

  it('gives nothing when a setting is missing', () => {
    expect(readSupabaseConfig(undefined, 'key')).toBeUndefined();
    expect(readSupabaseConfig('https://example.supabase.co', '')).toBeUndefined();
  });

  it('gives nothing for an address that is not a web address', () => {
    expect(readSupabaseConfig('127.0.0.1:57321', 'key')).toBeUndefined();
    expect(readSupabaseConfig('javascript:alert(1)', 'key')).toBeUndefined();
  });
});
