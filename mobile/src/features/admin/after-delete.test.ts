import type { DeleteAccountAnswer } from '@/lib/auth';

import { afterDelete } from './after-delete';

function stepsAfter(answer: DeleteAccountAnswer): string[] {
  const steps: string[] = [];
  afterDelete(answer, {
    leave: () => steps.push('leave'),
    forget: () => steps.push('forget'),
    reload: () => steps.push('reload'),
  });
  return steps;
}

describe('after the system admin deletes a member', () => {
  it('leaves with "Account deleted", takes the person out of the lists, then loads again', () => {
    expect(stepsAfter('deleted')).toEqual(['leave', 'forget', 'reload']);
  });

  it.each<DeleteAccountAnswer>(['network', 'unavailable'])(
    'stays, forgets nobody and loads again after %s, as the account may be gone',
    (answer) => {
      expect(stepsAfter(answer)).toEqual(['reload']);
    },
  );

  it.each<DeleteAccountAnswer>(['wrong-password', 'too-many', 'last-admin', 'signed-out'])(
    'stays and does nothing after %s',
    (answer) => {
      expect(stepsAfter(answer)).toEqual([]);
    },
  );
});
