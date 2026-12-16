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
import { RaceEntryPolicy } from './race-entries.policy.js';
import {
  createRaceEntrySchema,
  listRaceEntriesSchema,
  type CreateRaceEntry,
  type ListRaceEntries,
} from './race-entries.schemas.js';
import { RaceEntriesService } from './race-entries.service.js';
import { Throttle } from '@nestjs/throttler';
import { POSTING_LIMIT } from '../common/rate-limit.js';
import { RulesAgreed } from '../profiles/rules-agreed.guard.js';

@Controller('race-entries')
export class RaceEntriesController {
  constructor(private readonly entries: RaceEntriesService) {}

  // Every member may ask; the service shows a trainer only their own races (R3).
  @Get()
  @Can.Anyone()
  list(
    @CurrentUser() member: Member,
    @Query({ schema: listRaceEntriesSchema }) query: ListRaceEntries,
  ) {
    return this.entries.listUpcoming(member, query);
  }

  // One race, for its own page; a race the member may not see answers "not found" like a missing one (R3).
  @Get(':id')
  @Can.Anyone()
  findOne(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
  ) {
    return this.entries.findOne(member, id);
  }

  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Post()
  @Can(RaceEntryPolicy, 'create')
  create(
    @CurrentUser() member: Member,
    @Body({ schema: createRaceEntrySchema }) body: CreateRaceEntry,
  ) {
    return this.entries.create(member, body);
  }

  // The whole race, checked as on create; who may edit which race is checked in the service, once the race is found.
  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Patch(':id')
  @Can.Anyone()
  update(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: createRaceEntrySchema }) body: CreateRaceEntry,
  ) {
    return this.entries.update(member, id, body);
  }

  // Who may remove which race is checked in the service, once the race is found.
  @Delete(':id')
  @Can.Anyone()
  @HttpCode(204)
  remove(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
  ) {
    return this.entries.remove(member, id);
  }

  // Only the system admin brings back a hidden item, and it goes in the admin record.
  @Post(':id/restore')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  restore(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
  ) {
    return this.entries.restore(member, id);
  }
}
