import { shownDetails } from './audit.details.js';

describe('shownDetails', () => {
  it('keeps the role, the report facts and the race day facts', () => {
    expect(shownDetails({ role: 'owner' })).toEqual({ role: 'owner' });
    expect(shownDetails({ kind: 'update', action: 'remove_content' })).toEqual({
      kind: 'update',
      action: 'remove_content',
    });
    expect(shownDetails({ raceDate: '2026-12-20', venue: 'Meydan' })).toEqual({
      raceDate: '2026-12-20',
      venue: 'Meydan',
    });
    expect(shownDetails({ role: 'owner', account: 'review' })).toEqual({
      role: 'owner',
      account: 'review',
    });
  });

  it('drops the names and emails that older entries still hold', () => {
    expect(
      shownDetails({
        email: 'old@example.com',
        role: 'trainer',
        from: 'Old Name',
        to: 'New Name',
        fullName: 'Removed Person',
      }),
    ).toEqual({ role: 'trainer' });
  });

  it('drops values that are not text, and anything that is not an object', () => {
    expect(
      shownDetails({ role: { email: 'x@example.com' }, venue: 5 }),
    ).toEqual({});
    for (const odd of [null, undefined, 'text', 7, ['role']])
      expect(shownDetails(odd)).toEqual({});
  });
});
