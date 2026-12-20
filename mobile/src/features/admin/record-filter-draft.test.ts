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
  it('runs from 2026 to this year, oldest first', () => {
    expect(recordYears(2028)).toEqual([2026, 2027, 2028]);
    expect(recordYears(2026)).toEqual([2026]);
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
