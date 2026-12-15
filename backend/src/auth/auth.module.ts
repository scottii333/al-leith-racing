import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { AuthRepository } from './auth.repository.js';
import { BearerTokenProvider } from './bearer-token.provider.js';
import { CognitoPassCheck, TokenVerifier } from './token-verifier.js';

@Module({
  providers: [
    AuthRepository,
    BearerTokenProvider,
    {
      provide: TokenVerifier,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new CognitoPassCheck({
          userPoolId: config.get('COGNITO_USER_POOL_ID', { infer: true }),
          clientId: config.get('COGNITO_CLIENT_ID', { infer: true }),
        }),
    },
  ],
})
export class AuthModule {}
