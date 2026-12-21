import {
  CONTENT_CHOICES,
  contentOn,
  monthNames,
  recordYears,
  reportedOn,
  withContent,
  withDate,
  withReported,
  withShow,
} from './record-filter-draft';

describe('recordYears', () => {
  const at = (year: number) => `${year}-06-15T12:00:00.000Z`;

  it('is this year alone in 2026 while the record has no entries, and runs from 2026 later', () => {
    expect(recordYears([], 2026)).toEqual([2026]);
    expect(recordYears([], 2027)).toEqual([2026, 2027]);
  });

  it('starts at the oldest entry and ends this year, oldest first', () => {
    expect(recordYears([at(2027), at(2025)], 2028)).toEqual([2025, 2026, 2027, 2028]);
  });

  it('does not depend on the order of the entries', () => {
    expect(recordYears([at(2025), at(2027)], 2027)).toEqual(
      recordYears([at(2027), at(2025)], 2027),
    );
  });

  it('offers no year before the oldest entry or before 2026', () => {
    expect(recordYears([at(2026)], 2026)).toEqual([2026]);
    expect(recordYears([at(2028)], 2028)).toEqual([2026, 2027, 2028]);
  });

  it('keeps 2026 when only the newest entries are loaded', () => {
    expect(recordYears([at(2027), at(2027)], 2027)).toEqual([2026, 2027]);
  });

  it('follows the new year without a change', () => {
    expect(recordYears([at(2026)], 2027)).toEqual([2026, 2027]);
  });

  it('reaches an entry dated after this year when the clock was set back', () => {
    expect(recordYears([at(2028), at(2026)], 2026)).toEqual([2026, 2027, 2028]);
  });

  it('still starts at 2026 when every entry is in the future', () => {
    expect(recordYears([at(2028)], 2026)).toEqual([2026, 2027, 2028]);
  });

  it('keeps the chosen year even when the entries do not reach it', () => {
    expect(recordYears([at(2026)], 2026, 2024)).toEqual([2024, 2025, 2026]);
    expect(recordYears([at(2026)], 2026, 2028)).toEqual([2026, 2027, 2028]);
    expect(recordYears([], 2026, 2025)).toEqual([2025, 2026]);
  });

  it('leaves the list alone when the chosen year is already in it', () => {
    expect(recordYears([at(2025)], 2027, 2026)).toEqual([2025, 2026, 2027]);
  });

  it('skips a moment that is not a date', () => {
    expect(recordYears(['not a date', at(2025)], 2026)).toEqual([2025, 2026]);
  });
});

describe('monthNames', () => {
  it('gives twelve names, January first', () => {
    const names = monthNames('en');
    expect(names).toHaveLength(12);
    expect(names[0]).toBe('January');
    expect(names[11]).toBe('December');
  });

  it('gives twelve names in Arabic too', () => {
    expect(monthNames('ar')).toHaveLength(12);
  });

  it('never holds a digit in either language', () => {
    for (const language of ['en', 'ar'] as const) {
      expect(monthNames(language).join('')).not.toMatch(/[0-9\u0660-\u0669]/u);
    }
  });
});

describe('withShow', () => {
  it('keeps Reported while Show is Reports closed', () => {
    const draft = withReported(withShow({}, 'reports_closed'), 'comment');
    expect(draft).toEqual({ show: 'reports_closed', reported: 'comment' });
  });

  it('drops Reported when Show changes to anything else', () => {
    const draft = withShow({ show: 'reports_closed', reported: 'update' }, 'invites');
    expect(draft).toEqual({ show: 'invites' });
  });

  it('clears Show for All and keeps the date', () => {
    expect(withShow({ show: 'invites', year: 2026 }, 'all')).toEqual({ year: 2026 });
  });
});

describe('withReported', () => {
  it('clears it for Anything', () => {
    const draft = withReported({ show: 'reports_closed', reported: 'member' }, 'any');
    expect(draft).toEqual({ show: 'reports_closed' });
  });

  it('is ignored while Show is not Reports closed', () => {
    expect(withReported({ show: 'invites' }, 'update')).toEqual({ show: 'invites' });
  });
});

describe('Content', () => {
  it('lists Anything first, then the four parts', () => {
    expect(CONTENT_CHOICES).toEqual(['any', 'wins', 'team', 'horses', 'stable_numbers']);
  });

  it('is on only for Content changes, and is kept only there', () => {
    expect(contentOn({ show: 'content_changes' })).toBe(true);
    expect(contentOn({ show: 'invites' })).toBe(false);
    expect(withContent({ show: 'content_changes' }, 'horses')).toEqual({
      show: 'content_changes',
      content: 'horses',
    });
    expect(withContent({ show: 'content_changes', content: 'horses' }, 'any')).toEqual({
      show: 'content_changes',
    });
    expect(withContent({ show: 'invites' }, 'wins')).toEqual({ show: 'invites' });
    expect(withShow({ show: 'content_changes', content: 'wins' }, 'invites')).toEqual({
      show: 'invites',
    });
  });
});

describe('reportedOn', () => {
  it('is on only for Reports closed', () => {
    expect(reportedOn({ show: 'reports_closed' })).toBe(true);
    expect(reportedOn({ show: 'invites' })).toBe(false);
    expect(reportedOn({})).toBe(false);
  });
});

describe('withDate', () => {
  it('sets and clears month and year', () => {
    expect(withDate({ show: 'invites' }, { month: 3, year: 2026 })).toEqual({
      show: 'invites',
      month: 3,
      year: 2026,
    });
    expect(withDate({ month: 3, year: 2026 }, {})).toEqual({ month: undefined, year: undefined });
  });
});
