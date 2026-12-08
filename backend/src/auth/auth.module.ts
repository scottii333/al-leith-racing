import { Module } from '@nestjs/common';
import { AuthRepository } from './auth.repository.js';
import { BearerTokenProvider } from './bearer-token.provider.js';
import { SignInNotSetUp, TokenVerifier } from './token-verifier.js';

// Cognito's pass check replaces SignInNotSetUp when infra/ is built; nothing else here changes.
@Module({
  providers: [
    AuthRepository,
    BearerTokenProvider,
    { provide: TokenVerifier, useClass: SignInNotSetUp },
  ],
})
export class AuthModule {}
