import { filterQuery, isFiltered, NO_FILTER, tidyFilter } from './record-filter';

describe('tidyFilter', () => {
  it('keeps "Reported" only for closed reports', () => {
    expect(tidyFilter({ show: 'invites', reported: 'update' })).toEqual({ show: 'invites' });
    expect(tidyFilter({ show: 'reports_closed', reported: 'member' })).toEqual({
      show: 'reports_closed',
      reported: 'member',
    });
    expect(tidyFilter({ reported: 'comment' })).toEqual({});
  });
});

describe('isFiltered', () => {
  it('is false for no choice, or for a Reported choice that cannot count', () => {
    expect(isFiltered(NO_FILTER)).toBe(false);
    expect(isFiltered({ reported: 'update' })).toBe(false);
    expect(isFiltered({ month: 12 })).toBe(true);
    expect(isFiltered({ show: 'invites' })).toBe(true);
  });
});

describe('filterQuery', () => {
  it('says nothing when nothing is chosen, and no time zone without a date', () => {
    expect(filterQuery(NO_FILTER, 'UTC')).toBe('');
    expect(filterQuery({ show: 'invites' }, 'Asia/Dubai')).toBe('&show=invites');
  });

  it('sends the time zone, safely written, only with a month or a year', () => {
    expect(filterQuery({ year: 2026 }, 'Asia/Dubai')).toBe('&year=2026&timeZone=Asia%2FDubai');
    expect(filterQuery({ month: 3 }, 'UTC')).toBe('&month=3&timeZone=UTC');
  });

  it('never sends Reported with another Show', () => {
    expect(filterQuery({ show: 'hidden_or_restored', reported: 'update' }, 'UTC')).toBe(
      '&show=hidden_or_restored',
    );
  });
});
