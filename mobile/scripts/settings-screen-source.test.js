const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// Jest cannot draw Settings, so its source is read: Android has no push yet, so it offers no row for it.
describe('Settings source', () => {
  const file = join(__dirname, '../src/features/settings/settings-screen.tsx');
  const source = readFileSync(file, 'utf8');

  it('shows the Notifications row on iPhone only', () => {
    expect(source).toMatch(/\{Platform\.OS === 'ios' \? <NotificationsRow \/> : null\}/);
    expect(source.match(/<NotificationsRow/g)).toHaveLength(1);
  });
});
