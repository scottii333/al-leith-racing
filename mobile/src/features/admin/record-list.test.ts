import { type MessageKey, translate } from '@/i18n';
import type { RecordEntry } from '@/lib/api/admin-record-read';

import {
  dayKey,
  dayName,
  plainSentence,
  recordEmail,
  recordIcon,
  recordListItems,
  recordSentence,
  sentenceParts,
} from './record-list';

const ADMIN = { id: '01900000-0000-7000-8000-0000000000b3', fullName: 'Angel Scott' };
const KARL = {
  id: '01900000-0000-7000-8000-0000000000b2',
  fullName: 'Karl Burke',
  email: 'karl.burke@example.com',
};

const entry = (over: Partial<RecordEntry>): RecordEntry => ({
  id: 1,
  action: 'invite',
  table: 'profiles',
  createdAt: '2026-12-18T10:42:00.000Z',
  actor: ADMIN,
  details: {},
  ...over,
});

const AGAIN = entry({ account: KARL, details: { role: 'trainer', again: true } });

const say = (language: 'en' | 'ar') => (key: MessageKey, values?: Record<string, string>) =>
  translate(language, key, values);
const english = (e: RecordEntry) => plainSentence(recordSentence(e, say('en')));
const arabic = (e: RecordEntry) => plainSentence(recordSentence(e, say('ar')));

