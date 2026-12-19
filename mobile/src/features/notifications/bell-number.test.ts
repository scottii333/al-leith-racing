import { formatNumber } from '@/lib/format-number';

import { BELL_MAX, bellNumber, bellSpoken } from './bell-number';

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

describe('bellSpoken', () => {
  it('says nothing when nothing is unread', () => {
    expect(bellSpoken(0, 'en')).toBeUndefined();
    expect(bellSpoken(undefined, 'en')).toBeUndefined();
  });

  it('says the count up to 99', () => {
    expect(bellSpoken(7, 'en')).toEqual({ key: 'notifications.unreadCount', count: '7' });
    expect(bellSpoken(BELL_MAX, 'en')).toEqual({ key: 'notifications.unreadCount', count: '99' });
  });

  it('says "more than 99" above 99 instead of reading "99 plus"', () => {
    expect(bellSpoken(100, 'en')).toEqual({ key: 'notifications.unreadMany', count: '99' });
    expect(bellSpoken(100, 'ar')).toEqual({
      key: 'notifications.unreadMany',
      count: formatNumber(BELL_MAX, 'ar'),
    });
  });
});
