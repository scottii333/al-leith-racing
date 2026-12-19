import type { Session } from '@/lib/session';

import { unlockName } from './unlock-name';

const owner: Session = { role: 'owner', userId: 'u1', fullName: 'Khadija' };

describe('unlockName', () => {
  it('gives the name kept in the session', () => {
    expect(unlockName(owner)).toBe('Khadija');
  });

  it('drops spaces around the name', () => {
    expect(unlockName({ ...owner, fullName: '  Khadija ' })).toBe('Khadija');
  });

  it('gives nothing when there is no name or no session', () => {
    expect(unlockName({ ...owner, fullName: undefined })).toBeUndefined();
    expect(unlockName({ ...owner, fullName: '   ' })).toBeUndefined();
    expect(unlockName(undefined)).toBeUndefined();
  });
});
