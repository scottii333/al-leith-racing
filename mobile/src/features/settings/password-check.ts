/** The shortest new password: 8 characters, the minimum in OWASP ASVS and NIST SP 800-63B. */
export const PASSWORD_MIN = 8;

export type PasswordProblem = 'missing' | 'tooShort' | 'mismatch' | 'same';

type PasswordChange = { current: string; next: string; repeat: string };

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
  if (next.length < PASSWORD_MIN) return 'tooShort';
  if (next !== repeat) return 'mismatch';
  if (next === current) return 'same';
  return undefined;
}
