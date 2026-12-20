import { ForbiddenException } from '@nestjs/common';
import {
  deletedCognitoId,
  deletedEmail,
  FRESH_SIGN_IN_SECONDS,
  RECENT_SIGN_IN_REQUIRED,
  requireFreshSignIn,
} from './account-deletion.rules.js';

const NOW = 1_800_000_000;

describe('requireFreshSignIn', () => {
  it.each([
    ['just now', NOW],
    ['at the edge of the limit', NOW - FRESH_SIGN_IN_SECONDS],
    ['a few seconds ahead of our clock', NOW + 10],
  ])('lets a password typed %s through', (_, authTime) => {
    expect(() => requireFreshSignIn(authTime, NOW)).not.toThrow();
  });

  it.each([
    ['a second past the limit', NOW - FRESH_SIGN_IN_SECONDS - 1],
    ['an hour ago', NOW - 3600],
    ['far ahead of our clock', NOW + 3600],
    ['never dated', undefined],
  ])('asks for the password again when it was typed %s', (_, authTime) => {
    expect(() => requireFreshSignIn(authTime, NOW)).toThrow(ForbiddenException);
    try {
      requireFreshSignIn(authTime, NOW);
    } catch (error) {
      expect(
        (error as ForbiddenException).getResponse() as Record<string, unknown>,
      ).toMatchObject({ errorCode: RECENT_SIGN_IN_REQUIRED });
    }
  });
});

describe('what a deleted account keeps', () => {
  it('gives each account its own email and sign-in id, so the unique columns never clash', () => {
    expect(deletedEmail('a')).not.toBe(deletedEmail('b'));
    expect(deletedCognitoId('a')).not.toBe(deletedCognitoId('b'));
  });

  it('writes an email the database accepts', () => {
    const email = deletedEmail('0199c5a2-8d3e-7a11-b2c4-0123456789ab');
    expect(email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
    expect(email).toBe(email.toLowerCase());
  });
});
