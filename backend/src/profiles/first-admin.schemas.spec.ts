import { firstAdminSchema } from './first-admin.schemas.js';

const good = {
  email: ' AppDev@Example.com ',
  fullName: '  Maria   Santos ',
  cognitoId: '10BC199C-1071-7077-1503-27A21402BA6E',
};

describe('firstAdminSchema', () => {
  it('tidies the email, name and Cognito id', () => {
    expect(firstAdminSchema.parse(good)).toEqual({
      email: 'appdev@example.com',
      fullName: 'Maria Santos',
      cognitoId: '10bc199c-1071-7077-1503-27a21402ba6e',
    });
  });

  it.each([
    ['an email that is not one', { email: 'appdev' }],
    ['a missing name', { fullName: undefined }],
    ['initials instead of a full name', { fullName: 'M Santos' }],
    ['a Cognito id of the wrong shape', { cognitoId: 'appdev' }],
    ['a missing Cognito id', { cognitoId: undefined }],
  ])('refuses %s', (_, change) => {
    expect(firstAdminSchema.safeParse({ ...good, ...change }).success).toBe(
      false,
    );
  });
});
