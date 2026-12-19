import { type MessageKey, translate } from '@/i18n';
import type { RecordEntry } from '@/lib/api/admin-record-read';

import { plainSentence, recordArea, recordIcon, recordSentence } from './record-list';

const ADMIN = { id: '01900000-0000-7000-8000-0000000000b3', fullName: 'Angel Scott' };

const entry = (over: Partial<RecordEntry>): RecordEntry => ({
  id: 1,
  action: 'update',
  table: 'wins',
  createdAt: '2026-12-18T10:42:00.000Z',
  actor: ADMIN,
  details: {},
  ...over,
});

const say = (language: 'en' | 'ar') => (key: MessageKey, values?: Record<string, string>) =>
  translate(language, key, values);
const english = (e: RecordEntry) => plainSentence(recordSentence(e, say('en')));
const arabic = (e: RecordEntry) => plainSentence(recordSentence(e, say('ar')));

describe('the record of content changes', () => {
  it('says what was done to the public content', () => {
    const on = (action: RecordEntry['action'], table: RecordEntry['table']) =>
      english(entry({ action, table }));
    expect(on('create', 'horses')).toBe('Angel Scott added the horse');
    expect(on('create', 'trainers')).toBe('Angel Scott added the trainer');
    expect(on('create', 'wins')).toBe('Angel Scott added the win');
    expect(on('update', 'wins')).toBe('Angel Scott edited the win');
    expect(on('update', 'trainers')).toBe('Angel Scott edited the trainer');
    expect(on('update', 'stable_facts')).toBe('Angel Scott changed the stable numbers');
    expect(on('reorder', 'trainers')).toBe('Angel Scott reordered the team');
    expect(on('hide', 'wins')).toBe('Angel Scott hid the win');
    expect(on('hide', 'horses')).toBe('Angel Scott hid the horse');
    expect(on('restore', 'trainers')).toBe('Angel Scott brought back the trainer');
    expect(arabic(entry({ action: 'reorder', table: 'trainers' }))).toBe(
      'أعاد Angel Scott ترتيب الفريق',
    );
  });

  it('says "made a change" for a content action that does not fit its table', () => {
    expect(english(entry({ action: 'hide', table: 'stable_facts' }))).toBe(
      'Angel Scott made a change',
    );
    expect(english(entry({ action: 'reorder', table: 'wins' }))).toBe('Angel Scott made a change');
  });

  it('gives each kind its own picture', () => {
    expect(recordIcon(entry({ action: 'create', table: 'horses' }))).toBe('plus-circle');
    expect(recordIcon(entry({ action: 'update', table: 'wins' }))).toBe('pencil');
    expect(recordIcon(entry({ action: 'reorder', table: 'trainers' }))).toBe('reorder');
    expect(recordIcon(entry({ action: 'update', table: 'stable_facts' }))).toBe('chart-bar');
  });

  it('names the part of the content under a content entry, and nothing else', () => {
    const area = (table: RecordEntry['table'], language: 'en' | 'ar' = 'en') =>
      recordArea(entry({ action: 'update', table }), say(language));
    expect(area('wins')).toBe('Wins');
    expect(area('horses')).toBe('Horses');
    expect(area('trainers')).toBe('Team');
    expect(area('stable_facts')).toBe('Stable numbers');
    expect(area('stable_facts', 'ar')).toBe('أرقام الإسطبل');
    expect(area('profiles')).toBeUndefined();
    expect(area('other')).toBeUndefined();
  });
});
