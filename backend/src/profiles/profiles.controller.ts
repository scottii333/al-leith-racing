import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import type { Member } from '../auth/member.js';
import { AdminPolicy } from '../common/admin.policy.js';
import { POSTING_LIMIT } from '../common/rate-limit.js';
import {
  changeRoleSchema,
  inviteSchema,
  renameSchema,
  type ChangeRole,
  type Invite,
  type Rename,
} from './profiles.schemas.js';
import { ProfilesService } from './profiles.service.js';

const idParam = { schema: z.uuid() };

// "me" is every member's own account; "members" are the admin's tools (R13, R14, mobile/docs/admin.md).
@Controller()
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @Get('me')
  @Can.Anyone()
  me(@CurrentUser() member: Member) {
    return this.profiles.me(member);
  }

  @Get('members')
  @Can(AdminPolicy, 'manage')
  list() {
    return this.profiles.list();
  }

  // Each invite emails a real person and makes a Cognito account, so it gets the posting limit.
  @Post('members')
  @Can(AdminPolicy, 'manage')
  @Throttle(POSTING_LIMIT)
  invite(
    @CurrentUser() member: Member,
    @Body({ schema: inviteSchema }) body: Invite,
  ) {
    return this.profiles.invite(member, body);
  }

  @Get('members/:id')
  @Can(AdminPolicy, 'manage')
  findOne(@Param('id', idParam) id: string) {
    return this.profiles.findOne(id);
  }

  @Patch('members/:id/name')
  @Can(AdminPolicy, 'manage')
  rename(
    @CurrentUser() member: Member,
    @Param('id', idParam) id: string,
    @Body({ schema: renameSchema }) body: Rename,
  ) {
    return this.profiles.rename(member, id, body.fullName);
  }

  @Patch('members/:id/role')
  @Can(AdminPolicy, 'manage')
  changeRole(
    @CurrentUser() member: Member,
    @Param('id', idParam) id: string,
    @Body({ schema: changeRoleSchema }) body: ChangeRole,
  ) {
    return this.profiles.changeRole(member, id, body);
  }

  @Delete('members/:id')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  remove(@CurrentUser() member: Member, @Param('id', idParam) id: string) {
    return this.profiles.remove(member, id);
  }
}
