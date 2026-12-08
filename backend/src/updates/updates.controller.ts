import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { Member } from '../auth/member.js';
import { AdminPolicy } from '../common/admin.policy.js';
import { pageAfterIdSchema, type PageAfterId } from '../common/paging.js';
import { UpdatesService } from './updates.service.js';

const updateId = { schema: z.uuid() };

// Every member may call these; the service hides other trainers' updates (R3) and checks
// who may remove an update or see its viewers once the update is found.
@Controller('updates')
@Can.Anyone()
export class UpdatesController {
  constructor(private readonly updates: UpdatesService) {}

  @Get()
  feed(
    @CurrentUser() member: Member,
    @Query({ schema: pageAfterIdSchema }) page: PageAfterId,
  ) {
    return this.updates.feed(member, page);
  }

  @Get(':id')
  findOne(@CurrentUser() member: Member, @Param('id', updateId) id: string) {
    return this.updates.findOne(member, id);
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

  @Put(':id/like')
  @HttpCode(204)
  like(@CurrentUser() member: Member, @Param('id', updateId) id: string) {
    return this.updates.like(member, id);
  }

  @Delete(':id/like')
  @HttpCode(204)
  unlike(@CurrentUser() member: Member, @Param('id', updateId) id: string) {
    return this.updates.unlike(member, id);
  }

  @Post(':id/views')
  @HttpCode(204)
  recordView(@CurrentUser() member: Member, @Param('id', updateId) id: string) {
    return this.updates.recordView(member, id);
  }

  @Get(':id/views')
  viewers(@CurrentUser() member: Member, @Param('id', updateId) id: string) {
    return this.updates.viewers(member, id);
  }
}
