import { settingsHref } from './settings-href';

describe('settingsHref', () => {
  it('is the gear page under Account for a trainer', () => {
    expect(settingsHref({ role: 'trainer', trainerKey: 'burke' })).toBe(
      '/members/(account)/settings',
    );
  });

  it('is the Account tab itself for an owner and the admin', () => {
    expect(settingsHref({ role: 'owner' })).toBe('/members/(account)/account');
    expect(settingsHref({ role: 'system_admin' })).toBe('/members/(account)/account');
  });
});
