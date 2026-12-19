import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { Member } from '../auth/member.js';
import { AdminPolicy } from '../common/admin.policy.js';
import { pageAfterIdSchema, type PageAfterId } from '../common/paging.js';
import {
  createCommentSchema,
  editCommentSchema,
  type CreateComment,
  type EditComment,
} from './updates.schemas.js';
import { UpdateCommentsService } from './update-comments.service.js';
import { Throttle } from '@nestjs/throttler';
import { POSTING_LIMIT } from '../common/rate-limit.js';
import { RulesAgreed } from '../profiles/rules-agreed.guard.js';

const uuid = { schema: z.uuid() };

// Every member may comment on an update they can see (R6); editing and removing are checked in the service.
@Controller('updates/:updateId/comments')
@Can.Anyone()
export class UpdateCommentsController {
  constructor(private readonly comments: UpdateCommentsService) {}

  @Get()
  list(
    @CurrentUser() member: Member,
    @Param('updateId', uuid) updateId: string,
    @Query({ schema: pageAfterIdSchema }) page: PageAfterId,
  ) {
    return this.comments.list(member, updateId, page);
  }

  @Get(':id/replies')
  listReplies(
    @CurrentUser() member: Member,
    @Param('updateId', uuid) updateId: string,
    @Param('id', uuid) id: string,
    @Query({ schema: pageAfterIdSchema }) page: PageAfterId,
  ) {
    return this.comments.listReplies(member, updateId, id, page);
  }

  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Post()
  create(
    @CurrentUser() member: Member,
    @Param('updateId', uuid) updateId: string,
    @Body({ schema: createCommentSchema }) body: CreateComment,
  ) {
    return this.comments.create(
      member,
      updateId,
      body.body,
      body.parentId,
      body.clientId,
    );
  }

  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Patch(':id')
  edit(
    @CurrentUser() member: Member,
    @Param('updateId', uuid) updateId: string,
    @Param('id', uuid) id: string,
    @Body({ schema: editCommentSchema }) body: EditComment,
  ) {
    return this.comments.edit(member, updateId, id, body.body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() member: Member,
    @Param('updateId', uuid) updateId: string,
    @Param('id', uuid) id: string,
  ) {
    return this.comments.remove(member, updateId, id);
  }

  // Only the system admin brings back a hidden item, and it goes in the admin record.
  @Post(':id/restore')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  restore(
    @CurrentUser() member: Member,
    @Param('updateId', uuid) updateId: string,
    @Param('id', uuid) id: string,
  ) {
    return this.comments.restore(member, updateId, id);
  }
}
