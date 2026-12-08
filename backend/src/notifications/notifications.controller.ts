import { Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { Member } from '../auth/member.js';
import { pageAfterIdSchema, type PageAfterId } from '../common/paging.js';
import { NotificationsService } from './notifications.service.js';

// Every member reads and marks only their own notifications; the queries are limited to them.
@Controller('notifications')
@Can.Anyone()
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(
    @CurrentUser() member: Member,
    @Query({ schema: pageAfterIdSchema }) page: PageAfterId,
  ) {
    return this.notifications.list(member, page);
  }

  @Get('unread-count')
  unreadCount(@CurrentUser() member: Member) {
    return this.notifications.unreadCount(member);
  }

  @Post('read-all')
  @HttpCode(204)
  markAllRead(@CurrentUser() member: Member) {
    return this.notifications.markAllRead(member);
  }

  @Post(':id/read')
  @HttpCode(204)
  markRead(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
  ) {
    return this.notifications.markRead(member, id);
  }
}
