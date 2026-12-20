import { type MessageKey, translate } from '@/i18n';
import type { RecordEntry } from '@/lib/api/admin-record-read';

import { plainSentence, recordEmail, recordIcon, recordSentence } from './record-list';

// What our server writes when a member deletes their own account: the actor is the emptied record.
const deleted: RecordEntry = {
  id: 7,
  action: 'delete_account',
  table: 'profiles',
  createdAt: '2026-12-20T10:42:00.000Z',
  actor: { id: '01900000-0000-7000-8000-0000000000b3', fullName: 'Deleted account' },
  details: {},
};

const say = (language: 'en' | 'ar') => (key: MessageKey, values?: Record<string, string>) =>
  translate(language, key, values);

describe('an account deleted by its owner in the admin record', () => {
  it('says so in both languages, with no name and no email', () => {
    expect(plainSentence(recordSentence(deleted, say('en')))).toBe('An account was deleted');
    expect(plainSentence(recordSentence(deleted, say('ar')))).toBe('تم حذف حساب');
    expect(recordEmail(deleted)).toBeUndefined();
  });

  it('has its own picture', () => {
    expect(recordIcon(deleted)).toBe('user-minus');
  });
});
