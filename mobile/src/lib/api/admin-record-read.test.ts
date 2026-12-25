import { readRecordEntry, readRecordPage } from './admin-record-read';

const ADMIN = { id: '01900000-0000-7000-8000-0000000000b3', fullName: 'Angel Scott' };
const KARL = {
  id: '01900000-0000-7000-8000-0000000000b2',
  fullName: 'Karl Burke',
  email: 'karl.burke@example.com',
};

// The shape our server sends (backend/src/audit/audit.service.ts).
const invite = {
  id: 12,
  action: 'invite',
  targetTable: 'profiles',
  targetId: KARL.id,
  details: { role: 'trainer' },
  createdAt: '2026-12-18T10:42:00.000Z',
  actor: ADMIN,
  target: KARL,
};

describe('readRecordEntry', () => {
  it('reads an invite with the account as it is today and the role it gave', () => {
    expect(readRecordEntry(invite)).toEqual({
      id: 12,
      action: 'invite',
      table: 'profiles',
      createdAt: '2026-12-18T10:42:00.000Z',
      actor: ADMIN,
      account: KARL,
      details: { role: 'trainer' },
    });
  });

  it('reads an invite that was sent again', () => {
    const again = readRecordEntry({ ...invite, details: { role: 'trainer', kind: 'again' } });
    expect(again?.details).toEqual({ role: 'trainer', again: true });
  });

  it('has no account for a deleted one, so the screen says "Deleted account"', () => {
    const entry = readRecordEntry({ ...invite, action: 'remove', details: {}, target: null });
    expect(entry?.table).toBe('profiles');
    expect(entry?.account).toBeUndefined();
  });

  it('tells an account deleted by the admin from one its owner deleted', () => {
    const deleted = { ...invite, action: 'delete_account', details: {}, target: null };
    expect(readRecordEntry(deleted)?.byAdmin).toBe(true);
    const own = { ...deleted, actor: { id: KARL.id, fullName: 'Deleted account' } };
    expect(readRecordEntry(own)).not.toHaveProperty('byAdmin');
    expect(readRecordEntry({ ...deleted, targetId: null })).not.toHaveProperty('byAdmin');
  });

  it('reads a closed report and a removed race day by their few facts', () => {
    const report = readRecordEntry({
      ...invite,
      action: 'close_report',
      targetTable: 'reports',
      details: { kind: 'update', action: 'remove_content' },
      target: null,
    });
    expect(report).toMatchObject({
      action: 'close_report',
      details: { action: 'remove_content', kind: 'update' },
    });
    const day = readRecordEntry({
      ...invite,
      action: 'remove',
      targetTable: 'race_days',
      details: { raceDate: '2026-12-20', venue: 'Meydan' },
      target: null,
    });
    expect(day).toMatchObject({ table: 'race_days', details: { venue: 'Meydan' } });
  });

  it('never keeps a name or email from the details, or a word it does not know', () => {
    const entry = readRecordEntry({
      ...invite,
      details: {
        role: 'pirate',
        email: 'old@example.com',
        action: 'delete_everything',
        kind: 'horse',
        from: 'Old',
      },
    });
    expect(entry?.details).toEqual({});
  });

  it('reads the content changes of the public content', () => {
    for (const [action, targetTable] of [
      ['create', 'horses'],
      ['update', 'stable_facts'],
      ['reorder', 'trainers'],
    ] as const)
      expect(readRecordEntry({ ...invite, action, targetTable })).toMatchObject({
        action,
        table: targetTable,
      });
  });

  it('still shows an entry whose action or kind is newer than the app', () => {
    const entry = readRecordEntry({ ...invite, action: 'archive', targetTable: 'photos' });
    expect(entry).toMatchObject({ action: 'other', table: 'other' });
  });

  it('drops an entry whose number, time or actor is wrong', () => {
    for (const bad of [
      { ...invite, id: 0 },
      { ...invite, id: '12' },
      { ...invite, createdAt: 'yesterday' },
      { ...invite, actor: { id: 'x', fullName: 'Angel Scott' } },
      { ...invite, actor: null },
      null,
      'text',
    ])
      expect(readRecordEntry(bad)).toBeUndefined();
  });

  it('shows no account when its email or id is wrong', () => {
    expect(readRecordEntry({ ...invite, target: { ...KARL, email: '' } })?.account).toBeUndefined();
    expect(readRecordEntry({ ...invite, target: { ...KARL, id: 'x' } })?.account).toBeUndefined();
  });
});

describe('readRecordPage', () => {
  it('reads the entries and where the next page starts', () => {
    expect(readRecordPage({ items: [invite], next: '12' })?.next).toBe('12');
    expect(readRecordPage({ items: [invite], next: null })).toEqual({
      items: [expect.objectContaining({ id: 12 })],
    });
  });

  it('reads how many entries match, and ignores a count that is not a whole number', () => {
    expect(readRecordPage({ items: [], next: null, count: 6 })?.count).toBe(6);
    expect(readRecordPage({ items: [], next: null, count: 0 })?.count).toBe(0);
    for (const count of [-1, 1.5, '6', null]) {
      expect(readRecordPage({ items: [], next: null, count })).toEqual({ items: [] });
    }
  });

  it('drops a bad row, not the page', () => {
    expect(readRecordPage({ items: [invite, { id: 'x' }], next: null })?.items).toHaveLength(1);
  });

  it('refuses a cursor of another shape, and an answer that is not a page', () => {
    for (const next of ['0', '-3', '1.5', 'open_1', '1234567890123456', ' 4']) {
      expect(readRecordPage({ items: [], next })).toEqual({ items: [] });
    }
    expect(readRecordPage({ items: 'x' })).toBeUndefined();
    expect(readRecordPage(undefined)).toBeUndefined();
  });
});
