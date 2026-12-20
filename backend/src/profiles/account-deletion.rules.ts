import { ForbiddenException } from '@nestjs/common';

// A fixed code the app can recognise, to ask for the password again (decision 0095).
export const RECENT_SIGN_IN_REQUIRED = 'recent_sign_in_required';
// Refused when the member is the only system admin left, so the stable is never locked out (decision 0066).
export const LAST_SYSTEM_ADMIN = 'last_system_admin';

// The password must have been typed within this long before the request, so a stolen phone's old pass cannot delete the account.
export const FRESH_SIGN_IN_SECONDS = 5 * 60;

// What a deleted account's row shows instead of a person; the unique columns get the account's own number.
export const DELETED_NAME = 'Deleted account';
export const deletedEmail = (id: string) => `deleted-${id}@deleted.invalid`;
export const deletedCognitoId = (id: string) => `deleted-${id}`;

// The pass says when the password was last typed; a pass without it counts as old.
export function requireFreshSignIn(
  authTime: number | undefined,
  nowSeconds: number,
): void {
  const fresh =
    authTime !== undefined &&
    nowSeconds - authTime <= FRESH_SIGN_IN_SECONDS &&
    // A clock far ahead of ours is not a fresh sign-in either.
    authTime - nowSeconds <= 30;
  if (!fresh)
    throw new ForbiddenException('Sign in again to delete your account', {
      errorCode: RECENT_SIGN_IN_REQUIRED,
    });
}
