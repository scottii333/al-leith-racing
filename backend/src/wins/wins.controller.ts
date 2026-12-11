import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { Member } from '../auth/member.js';
import { AdminPolicy } from '../common/admin.policy.js';
import {
  createWinSchema,
  listWinsSchema,
  winSlugSchema,
  type CreateWin,
  type ListWins,
} from './wins.schemas.js';
import { WinsService } from './wins.service.js';

@Controller('wins')
export class WinsController {
  constructor(private readonly wins: WinsService) {}

  // Wins are public facts (database.md, section 4): visitors read them without signing in.
  @Get()
  @Public()
  list(@Query({ schema: listWinsSchema }) query: ListWins) {
    return this.wins.list(query);
  }

  @Get(':slug')
  @Public()
  findOne(@Param('slug', { schema: winSlugSchema }) slug: string) {
    return this.wins.findBySlug(slug);
  }

  @Post()
  @Can(AdminPolicy, 'manage')
  create(
    @CurrentUser() member: Member,
    @Body({ schema: createWinSchema }) body: CreateWin,
  ) {
    return this.wins.create(member, body);
  }

  @Delete(':id')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  remove(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
  ) {
    return this.wins.remove(member, id);
  }

  // Only the system admin brings back a hidden item, and it goes in the admin record.
  @Post(':id/restore')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  restore(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
  ) {
    return this.wins.restore(member, id);
  }
}
