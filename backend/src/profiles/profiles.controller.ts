import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import type { Member, SignedInMember } from '../auth/member.js';
import {
  attachPhotoSchema,
  photoUploadSchema,
  type AttachPhoto,
  type PhotoUpload,
} from '../photos/photos.schemas.js';
import { AdminPolicy } from '../common/admin.policy.js';
import { ACCOUNT_DELETE_LIMIT, POSTING_LIMIT } from '../common/rate-limit.js';
import {
  acceptRulesSchema,
  accountsPageSchema,
  inviteSchema,
  renameSchema,
  type AcceptRules,
  type AccountsPage,
  type Invite,
  type Rename,
} from './profiles.schemas.js';
import { AccountDeletion } from './account-deletion.service.js';
import { RulesAgreed } from './rules-agreed.guard.js';
import { ProfilesService } from './profiles.service.js';

const idParam = { schema: z.uuid() };

// "me" is every member's own account; "members" are the admin's tools (R13, R14, mobile/docs/admin.md).
@Controller()
export class ProfilesController {
  constructor(
    private readonly profiles: ProfilesService,
    private readonly deletion: AccountDeletion,
  ) {}

  @Get('me')
  @Can.Anyone()
  me(@CurrentUser() member: Member) {
    return this.profiles.me(member);
  }

  // Every member agrees once, and again when the rules change (decision 0076); 200 with the same answer as GET /me.
  @Post('me/community-rules')
  @Can.Anyone()
  @HttpCode(200)
  @Throttle(POSTING_LIMIT)
  acceptRules(
    @CurrentUser() member: Member,
    @Body({ schema: acceptRulesSchema }) body: AcceptRules,
  ) {
    return this.profiles.acceptRules(member, body.version);
  }

  // The member's own photo (decision 0089): one link, one upload, then keep it; every role, only their own.
  @Post('me/photo/upload')
  @Can.Anyone()
  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  requestPhotoUpload(
    @CurrentUser() member: Member,
    @Body({ schema: photoUploadSchema }) body: PhotoUpload,
  ) {
    return this.profiles.requestPhotoUpload(member, body);
  }

  // 200 with the same answer as GET /me, so the app shows the new photo at once.
  @Put('me/photo')
  @Can.Anyone()
  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  setPhoto(
    @CurrentUser() member: Member,
    @Body({ schema: attachPhotoSchema }) body: AttachPhoto,
  ) {
    return this.profiles.setPhoto(member, body.key);
  }

  @Delete('me/photo')
  @Can.Anyone()
  @Throttle(POSTING_LIMIT)
  @HttpCode(204)
  clearPhoto(@CurrentUser() member: Member) {
    return this.profiles.clearPhoto(member);
  }

  // Only the member's own account, and only right after typing the password again (decision 0097). A second try gets 401, because the account is gone; the app reads that as deleted.
  @Delete('me')
  @Can.Anyone()
  @HttpCode(204)
  @Throttle(ACCOUNT_DELETE_LIMIT)
  deleteOwn(@CurrentUser() member: SignedInMember) {
    return this.deletion.deleteOwn(member);
  }

  @Get('members')
  @Can(AdminPolicy, 'manage')
  list(@Query({ schema: accountsPageSchema }) page: AccountsPage) {
    return this.profiles.list(page);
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

  // Answers nothing back: the new temporary password is only ever in Cognito's email.
  @Post('members/:id/invite')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  @Throttle(POSTING_LIMIT)
  inviteAgain(@CurrentUser() member: Member, @Param('id', idParam) id: string) {
    return this.profiles.inviteAgain(member, id);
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

  @Delete('members/:id')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  remove(@CurrentUser() member: Member, @Param('id', idParam) id: string) {
    return this.profiles.remove(member, id);
  }

  // For good, unlike the address above, which only takes the access away and keeps the data (decision 0117).
  @Delete('members/:id/account')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  @Throttle(ACCOUNT_DELETE_LIMIT)
  deleteMember(
    @CurrentUser() admin: SignedInMember,
    @Param('id', idParam) id: string,
  ) {
    return this.deletion.deleteMember(admin, id);
  }
}