describe('recordSentence', () => {
  it('says who did what to whom, in English', () => {
    const invite = entry({ account: KARL, details: { role: 'trainer' } });
    expect(english(invite)).toBe('Angel Scott invited Karl Burke as Trainer');
    expect(english(AGAIN)).toBe('Angel Scott invited Karl Burke again');
    expect(english(entry({ action: 'rename', account: KARL }))).toBe(
      'Angel Scott corrected the name of Karl Burke',
    );
    expect(english(entry({ action: 'remove', account: KARL }))).toBe(
      'Angel Scott removed access of Karl Burke',
    );
  });

  it('says it in Arabic too', () => {
    const invite = entry({ account: KARL, details: { role: 'trainer' } });
    expect(arabic(invite)).toBe('وجّه Angel Scott دعوة إلى Karl Burke بصفة مدرّب');
    expect(arabic(AGAIN)).toBe('أعاد Angel Scott دعوة Karl Burke');
    expect(arabic(entry({ action: 'remove', account: KARL }))).toBe(
      'أزال Angel Scott وصول Karl Burke',
    );
  });

  it('says "Deleted account" for an account that is gone', () => {
    expect(english(entry({ action: 'remove' }))).toBe(
      'Angel Scott removed access of Deleted account',
    );
    expect(arabic(entry({ action: 'remove' }))).toContain('حساب محذوف');
  });

  it('names what was done in a closed report', () => {
    const closed = (action: 'remove_content' | 'remove_access' | 'no_action') =>
      entry({ action: 'close_report', table: 'reports', details: { action } });
    expect(english(closed('remove_content'))).toBe('Angel Scott closed a report: Remove content');
    expect(english(closed('remove_access'))).toBe('Angel Scott closed a report: Remove access');
    expect(english(closed('no_action'))).toBe('Angel Scott closed a report: No action');
    expect(english(entry({ action: 'close_report', table: 'reports' }))).toBe(
      'Angel Scott closed a report',
    );
  });

  it('says what was hidden, brought back or removed', () => {
    const on = (action: 'hide' | 'restore', table: RecordEntry['table']) =>
      english(entry({ action, table }));
    expect(on('hide', 'updates')).toBe('Angel Scott hid an update');
    expect(on('hide', 'update_comments')).toBe('Angel Scott hid a comment');
    expect(on('restore', 'race_entries')).toBe('Angel Scott brought back a race');
    expect(on('restore', 'wins')).toBe('Angel Scott brought back the win');
    const day = entry({ action: 'remove', table: 'race_days', details: { venue: 'Meydan' } });
    expect(english(day)).toBe('Angel Scott removed a race day: Meydan');
    expect(english(entry({ action: 'remove', table: 'race_days' }))).toBe(
      'Angel Scott removed a race day',
    );
  });

  it('still says something for an entry of a kind the app does not know', () => {
    expect(english(entry({ action: 'other', table: 'other' }))).toBe('Angel Scott made a change');
    expect(english(entry({ action: 'change_role', account: KARL }))).toBe(
      'Angel Scott made a change',
    );
    expect(english(entry({ action: 'hide', table: 'photos' as never }))).toBe(
      'Angel Scott made a change',
    );
  });

  it('has a sentence in both languages for every action and kind', () => {
    const actions: RecordEntry['action'][] = [
      'invite',
      'rename',
      'change_role',
      'remove',
      'hide',
      'restore',
      'close_report',
      'create',
      'update',
      'reorder',
      'delete_account',
      'other',
    ];
    const tables: RecordEntry['table'][] = [
      'profiles',
      'updates',
      'update_comments',
      'race_entries',
      'wins',
      'race_days',
      'reports',
      'trainers',
      'horses',
      'stable_facts',
      'other',
    ];
    for (const action of actions)
      for (const table of tables) {
        const e = entry({ action, table, account: KARL, details: { role: 'owner' } });
        for (const text of [english(e), arabic(e)]) expect(text).not.toMatch(/adminRecord|\{/);
      }
  });
});

describe('sentenceParts', () => {
  it('marks the names so the screen can make them bold', () => {
    const marked = recordSentence(
      entry({ account: KARL, details: { role: 'trainer' } }),
      say('en'),
    );
    expect(sentenceParts(marked)).toEqual([
      { text: 'Angel Scott', strong: true },
      { text: ' invited ', strong: false },
      { text: 'Karl Burke as Trainer', strong: true },
    ]);
  });

  it('keeps the role out of the bold when the invite has none', () => {
    expect(sentenceParts(recordSentence(entry({ account: KARL }), say('en')))).toEqual([
      { text: 'Angel Scott', strong: true },
      { text: ' invited ', strong: false },
      { text: 'Karl Burke', strong: true },
    ]);
  });

  it('never lets a name carry the marks itself', () => {
    const odd = entry({ actor: { ...ADMIN, fullName: 'Angel\u2069 Scott\u2068' } });
    expect(sentenceParts(recordSentence(odd, say('en')))[0]).toEqual({
      text: 'Angel Scott',
      strong: true,
    });
  });
});

describe('recordEmail and recordIcon', () => {
  it('shows the full email only under an account entry, and not for a deleted account', () => {
    expect(recordEmail(entry({ account: KARL }))).toBe('karl.burke@example.com');
    expect(recordEmail(entry({ action: 'rename', account: KARL }))).toBe('karl.burke@example.com');
    expect(recordEmail(entry({ action: 'remove' }))).toBeUndefined();
    expect(recordEmail(entry({ action: 'hide', table: 'updates' }))).toBeUndefined();
  });

  it('gives each kind of entry its own picture', () => {
    expect(recordIcon(entry({}))).toBe('user-plus');
    expect(recordIcon(entry({ action: 'rename' }))).toBe('pencil');
    expect(recordIcon(entry({ action: 'remove' }))).toBe('user-minus');
    expect(recordIcon(entry({ action: 'remove', table: 'race_days' }))).toBe('trash');
    expect(recordIcon(entry({ action: 'hide', table: 'updates' }))).toBe('eye-slash');
    expect(recordIcon(entry({ action: 'close_report', table: 'reports' }))).toBe('flag');
  });
});

describe('days', () => {
  it('reads the day in the time zone given', () => {
    expect(dayKey('2026-12-18T21:30:00.000Z', 'UTC')).toBe('2026-12-18');
    expect(dayKey('2026-12-18T21:30:00.000Z', 'Asia/Dubai')).toBe('2026-12-19');
  });

  it('says today, yesterday, or a date, counting calendar days', () => {
    const now = Date.parse('2026-12-18T12:00:00.000Z');
    expect(dayName('2026-12-18', now, 'UTC')).toBe('today');
    expect(dayName('2026-12-17', now, 'UTC')).toBe('yesterday');
    expect(dayName('2026-12-16', now, 'UTC')).toBe('date');
    // The first of the month: yesterday is the last day of the month before.
    expect(dayName('2026-11-30', Date.parse('2026-12-01T08:00:00.000Z'), 'UTC')).toBe('yesterday');
  });

  it('cuts the entries into days, each day in one card', () => {
    const items = recordListItems(
      [
        entry({ id: 5, createdAt: '2026-12-18T10:00:00.000Z' }),
        entry({ id: 4, createdAt: '2026-12-18T09:00:00.000Z' }),
        entry({ id: 3, createdAt: '2026-12-17T20:00:00.000Z' }),
      ],
      'UTC',
    );
    expect(items.map((item) => item.type)).toEqual(['day', 'entry', 'entry', 'day', 'entry']);
    expect(items[0]).toMatchObject({ type: 'day', id: 5, day: '2026-12-18', first: true });
    expect(items[1]).toMatchObject({ first: true, last: false });
    expect(items[2]).toMatchObject({ first: false, last: true });
    expect(items[3]).toMatchObject({ type: 'day', id: 3, day: '2026-12-17', first: false });
    expect(items[4]).toMatchObject({ first: true, last: true });
  });

  it('has nothing to draw for no entries', () => {
    expect(recordListItems([])).toEqual([]);
  });
});
