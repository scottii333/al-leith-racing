import { deleteOutcome } from './delete-account-outcome';

describe('deleteOutcome', () => {
  it('leaves for the public Home when the account is deleted', () => {
    expect(deleteOutcome('deleted')).toEqual({ kind: 'deleted' });
  });

  it('puts a wrong password under the password box', () => {
    expect(deleteOutcome('wrong-password')).toEqual({ kind: 'field', problem: 'wrongPassword' });
  });

  it('tells the only system admin to hand over first, in an alert', () => {
    expect(deleteOutcome('last-admin')).toEqual({
      kind: 'alert',
      text: 'deleteAccount.lastAdmin',
    });
  });

  it('says so in an alert when there were too many tries, no connection or no service', () => {
    expect(deleteOutcome('too-many')).toEqual({ kind: 'alert', text: 'signIn.errors.tooMany' });
    expect(deleteOutcome('network')).toEqual({ kind: 'alert', text: 'loadProblem.note' });
    expect(deleteOutcome('unavailable')).toEqual({
      kind: 'alert',
      text: 'saveProblem.unavailable',
    });
  });

  it('signs out when the sign-in has ended', () => {
    expect(deleteOutcome('signed-out')).toEqual({ kind: 'signed-out' });
  });
});
