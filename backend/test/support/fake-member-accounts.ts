import { randomUUID } from 'node:crypto';
import { ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { MemberAccounts } from '../../src/profiles/member-accounts.js';

// Stands in for Cognito's account list, so the tests never reach AWS and can make it fail on purpose.
export class FakeMemberAccounts extends MemberAccounts {
  readonly accounts = new Map<string, string>();
  readonly invited: string[] = [];
  failSending = false;
  failDeleting = false;
  failEnding = false;
  readonly deleted: string[] = [];
  readonly disabled: string[] = [];
  readonly signedOut: string[] = [];

  create(email: string): Promise<string> {
    if ([...this.accounts.values()].includes(email))
      return Promise.reject(
        new ConflictException('This email already has an account'),
      );
    const sub = randomUUID();
    this.accounts.set(sub, email);
    return Promise.resolve(sub);
  }

  sendInvite(email: string): Promise<void> {
    if (this.failSending)
      return Promise.reject(
        new ServiceUnavailableException('Inviting is not available right now'),
      );
    this.invited.push(email);
    return Promise.resolve();
  }

  delete(cognitoId: string): Promise<void> {
    if (this.failDeleting)
      return Promise.reject(
        new ServiceUnavailableException('Inviting is not available right now'),
      );
    this.accounts.delete(cognitoId);
    this.deleted.push(cognitoId);
    return Promise.resolve();
  }

  disable(cognitoId: string): Promise<void> {
    if (this.failEnding)
      return Promise.reject(new ServiceUnavailableException('Not available'));
    this.disabled.push(cognitoId);
    return Promise.resolve();
  }

  signOutEverywhere(cognitoId: string): Promise<void> {
    if (this.failEnding)
      return Promise.reject(new ServiceUnavailableException('Not available'));
    this.signedOut.push(cognitoId);
    return Promise.resolve();
  }

  has(email: string) {
    return [...this.accounts.values()].includes(email);
  }
}
