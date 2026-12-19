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

  it('keeps "Content" only for content changes', () => {
    expect(tidyFilter({ show: 'content_changes', content: 'wins' })).toEqual({
      show: 'content_changes',
      content: 'wins',
    });
    expect(tidyFilter({ show: 'invites', content: 'wins' })).toEqual({ show: 'invites' });
    expect(tidyFilter({ content: 'team' })).toEqual({});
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

  it('sends Show "Content changes" with the part of the content when one is chosen', () => {
    expect(filterQuery({ show: 'content_changes' }, 'UTC')).toBe('&show=content_changes');
    expect(filterQuery({ show: 'content_changes', content: 'stable_numbers' }, 'UTC')).toBe(
      '&show=content_changes&content=stable_numbers',
    );
    expect(filterQuery({ show: 'invites', content: 'wins' }, 'UTC')).toBe('&show=invites');
  });

  it('never sends Reported with another Show', () => {
    expect(filterQuery({ show: 'hidden_or_restored', reported: 'update' }, 'UTC')).toBe(
      '&show=hidden_or_restored',
    );
  });
});
