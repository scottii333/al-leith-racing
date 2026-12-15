import { settingsHref } from './settings-href';

describe('settingsHref', () => {
  it('is the gear page under Account for a trainer', () => {
    expect(settingsHref({ role: 'trainer', userId: 'u-3' })).toBe('/members/(account)/settings');
  });

  it('is the Account tab itself for an owner and the admin', () => {
    expect(settingsHref({ role: 'owner', userId: 'u-1' })).toBe('/members/(account)/account');
    expect(settingsHref({ role: 'system_admin', userId: 'u-2' })).toBe(
      '/members/(account)/account',
    );
  });
});
