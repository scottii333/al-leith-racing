import { Module } from '@nestjs/common';
import { AdminPolicy } from '../common/admin.policy.js';
import { ProfilePolicy } from './profiles.policy.js';
import { ProfilesController } from './profiles.controller.js';
import { ProfilesRepository } from './profiles.repository.js';
import { ProfilesService } from './profiles.service.js';

@Module({
  controllers: [ProfilesController],
  providers: [ProfilesService, ProfilesRepository, ProfilePolicy, AdminPolicy],
})
export class ProfilesModule {}
