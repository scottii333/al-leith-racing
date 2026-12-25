// The pass of a test person is their Cognito account id. Apart from test-app.ts, so using it does not load the server.
export const as = (cognitoId: string) => ({
  Authorization: `Bearer ${cognitoId}`,
});
