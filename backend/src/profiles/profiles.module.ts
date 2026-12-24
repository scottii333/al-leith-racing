import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AdminPolicy } from '../common/admin.policy.js';
import { PhotosModule } from '../photos/photos.module.js';
import { PushSenderModule } from '../push-sender/push-sender.module.js';
import type { Env } from '../config/env.js';
import { AccountDeletion } from './account-deletion.service.js';
import { AccountDeletionRepository } from './account-deletion.repository.js';
import { CognitoMemberAccounts, MemberAccounts } from './member-accounts.js';
import { ProfilePolicy } from './profiles.policy.js';
import { ProfilesController } from './profiles.controller.js';
import { ProfilesRepository } from './profiles.repository.js';
import { ProfilesService } from './profiles.service.js';
import { TrainerAccountsController } from './trainer-accounts.controller.js';

@Module({
  imports: [PhotosModule, PushSenderModule],
  controllers: [ProfilesController, TrainerAccountsController],
  providers: [
    ProfilesService,
    ProfilesRepository,
    AccountDeletion,
    AccountDeletionRepository,
    ProfilePolicy,
    AdminPolicy,
    {
      provide: MemberAccounts,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new CognitoMemberAccounts(
          config.get('COGNITO_USER_POOL_ID', { infer: true }),
        ),
    },
  ],
  exports: [MemberAccounts],
})
export class ProfilesModule {}
