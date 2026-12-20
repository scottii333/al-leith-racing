import { generateKeyPairSync, sign, type KeyObject } from 'node:crypto';
import { AuthenticationError, JwksClient } from '@nestjs/authentication';
import { CognitoPassCheck, cognitoIssuer } from './token-verifier.js';

const POOL = 'eu-north-1_testPool1';
const CLIENT = 'ourapp123';
const ISSUER = `https://cognito-idp.eu-north-1.amazonaws.com/${POOL}`;
const ourKey = generateKeyPairSync('rsa', { modulusLength: 2048 });
const otherKey = generateKeyPairSync('rsa', { modulusLength: 2048 });

const base64url = (value: object | Buffer) =>
  (Buffer.isBuffer(value)
    ? value
    : Buffer.from(JSON.stringify(value))
  ).toString('base64url');

// Builds a pass the way Cognito does: RS256, signed with the key named in the header.
function pass(
  claims: Record<string, unknown> = {},
  {
    key = ourKey.privateKey,
    alg = 'RS256',
  }: { key?: KeyObject; alg?: string } = {},
) {
  const now = Math.floor(Date.now() / 1000);
  const body = {
    iss: ISSUER,
    sub: 'cognito-user-1',
    client_id: CLIENT,
    token_use: 'access',
    iat: now,
    exp: now + 3600,
    ...claims,
  };
  const signed = `${base64url({ alg, kid: 'key-1', typ: 'JWT' })}.${base64url(body)}`;
  return `${signed}.${base64url(sign('sha256', Buffer.from(signed), key))}`;
}

function check(fetch: typeof globalThis.fetch = publishedKeys) {
  return new CognitoPassCheck({
    userPoolId: POOL,
    clientId: CLIENT,
    keys: new JwksClient(`${ISSUER}/.well-known/jwks.json`, { fetch }),
  });
}

function publishedKeys() {
  const jwk = ourKey.publicKey.export({ format: 'jwk' });
  const keys = [{ ...jwk, kid: 'key-1', alg: 'RS256', use: 'sig' }];
  return Promise.resolve(Response.json({ keys }));
}

const refused = {
  name: AuthenticationError.name,
  message: 'Invalid or expired sign-in',
};

describe('CognitoPassCheck', () => {
  it('builds the Cognito address from the pool id', () => {
    expect(cognitoIssuer(POOL)).toBe(ISSUER);
  });

  it('accepts an access pass from our pool for our app, and gives its account id', async () => {
    await expect(check().verify(pass())).resolves.toMatchObject({
      cognitoId: 'cognito-user-1',
    });
  });

  it.each([
    ['from another Cognito pool', { iss: `${ISSUER}x` }],
    ['for another app', { client_id: 'someoneelse' }],
    ['that is an ID pass, not an access pass', { token_use: 'id' }],
    ['that has run out', { exp: Math.floor(Date.now() / 1000) - 120 }],
    ['without an account id', { sub: undefined }],
  ])('refuses a pass %s', async (_, claims) => {
    await expect(check().verify(pass(claims))).rejects.toMatchObject(refused);
  });

  it('refuses a pass signed with another key', async () => {
    const forged = pass({}, { key: otherKey.privateKey });
    await expect(check().verify(forged)).rejects.toMatchObject(refused);
  });

  it('refuses a pass whose words were changed after signing', async () => {
    const [head, , signature] = pass().split('.');
    const changed = `${head}.${base64url({ iss: ISSUER, sub: 'admin', client_id: CLIENT, token_use: 'access', exp: 9e9 })}.${signature}`;
    await expect(check().verify(changed)).rejects.toMatchObject(refused);
  });

  it('refuses a pass with no signature or another kind of signature', async () => {
    const [head, body] = pass().split('.');
    const none = `${base64url({ alg: 'none', kid: 'key-1' })}.${body}.`;
    await expect(check().verify(none)).rejects.toMatchObject(refused);
    await expect(check().verify(`${head}.${body}.`)).rejects.toMatchObject(
      refused,
    );
    await expect(check().verify('not-a-pass')).rejects.toMatchObject(refused);
  });

  it('answers a Cognito outage as a server error, so the app keeps its pass', async () => {
    const down = () => Promise.resolve(new Response('down', { status: 503 }));
    const error: unknown = await check(down)
      .verify(pass())
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(AuthenticationError);
  });
});
