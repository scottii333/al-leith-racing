import {
  AdminCreateUserCommand,
  AdminDeleteUserCommand,
  AdminDisableUserCommand,
  AdminUserGlobalSignOutCommand,
  CognitoIdentityProviderClient,
  type AdminCreateUserCommandOutput,
} from '@aws-sdk/client-cognito-identity-provider';
import {
  BadRequestException,
  ConflictException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { cognitoRegion } from '../auth/token-verifier.js';

export const ALREADY_SIGNED_IN = 'This member has already signed in';

// Cognito is behind this door, so tests can swap in their own copy and never reach AWS.
export abstract class MemberAccounts {
  // No email yet: it goes out only once our database has saved the person (decision 0060).
  abstract create(email: string): Promise<string>;
  abstract sendInvite(email: string): Promise<void>;
  // By the Cognito id, so only the account this invite made can be deleted.
  abstract delete(cognitoId: string): Promise<void>;
  abstract disable(cognitoId: string): Promise<void>;
  abstract signOutEverywhere(cognitoId: string): Promise<void>;

  // Runs after our database has saved the removal and never throws: the database check already refuses the person (T-01).
  async endAccess(cognitoId: string): Promise<void> {
    const steps = ['disable', 'sign out'] as const;
    const results = await Promise.allSettled([
      this.disable(cognitoId),
      this.signOutEverywhere(cognitoId),
    ]);
    results.forEach((result, i) => {
      // A searchable line for a log alarm; an admin can repeat the step by hand in Cognito.
      if (result.status === 'rejected')
        new Logger(MemberAccounts.name).error(
          `Cognito did not ${steps[i]} the removed account ${cognitoId}: do it by hand`,
        );
    });
  }
}

type SendOptions = { abortSignal: AbortSignal };

// Tests hand in a stand-in with only send(), so they check the calls without reaching AWS.
export type CognitoClient = {
  send(
    command: AdminCreateUserCommand,
    options: SendOptions,
  ): Promise<AdminCreateUserCommandOutput>;
  send(
    command:
      | AdminDeleteUserCommand
      | AdminDisableUserCommand
      | AdminUserGlobalSignOutCommand,
    options: SendOptions,
  ): Promise<unknown>;
};

// AWS's library waits for ever by default, and the email step runs while a database save is open.
const CALL_LIMIT_MS = 10_000;

// AWS access comes from a role, never a stored key: AWS_PROFILE on the developer computer, the task role on AWS.
export class CognitoMemberAccounts extends MemberAccounts {
  private readonly logger = new Logger(CognitoMemberAccounts.name);
  private readonly client: CognitoClient;

  constructor(
    private readonly userPoolId: string,
    client?: CognitoClient,
    private readonly limitMs = CALL_LIMIT_MS,
  ) {
    super();
    this.client =
      client ??
      new CognitoIdentityProviderClient({ region: cognitoRegion(userPoolId) });
  }

  async create(email: string): Promise<string> {
    const output = await this.call((options) =>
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
        options,
      ),
    );
    const sub = output.User?.Attributes?.find((a) => a.Name === 'sub')?.Value;
    if (!sub) throw this.unavailable('Cognito gave no account id');
    return sub;
  }

  async sendInvite(email: string): Promise<void> {
    await this.call((options) =>
      this.client.send(
        new AdminCreateUserCommand({
          UserPoolId: this.userPoolId,
          Username: email,
          MessageAction: 'RESEND',
          // Without it Cognito would send a text message, and members have no phone number with us.
          DesiredDeliveryMediums: ['EMAIL'],
        }),
        options,
      ),
    );
  }

  // An account that is already gone counts as deleted, so a second try after a lost answer succeeds.
  async delete(cognitoId: string): Promise<void> {
    await this.call(
      (options) =>
        this.client.send(
          new AdminDeleteUserCommand({
            UserPoolId: this.userPoolId,
            Username: cognitoId,
          }),
          options,
        ),
      'UserNotFoundException',
    );
  }

  async disable(cognitoId: string): Promise<void> {
    await this.call((options) =>
      this.client.send(
        new AdminDisableUserCommand({
          UserPoolId: this.userPoolId,
          Username: cognitoId,
        }),
        options,
      ),
    );
  }

  // Ends the refresh token too, so a phone cannot renew its pass after the removal.
  async signOutEverywhere(cognitoId: string): Promise<void> {
    await this.call((options) =>
      this.client.send(
        new AdminUserGlobalSignOutCommand({
          UserPoolId: this.userPoolId,
          Username: cognitoId,
        }),
        options,
      ),
    );
  }

  // The time limit covers the library's own retries too, so a call never holds the save open for long.
  private async call<T>(
    send: (options: SendOptions) => Promise<T>,
    tolerate?: string,
  ) {
    try {
      return await send({ abortSignal: AbortSignal.timeout(this.limitMs) });
    } catch (error) {
      const name = errorName(error);
      if (name !== undefined && name === tolerate) return undefined as T;
      if (name === 'UsernameExistsException')
        throw new ConflictException('This email already has an account');
      // Cognito sends an invite again only while the first password is still waiting to be chosen.
      if (name === 'UnsupportedUserStateException')
        throw new ConflictException(ALREADY_SIGNED_IN);
      if (name === 'InvalidParameterException')
        throw new BadRequestException('Cognito refused this email');
      throw this.unavailable(name ?? 'unknown error');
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
