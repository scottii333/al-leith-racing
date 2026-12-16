import { formatNumber } from '@/lib/format-number';

import { BELL_MAX, bellNumber } from './bell-number';

describe('bellNumber', () => {
  it('shows nothing when nothing is unread or the count is not known yet', () => {
    expect(bellNumber(0, 'en')).toBeUndefined();
    expect(bellNumber(undefined, 'en')).toBeUndefined();
  });

  it('shows the count from 1 to 99', () => {
    expect(bellNumber(1, 'en')).toBe('1');
    expect(bellNumber(BELL_MAX, 'en')).toBe('99');
  });

  it('says 99+ above 99', () => {
    expect(bellNumber(BELL_MAX + 1, 'en')).toBe('99+');
    expect(bellNumber(1500, 'en')).toBe('99+');
  });

  it('writes the figures as the rest of the Arabic app does', () => {
    expect(bellNumber(3, 'ar')).toBe(formatNumber(3, 'ar'));
    expect(bellNumber(250, 'ar')).toBe(`${formatNumber(BELL_MAX, 'ar')}+`);
  });
});
