import { cognitoErrorName, getAuth, isOffline, signInWithCognito } from '@/lib/auth/cognito';
import { signInOnlyHere } from '@/lib/auth/only-this-phone';

/**
 * "Forgot password" with Cognito (decision 0057): a code goes to the person's email, then the code
 * and a new password set it, and the person is signed in with it.
 */

/** What happened after asking for a code. */
export type ResetCodeAnswer = 'sent' | 'too-many' | 'network' | 'unavailable';

/**
 * What happened after sending the code and the new password. `others-stay`: signed in here, but
 * other phones may still be signed in too; `changed`: the person must still sign in.
 */
export type ResetAnswer =
  | 'signed-in'
  | 'others-stay'
  | 'changed'
  | 'wrong-code'
  | 'expired-code'
  | 'weak-password'
  | 'password-refused'
  | 'too-many'
  | 'network'
  | 'unavailable';

const TOO_MANY = [
  'LimitExceededException',
  'TooManyRequestsException',
  'TooManyFailedAttemptsException',
];

// Cognito's answers for an unknown email, an invite not yet accepted, or an email not confirmed.
const HIDES_ACCOUNT = [
  'UserNotFoundException',
  'NotAuthorizedException',
  'InvalidParameterException',
];

/** What Cognito's refusal to send a code means for the person. */
export function resetCodeRefusal(error: unknown): ResetCodeAnswer {
  if (isOffline(error)) return 'network';
  const name = cognitoErrorName(error) ?? '';
  if (TOO_MANY.includes(name)) return 'too-many';
  // "Sent" for an unknown or not yet active account too, so nobody can test which emails are members.
  if (HIDES_ACCOUNT.includes(name)) return 'sent';
  return 'unavailable';
}

/** What Cognito's refusal of the code and new password means for the person. */
export function resetRefusal(error: unknown): ResetAnswer {
  if (isOffline(error)) return 'network';
  const name = cognitoErrorName(error) ?? '';
  if (name === 'CodeMismatchException') return 'wrong-code';
  if (name === 'ExpiredCodeException') return 'expired-code';
  if (name === 'InvalidPasswordException') return 'weak-password';
  // A space at the start or end, or a very long text: retrying never works, and length is not the cause.
  if (name === 'InvalidParameterException' || name === 'PasswordHistoryPolicyViolationException')
    return 'password-refused';
  if (TOO_MANY.includes(name)) return 'too-many';
  return 'unavailable';
}

/** Asks Cognito to email a 6-digit code. Asking again sends a new code. */
export async function sendResetCode(email: string): Promise<ResetCodeAnswer> {
  const cognito = getAuth();
  if (!cognito) return 'unavailable';
  try {
    await cognito.resetPassword({ username: email });
    return 'sent';
  } catch (error) {
    return resetCodeRefusal(error);
  }
}

/** Sets the new password with the emailed code, then signs in with it on this phone only. */
export async function resetPasswordAndSignIn(
  email: string,
  code: string,
  newPassword: string,
): Promise<ResetAnswer> {
  const cognito = getAuth();
  if (!cognito) return 'unavailable';
  try {
    await cognito.confirmResetPassword({ username: email, confirmationCode: code, newPassword });
  } catch (error) {
    return resetRefusal(error);
  }
  // The password is already changed here, so a failed sign-in only sends the person to Sign in.
  if ((await signInWithCognito(email, newPassword)) !== 'signed-in') return 'changed';
  const here = await signInOnlyHere(email, newPassword);
  return here === 'signed-out' ? 'changed' : here;
}
