import {
  AuthenticationError,
  JwksClient,
  JwtError,
  JwtVerifier,
} from '@nestjs/authentication';

// What a good pass says: whose it is, and when the password was last typed (Cognito's auth_time, in seconds).
export type VerifiedPass = { cognitoId: string; authTime: number | undefined };

// Turns a sign-in pass into the Cognito account id it belongs to, or throws.
export abstract class TokenVerifier {
  abstract verify(token: string): Promise<VerifiedPass>;
}

export type CognitoSettings = {
  userPoolId: string;
  clientId: string;
  // Tests hand in their own key list, so no test ever calls AWS.
  keys?: JwksClient;
};

// The pool id starts with its region (eu-north-1_abc), so no separate region setting can disagree with it.
export function cognitoRegion(userPoolId: string): string {
  return userPoolId.slice(0, userPoolId.indexOf('_'));
}

export function cognitoIssuer(userPoolId: string): string {
  return `https://cognito-idp.${cognitoRegion(userPoolId)}.amazonaws.com/${userPoolId}`;
}

// Accepts only an access pass that our Cognito pool signed for our app and that has not run out.
export class CognitoPassCheck extends TokenVerifier {
  private readonly jwt: JwtVerifier;
  private readonly clientId: string;

  constructor(settings: CognitoSettings) {
    super();
    const issuer = cognitoIssuer(settings.userPoolId);
    this.clientId = settings.clientId;
    this.jwt = new JwtVerifier({
      jwks: settings.keys ?? `${issuer}/.well-known/jwks.json`,
      issuer,
      // Cognito access passes carry no audience; client_id names the app instead, checked below.
      audience: false,
      algorithms: ['RS256'],
      clockTolerance: '30s',
      required: ['exp', 'sub', 'token_use', 'client_id'],
    });
  }

  async verify(token: string): Promise<VerifiedPass> {
    const claims = await this.jwt.verify(token).catch((error: unknown) => {
      // One answer for every bad pass; a Cognito outage stays a server error so the app keeps its pass.
      throw error instanceof JwtError ? refused() : error;
    });
    if (claims.token_use !== 'access' || claims.client_id !== this.clientId)
      throw refused();
    if (typeof claims.sub !== 'string' || claims.sub === '') throw refused();
    // Renewing a pass keeps auth_time, so it only moves forward when the password is typed again.
    const authTime =
      typeof claims.auth_time === 'number' ? claims.auth_time : undefined;
    return { cognitoId: claims.sub, authTime };
  }
}

function refused() {
  return new AuthenticationError('Invalid or expired sign-in');
}
