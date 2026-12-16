import { Alert, type AlertButton } from 'react-native';

import type { Account } from '@/lib/api/members';
import type { RenameResult } from '@/lib/api/rename-member';

import { renameFailureKey, saveName } from './save-name';

jest.mock('@/lib/api/rename-member', () => ({ renameMember: jest.fn() }));

const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
// Words come back as their keys, so a test can find each button by name.
const t = ((key: string) => key) as unknown as Parameters<typeof saveName>[0];
const karl: Account = {
  id: '0f8c2b1e-3a4d-4e5f-8a6b-7c8d9e0f1a2b',
  fullName: 'Karl Burke',
  email: 'appdev+trainer@example.com',
  role: 'trainer',
  status: 'active',
};
const answering = (result: RenameResult) => jest.fn(() => Promise.resolve(result));

/** Taps OK on the only alert shown. */
function tapOk() {
  const buttons = (alert.mock.calls[0]?.[2] ?? []) as AlertButton[];
  buttons.find((item) => item.text === 'admin.ok')?.onPress?.();
}

beforeEach(() => alert.mockClear());

describe('saveName', () => {
  it('sends the tidy name to that account and closes the sheet once saved', async () => {
    const rename = answering('saved');
    const done = jest.fn();
    await saveName(t, { member: karl, name: '  Karl   Burke Smith ' }, done, rename);
    expect(rename).toHaveBeenCalledWith(karl.id, 'Karl Burke Smith');
    expect(done).toHaveBeenCalledTimes(1);
    expect(alert).not.toHaveBeenCalled();
  });

  it('sends nothing when the name did not change', async () => {
    const rename = answering('saved');
    const done = jest.fn();
    await saveName(t, { member: karl, name: ' Karl  Burke ' }, done, rename);
    expect(rename).not.toHaveBeenCalled();
    expect(done).toHaveBeenCalledTimes(1);
  });

  it.each(['refused', 'signed-out', 'network', 'unavailable'] as const)(
    'says why after %s and keeps the sheet open to try again',
    async (result) => {
      const done = jest.fn();
      await saveName(t, { member: karl, name: 'Karl Burke Smith' }, done, answering(result));
      expect(alert.mock.calls[0]?.[0]).toBe(renameFailureKey(result));
      tapOk();
      expect(done).not.toHaveBeenCalled();
    },
  );

  it('closes the sheet after OK when the account is gone', async () => {
    const done = jest.fn();
    await saveName(t, { member: karl, name: 'Karl Burke Smith' }, done, answering('not-found'));
    expect(alert.mock.calls[0]?.[0]).toBe('admin.notFound');
    expect(done).not.toHaveBeenCalled();
    tapOk();
    expect(done).toHaveBeenCalledTimes(1);
  });
});
