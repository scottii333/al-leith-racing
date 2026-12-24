import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { ProfilePolicy } from './profiles.policy.js';
import { accountsPageSchema, type AccountsPage } from './profiles.schemas.js';
import { ProfilesService } from './profiles.service.js';

// The trainers who sign in, for the members' area; the public Team page stays apart (decision 0063).
@Controller('trainer-accounts')
export class TrainerAccountsController {
  constructor(private readonly profiles: ProfilesService) {}

  @Get()
  @Can(ProfilePolicy, 'listTrainers')
  list(
    @CurrentUser() member: Member,
    @Query({ schema: accountsPageSchema }) page: AccountsPage,
  ) {
    return this.profiles.trainers(member, page);
  }
}
