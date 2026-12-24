import type { DeleteAccountAnswer } from '@/lib/auth';

import { afterDelete } from './after-delete';

function stepsAfter(answer: DeleteAccountAnswer): string[] {
  const steps: string[] = [];
  afterDelete(answer, { leave: () => steps.push('leave'), reload: () => steps.push('reload') });
  return steps;
}

describe('after the system admin deletes a member', () => {
  it('leaves with "Account deleted", then loads everything again', () => {
    expect(stepsAfter('deleted')).toEqual(['leave', 'reload']);
  });

  it('stays, and loads again, when the answer was lost', () => {
    expect(stepsAfter('network')).toEqual(['reload']);
  });

  it.each<DeleteAccountAnswer>([
    'wrong-password',
    'too-many',
    'last-admin',
    'signed-out',
    'unavailable',
  ])('stays and does nothing after %s', (answer) => {
    expect(stepsAfter(answer)).toEqual([]);
  });
});
