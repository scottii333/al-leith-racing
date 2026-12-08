import { Injectable } from '@nestjs/common';
import { AuthenticationError } from '@nestjs/authentication';

// Turns a sign-in pass into the Cognito account id it belongs to, or throws.
export abstract class TokenVerifier {
  abstract verify(token: string): Promise<string>;
}

// Until Cognito exists every pass is refused, so no address is ever open by mistake.
@Injectable()
export class SignInNotSetUp extends TokenVerifier {
  verify(): Promise<string> {
    return Promise.reject(
      new AuthenticationError('Sign-in is not set up on this server yet'),
    );
  }
}
