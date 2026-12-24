import { changeOutcome } from './change-password-outcome';

describe('changeOutcome', () => {
  it('goes back to Settings when the password was changed', () => {
    expect(changeOutcome('changed')).toEqual({ kind: 'changed' });
  });

  it('says so when other phones may still be signed in, though the password is new', () => {
    expect(changeOutcome('others-stay')).toEqual({
      kind: 'changed',
      note: 'password.othersStay',
    });
  });

  it('asks to sign in again when the password is new but this phone lost its sign-in', () => {
    expect(changeOutcome('sign-in-again')).toEqual({ kind: 'sign-in-again' });
  });

  it('puts a wrong current password under the current box', () => {
    expect(changeOutcome('wrong-current')).toEqual({ kind: 'field', problem: 'wrongCurrent' });
  });

  it('says "too short" only when Cognito found the new password too weak', () => {
    expect(changeOutcome('weak')).toEqual({ kind: 'field', problem: 'tooShort' });
  });

  it('says the password was not accepted, without a reason, when Cognito gave none', () => {
    expect(changeOutcome('refused')).toEqual({ kind: 'field', problem: 'notAccepted' });
  });

  it('says so in an alert when there were too many tries, no connection or no service', () => {
    expect(changeOutcome('too-many')).toEqual({ kind: 'alert', text: 'signIn.errors.tooMany' });
    expect(changeOutcome('network')).toEqual({ kind: 'alert', text: 'loadProblem.note' });
    expect(changeOutcome('unavailable')).toEqual({
      kind: 'alert',
      text: 'saveProblem.unavailable',
    });
  });

  it('signs out when the pass has ended', () => {
    expect(changeOutcome('signed-out')).toEqual({ kind: 'signed-out' });
  });
});
