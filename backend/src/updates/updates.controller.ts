import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Body,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { Member } from '../auth/member.js';
import { AdminPolicy } from '../common/admin.policy.js';
import { Throttle } from '@nestjs/throttler';
import {
  LIKE_LIMIT,
  POSTING_LIMIT,
  UPLOAD_LINK_LIMIT,
} from '../common/rate-limit.js';
import { RulesAgreed } from '../profiles/rules-agreed.guard.js';
import { UpdatePolicy } from './updates.policy.js';
import {
  createUpdateSchema,
  editUpdateSchema,
  feedSchema,
  likersPageSchema,
  viewersPageSchema,
  uploadRequestSchema,
  type CreateUpdate,
  type EditUpdate,
  type Feed,
  type LikersPage,
  type ViewersPage,
  type UploadRequest,
} from './updates.schemas.js';
import { UpdateEditsService } from './update-edits.service.js';
import { UpdatesService } from './updates.service.js';

const updateId = { schema: z.uuid() };

// Every member may call these; the service hides other trainers' updates (R3) and checks
// who may remove an update or see its viewers once the update is found.
@Controller('updates')
@Can.Anyone()
export class UpdatesController {
  constructor(
    private readonly updates: UpdatesService,
    private readonly edits: UpdateEditsService,
  ) {}

  @Get()
  feed(
    @CurrentUser() member: Member,
    @Query({ schema: feedSchema }) query: Feed,
  ) {
    return this.updates.feed(member, query);
  }

  // Only trainers post (R4). Declared before ":id" so these fixed addresses are never read as an update id.
  @Throttle(UPLOAD_LINK_LIMIT)
  @RulesAgreed()
  @Can(UpdatePolicy, 'post')
  @Post('uploads')
  requestUpload(
    @CurrentUser() member: Member,
    @Body({ schema: uploadRequestSchema }) body: UploadRequest,
  ) {
    return this.updates.requestUpload(member, body);
  }

  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Can(UpdatePolicy, 'post')
  @Post()
  create(
    @CurrentUser() member: Member,
    @Body({ schema: createUpdateSchema }) body: CreateUpdate,
  ) {
    return this.updates.create(member, body);
  }

  // Declared before ":id" so these fixed addresses are never read as an update id.
  @Get('unseen-count')
  @Can(UpdatePolicy, 'countUnseen')
  unseenCount(@CurrentUser() member: Member) {
    return this.updates.unseenCount(member);
  }

  @Post('seen')
  @Can(UpdatePolicy, 'countUnseen')
  @HttpCode(204)
  markSeen(@CurrentUser() member: Member) {
    return this.updates.markSeen(member);
  }

  @Get(':id')
  findOne(@CurrentUser() member: Member, @Param('id', updateId) id: string) {
    return this.updates.findOne(member, id);
  }

  // Only the trainer who posted it may change it; the service answers 404 to anyone who cannot see it.
  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Patch(':id')
  edit(
    @CurrentUser() member: Member,
    @Param('id', updateId) id: string,
    @Body({ schema: editUpdateSchema }) body: EditUpdate,
  ) {
    return this.edits.edit(member, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() member: Member, @Param('id', updateId) id: string) {
    return this.updates.remove(member, id);
  }

  // Only the system admin brings back a hidden item, and it goes in the admin record.
  @Post(':id/restore')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  restore(@CurrentUser() member: Member, @Param('id', updateId) id: string) {
    return this.updates.restore(member, id);
  }

  @Throttle(LIKE_LIMIT)
  @Put(':id/like')
  @HttpCode(204)
  like(@CurrentUser() member: Member, @Param('id', updateId) id: string) {
    return this.updates.like(member, id);
  }

  @Throttle(LIKE_LIMIT)
  @Delete(':id/like')
  @HttpCode(204)
  unlike(@CurrentUser() member: Member, @Param('id', updateId) id: string) {
    return this.updates.unlike(member, id);
  }

  @Get(':id/likes')
  likers(
    @CurrentUser() member: Member,
    @Param('id', updateId) id: string,
    @Query({ schema: likersPageSchema }) page: LikersPage,
  ) {
    return this.updates.likers(member, id, page);
  }

  @Post(':id/views')
  @HttpCode(204)
  recordView(@CurrentUser() member: Member, @Param('id', updateId) id: string) {
    return this.updates.recordView(member, id);
  }

  @Get(':id/views')
  viewers(
    @CurrentUser() member: Member,
    @Param('id', updateId) id: string,
    @Query({ schema: viewersPageSchema }) page: ViewersPage,
  ) {
    return this.updates.viewers(member, id, page);
  }
}
