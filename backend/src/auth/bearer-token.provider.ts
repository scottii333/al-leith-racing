import { Injectable, type ExecutionContext } from '@nestjs/common';
import {
  AuthenticationError,
  AuthenticationProvider,
  AuthenticationRegistry,
} from '@nestjs/authentication';
import { AuthRepository } from './auth.repository.js';
import type { SignedInMember } from './member.js';
import { TokenVerifier } from './token-verifier.js';

@Injectable()
export class BearerTokenProvider extends AuthenticationProvider<SignedInMember> {
  constructor(
    private readonly verifier: TokenVerifier,
    private readonly members: AuthRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  async authenticate(context: ExecutionContext) {
    const header = this.header(context, 'authorization');
    if (!header?.startsWith('Bearer ')) return null;
    const { cognitoId, authTime } = await this.verifier.verify(
      header.slice('Bearer '.length),
    );
    const member = await this.members.findMember(cognitoId);
    if (!member) throw new AuthenticationError('Invalid or expired sign-in');
    return { user: { ...member, authTime } };
  }

  challenge() {
    return 'Bearer';
  }
}
