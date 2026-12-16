import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ProfilePolicy } from './profiles.policy.js';
import { ProfilesService } from './profiles.service.js';

// The trainers who sign in, for the members' area; the public Team page stays apart (decision 0063).
@Controller('trainer-accounts')
export class TrainerAccountsController {
  constructor(private readonly profiles: ProfilesService) {}

  @Get()
  @Can(ProfilePolicy, 'listTrainers')
  list() {
    return this.profiles.trainers();
  }
}
