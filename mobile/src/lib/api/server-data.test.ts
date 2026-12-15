import { ApiFailure } from '@/lib/api/client';
import { serverData, shouldRetry } from '@/lib/api/server-data';
import { endSession, startSession } from '@/lib/session';

afterEach(() => {
  serverData.clear();
  endSession();
});

describe('shouldRetry', () => {
  it.each(['network', 'unavailable'] as const)('tries again after %s, at most twice', (problem) => {
    const failure = new ApiFailure(problem);
    expect(shouldRetry(0, failure)).toBe(true);
    expect(shouldRetry(1, failure)).toBe(true);
    expect(shouldRetry(2, failure)).toBe(false);
  });

  it.each(['signed-out', 'no-pass', 'refused', 'not-found', 'conflict'] as const)(
    'never tries again after %s',
    (problem) => {
      expect(shouldRetry(0, new ApiFailure(problem))).toBe(false);
    },
  );

  it('never tries again after a mistake in our own code', () => {
    expect(shouldRetry(0, new TypeError('broken'))).toBe(false);
  });
});

describe('saved lists', () => {
  const owner = { role: 'owner', userId: 'owner-1' } as const;

  it('are wiped at sign-out, so the next person never sees them', () => {
    startSession(owner);
    serverData.setQueryData(['races'], ['a race']);
    endSession();
    expect(serverData.getQueryData(['races'])).toBeUndefined();
  });

  it('are wiped when another account signs in without signing out first', () => {
    startSession(owner);
    serverData.setQueryData(['races'], ['a race']);
    startSession({ role: 'owner', userId: 'owner-2' });
    expect(serverData.getQueryData(['races'])).toBeUndefined();
  });

  it('stay when the same person keeps their session', () => {
    startSession(owner);
    serverData.setQueryData(['races'], ['a race']);
    startSession(owner);
    expect(serverData.getQueryData(['races'])).toEqual(['a race']);
  });
});
