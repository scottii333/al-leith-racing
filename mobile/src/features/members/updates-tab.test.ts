import { formatNumber } from '@/lib/format-number';

import { updatesTab } from './updates-tab';

describe('updatesTab', () => {
  it('shows no number at 0 or before the count is known', () => {
    expect(updatesTab(0, 'en')).toEqual({ badge: undefined, label: 'Updates' });
    expect(updatesTab(undefined, 'en')).toEqual({ badge: undefined, label: 'Updates' });
  });

  it('names the number for screen readers', () => {
    expect(updatesTab(3, 'en')).toEqual({ badge: '3', label: 'Updates, 3 new' });
  });

  it('says 99+ above 99, as our server stops at 100', () => {
    expect(updatesTab(100, 'en')).toEqual({ badge: '99+', label: 'Updates, 99+ new' });
  });

  it('writes the number and the name in Arabic', () => {
    const three = formatNumber(3, 'ar');
    expect(updatesTab(3, 'ar')).toEqual({ badge: three, label: `التحديثات، الجديد: ${three}` });
  });
});
