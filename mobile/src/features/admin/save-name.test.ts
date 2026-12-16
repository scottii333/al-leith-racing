import type { Account } from '@/lib/api/members';
import type { RenameResult } from '@/lib/api/rename-member';

import { saveName } from './save-name';

jest.mock('@/lib/api/rename-member', () => ({ renameMember: jest.fn() }));

const karl: Account = {
  id: '0f8c2b1e-3a4d-4e5f-8a6b-7c8d9e0f1a2b',
  fullName: 'Karl Burke',
  email: 'appdev+trainer@example.com',
  role: 'trainer',
  status: 'active',
};
const answering = (result: RenameResult) => jest.fn(() => Promise.resolve(result));

describe('saveName', () => {
  it('sends the tidy name to that account', async () => {
    const rename = answering('saved');
    await expect(saveName({ member: karl, name: '  Karl   Burke Smith ' }, rename)).resolves.toBe(
      'saved',
    );
    expect(rename).toHaveBeenCalledWith(karl.id, 'Karl Burke Smith');
  });

  it('sends nothing when the name did not change, so no "Name saved" shows', async () => {
    const rename = answering('saved');
    await expect(saveName({ member: karl, name: ' Karl  Burke ' }, rename)).resolves.toBe(
      'unchanged',
    );
    expect(rename).not.toHaveBeenCalled();
  });

  it.each(['not-found', 'refused', 'signed-out', 'network', 'unavailable'] as const)(
    'gives back %s, so the sheet can say why',
    async (result) => {
      await expect(
        saveName({ member: karl, name: 'Karl Burke Smith' }, answering(result)),
      ).resolves.toBe(result);
    },
  );
});
