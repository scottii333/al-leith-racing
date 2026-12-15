import {
  AdminCreateUserCommand,
  AdminDeleteUserCommand,
  CognitoIdentityProviderClient,
  type AdminCreateUserCommandOutput,
} from '@aws-sdk/client-cognito-identity-provider';
import {
  ConflictException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { cognitoRegion } from '../auth/token-verifier.js';

// The members' sign-in accounts in Cognito. Tests use their own copy, so no test ever calls AWS.
export abstract class MemberAccounts {
  // Makes the account without emailing anyone yet, and gives back its Cognito id ("sub").
  abstract create(email: string): Promise<string>;
  // Emails the invite with a new temporary password.
  abstract sendInvite(email: string): Promise<void>;
  // By the Cognito id, so only the account this invite made can be deleted.
  abstract delete(cognitoId: string): Promise<void>;
}

// Tests hand in a stand-in with only send(), so they check the calls without reaching AWS.
export type CognitoClient = {
  send(command: AdminCreateUserCommand): Promise<AdminCreateUserCommandOutput>;
  send(command: AdminDeleteUserCommand): Promise<unknown>;
};

// AWS access comes from a role, never a stored key: AWS_PROFILE on the developer computer, the task role on AWS.
export class CognitoMemberAccounts extends MemberAccounts {
  private readonly logger = new Logger(CognitoMemberAccounts.name);
  private readonly client: CognitoClient;

  constructor(
    private readonly userPoolId: string,
    client?: CognitoClient,
  ) {
    super();
    this.client =
      client ??
      new CognitoIdentityProviderClient({ region: cognitoRegion(userPoolId) });
  }

  async create(email: string): Promise<string> {
    const output = await this.call(() =>
      this.client.send(
        new AdminCreateUserCommand({
          UserPoolId: this.userPoolId,
          Username: email,
          UserAttributes: [
            { Name: 'email', Value: email },
            // The admin types the address, and the invite only works if it arrives there.
            { Name: 'email_verified', Value: 'true' },
          ],
          MessageAction: 'SUPPRESS',
        }),
      ),
    );
    const sub = output.User?.Attributes?.find((a) => a.Name === 'sub')?.Value;
    if (!sub) throw this.unavailable('Cognito gave no account id');
    return sub;
  }

  async sendInvite(email: string): Promise<void> {
    await this.call(() =>
      this.client.send(
        new AdminCreateUserCommand({
          UserPoolId: this.userPoolId,
          Username: email,
          MessageAction: 'RESEND',
          DesiredDeliveryMediums: ['EMAIL'],
        }),
      ),
    );
  }

  async delete(cognitoId: string): Promise<void> {
    await this.call(() =>
      this.client.send(
        new AdminDeleteUserCommand({
          UserPoolId: this.userPoolId,
          Username: cognitoId,
        }),
      ),
    );
  }

  private async call<T>(send: () => Promise<T>): Promise<T> {
    try {
      return await send();
    } catch (error) {
      if (errorName(error) === 'UsernameExistsException')
        throw new ConflictException('This email already has an account');
      throw this.unavailable(errorName(error) ?? 'unknown error');
    }
  }

  // Only the error's name is logged, never the email, so the log holds no personal data.
  private unavailable(reason: string) {
    this.logger.error(`Cognito refused a member account change: ${reason}`);
    return new ServiceUnavailableException(
      'Inviting is not available right now',
    );
  }
}

function errorName(error: unknown): string | undefined {
  return error instanceof Error ? error.name : undefined;
}
