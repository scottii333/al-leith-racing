import { restoreSignIn } from '@/lib/auth';
import { takeLanguageReload } from '@/lib/language-choice';

import { getSignedInLanding, signedInLanding, startUp, withTimeLimit } from './start-up';

jest.mock('@/lib/auth', () => ({ restoreSignIn: jest.fn() }));
jest.mock('@/lib/language-choice', () => ({ takeLanguageReload: jest.fn() }));

const restore = jest.mocked(restoreSignIn);
const tookReload = jest.mocked(takeLanguageReload);

describe('signedInLanding', () => {
  it('opens the members home on a normal start', () => {
    expect(signedInLanding(false)).toBe('/members/home');
  });

  it('comes back to Language, in the Account tab, after a language reload', () => {
    expect(signedInLanding(true)).toBe('/members/(account)/language');
  });
});

describe('withTimeLimit', () => {
  it('finishes when the work finishes', async () => {
    await expect(withTimeLimit(Promise.resolve(), 1000)).resolves.toBeUndefined();
  });

  it('stops waiting at the limit when the work hangs', async () => {
    await expect(withTimeLimit(new Promise<void>(() => undefined), 10)).resolves.toBeUndefined();
  });
});

describe('startUp', () => {
  it('restores sign-in and remembers to land on Language after a language reload', async () => {
    tookReload.mockReturnValue(true);
    restore.mockResolvedValue(undefined);
    await startUp();
    expect(restore).toHaveBeenCalledTimes(1);
    expect(getSignedInLanding()).toBe('/members/(account)/language');
  });

  it('lands on the members home on a normal start', async () => {
    tookReload.mockReturnValue(false);
    restore.mockResolvedValue(undefined);
    await startUp();
    expect(getSignedInLanding()).toBe('/members/home');
  });
});
