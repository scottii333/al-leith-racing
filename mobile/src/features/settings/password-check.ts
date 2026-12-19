/**
 * The shortest new password: 12 characters, the rule of our Cognito account list (aws-setup.md).
 * Length, not forced symbols, makes a password hard to guess (NIST SP 800-63B).
 */
export const PASSWORD_MIN = 12;

/** The longest password Cognito accepts. */
export const PASSWORD_MAX = 256;

export type NewPasswordProblem = 'tooShort' | 'mismatch';
export type PasswordProblem = NewPasswordProblem | 'missing' | 'same';

type PasswordChange = { current: string; next: string; repeat: string };

/** Whole characters, as Cognito counts them: an emoji is one, not two. */
function characterCount(text: string): number {
  return [...text].length;
}

/** The first problem with a new password typed twice, or nothing when it may be sent. */
export function checkNewPassword(next: string, repeat: string): NewPasswordProblem | undefined {
  if (characterCount(next) < PASSWORD_MIN) return 'tooShort';
  if (next !== repeat) return 'mismatch';
  return undefined;
}

/**
 * The first problem with a password change, or nothing when it may be sent. The server checks
 * again (and checks the current password); this only tells the member straight away.
 */
export function checkPasswordChange({
  current,
  next,
  repeat,
}: PasswordChange): PasswordProblem | undefined {
  if (!current) return 'missing';
  const problem = checkNewPassword(next, repeat);
  if (problem) return problem;
  if (next === current) return 'same';
  return undefined;
}
