import { cognitoErrorName, getAuth, isOffline } from '@/lib/auth/cognito';

/**
 * "Change password" for a member who is signed in (decision 0090): the current password and a new
 * one go to Cognito, which checks the current one. Neither password is ever stored, logged or kept.
 */

/** What happened after the current and the new password were sent. */
export type ChangePasswordAnswer =
  | 'changed'
  | 'wrong-current'
  | 'weak'
  | 'refused'
  | 'too-many'
  | 'network'
  | 'unavailable'
  | 'signed-out';

// Cognito's answers, by error name, that need no look at the message.
const BY_NAME = new Map<string, ChangePasswordAnswer>(
  Object.entries({
    InvalidPasswordException: 'weak',
    // These do not say why, so the answer must not claim the password is too short.
    PasswordHistoryPolicyViolationException: 'refused',
    InvalidParameterException: 'refused',
    LimitExceededException: 'too-many',
    TooManyRequestsException: 'too-many',
    TooManyFailedAttemptsException: 'too-many',
    UserUnAuthenticatedException: 'signed-out',
    UserNotFoundException: 'signed-out',
  } as const),
);

/** What Cognito's refusal of the password change means for the person. */
export function changePasswordRefusal(error: unknown): ChangePasswordAnswer {
  if (isOffline(error)) return 'network';
  const name = cognitoErrorName(error) ?? '';
  const message = error instanceof Error ? error.message : '';
  if (name !== 'NotAuthorizedException') return BY_NAME.get(name) ?? 'unavailable';
  // Cognito locks the account for a while after many wrong passwords; this message is its only sign.
  if (/attempts exceeded/i.test(message)) return 'too-many';
  // A pass that ran out or was cancelled, or an account the admin disabled, gets the same name as a
  // wrong password; only the words differ ("User is disabled.").
  return /access token|disabled|revoked|expired/i.test(message) ? 'signed-out' : 'wrong-current';
}

/**
 * Asked first, so a pass that cannot be renewed is not mistaken for a wrong current password: both
 * come back from Cognito as `NotAuthorizedException`.
 */
async function passStatus(
  cognito: NonNullable<ReturnType<typeof getAuth>>,
): Promise<'good' | Exclude<ChangePasswordAnswer, 'changed'>> {
  try {
    const { tokens } = await cognito.fetchAuthSession();
    return tokens ? 'good' : 'signed-out';
  } catch (error) {
    if (isOffline(error)) return 'network';
    return cognitoErrorName(error) ? 'signed-out' : 'unavailable';
  }
}

/** Changes the signed-in member's password. The pass kept on the phone stays good, so nobody signs in again. */
export async function changePasswordWithCognito(
  currentPassword: string,
  newPassword: string,
): Promise<ChangePasswordAnswer> {
  const cognito = getAuth();
  if (!cognito) return 'unavailable';
  const pass = await passStatus(cognito);
  if (pass !== 'good') return pass;
  try {
    await cognito.updatePassword({ oldPassword: currentPassword, newPassword });
    return 'changed';
  } catch (error) {
    return changePasswordRefusal(error);
  }
}
