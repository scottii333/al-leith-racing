import { type MessageKey, translate } from '@/i18n';
import type { RecordEntry } from '@/lib/api/admin-record-read';

import { recordReported, recordReview } from './record-list';

const entry = (over: Partial<RecordEntry>): RecordEntry => ({
  id: 1,
  action: 'invite',
  table: 'profiles',
  createdAt: '2026-12-18T10:42:00.000Z',
  actor: { id: '01900000-0000-7000-8000-0000000000b3', fullName: 'Angel Scott' },
  details: {},
  ...over,
});

const say = (language: 'en' | 'ar') => (key: MessageKey, values?: Record<string, string>) =>
  translate(language, key, values);

describe('recordReported', () => {
  const closed = (kind?: 'update' | 'comment' | 'member') =>
    entry({ action: 'close_report', table: 'reports', details: kind ? { kind } : {} });

  it('says what a closed report was about, in English and Arabic', () => {
    expect(recordReported(closed('update'), say('en'))).toBe('Reported: an update');
    expect(recordReported(closed('comment'), say('en'))).toBe('Reported: a comment');
    expect(recordReported(closed('member'), say('en'))).toBe('Reported: an account');
    expect(recordReported(closed('member'), say('ar'))).toBe('المُبلَّغ عنه: حساب');
  });

  it('has no line for a report with no kind, or for any other entry', () => {
    expect(recordReported(closed(), say('en'))).toBeUndefined();
    expect(recordReported(entry({ details: { kind: 'update' } }), say('en'))).toBeUndefined();
  });
});

describe('recordReview', () => {
  it('says which invites made a review account, in English and Arabic', () => {
    const invite = entry({ details: { role: 'owner', account: 'review' } });
    expect(recordReview(invite, say('en'))).toBe('Review account');
    expect(recordReview(invite, say('ar'))).toBe('حساب مراجعة');
    const again = entry({ details: { role: 'owner', account: 'review', again: true } });
    expect(recordReview(again, say('en'))).toBe('Review account');
    expect(recordReview(entry({ details: { role: 'owner' } }), say('en'))).toBeUndefined();
  });
});
