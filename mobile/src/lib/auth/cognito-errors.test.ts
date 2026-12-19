// Which message each Cognito error gives the person, and that a fault in the app is never blamed on the network.
import {
  CognitoAuthError,
  InvalidPasswordException,
  SignInRestartRequiredException,
  NotAuthorizedException,
  TooManyRequestsException,
} from 'amazon-cognito-identity-js';

import { newPasswordRefusal, signInRefusal } from './cognito';

// The real module needs the phone; these checks need none of it.
jest.mock('react-native-get-random-values', () => ({}));

describe('signInRefusal', () => {
  it('says to wait when Cognito has locked the account for a while', () => {
    expect(signInRefusal(new NotAuthorizedException('Password attempts exceeded'))).toBe(
      'too-many',
    );
    expect(signInRefusal(new TooManyRequestsException())).toBe('too-many');
  });

  it('says the network is the problem when Cognito cannot be reached', () => {
    expect(signInRefusal(new CognitoAuthError('offline', 'NetworkError'))).toBe('network');
    expect(signInRefusal(new CognitoAuthError('slow', 'RequestTimeoutError'))).toBe('network');
  });

  it('never blames the connection for a fault inside the app (issue #184)', () => {
    // The real case: an app build without the random-numbers module Cognito's maths needs.
    const faults = [
      new Error("'RNGetRandomValues' could not be found"),
      new TypeError(),
      undefined,
    ];
    faults.forEach((fault) => expect(signInRefusal(fault)).toBe('unavailable'));
    expect(newPasswordRefusal(faults[0])).toBe('unavailable');
  });

  it('says sign-in is not available for a setup problem', () => {
    expect(signInRefusal(new CognitoAuthError('no polyfill', 'MissingPolyfill'))).toBe(
      'unavailable',
    );
  });
});

describe('newPasswordRefusal', () => {
  it('says the time ran out when the waiting step is gone or expired', () => {
    expect(newPasswordRefusal(new CognitoAuthError('no sign-in', 'SignInException'))).toBe(
      'time-up',
    );
    expect(newPasswordRefusal(new SignInRestartRequiredException())).toBe('time-up');
    expect(newPasswordRefusal(new NotAuthorizedException('Invalid session for the user'))).toBe(
      'time-up',
    );
  });

  it('does not blame the length when Cognito refuses the text itself', () => {
    expect(newPasswordRefusal(new CognitoAuthError('bad text', 'InvalidParameterException'))).toBe(
      'password-refused',
    );
    expect(newPasswordRefusal(new InvalidPasswordException())).toBe('weak-password');
  });

  it('says the network is the problem when Cognito cannot be reached', () => {
    expect(newPasswordRefusal(new CognitoAuthError('offline', 'NetworkError'))).toBe('network');
  });
});
