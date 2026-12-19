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
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import type { Member } from '../auth/member.js';
import { AdminPolicy } from '../common/admin.policy.js';
import { POSTING_LIMIT } from '../common/rate-limit.js';
import {
  createRaceDaySchema,
  listRaceDaysSchema,
  type CreateRaceDay,
  type ListRaceDays,
} from './race-days.schemas.js';
import { RaceDaysService } from './race-days.service.js';

@Controller('race-days')
export class RaceDaysController {
  constructor(private readonly days: RaceDaysService) {}

  // The UAE racing calendar is for members (database.md, section 4), every trainer's alike.
  @Get()
  @Can.Anyone()
  list(@Query({ schema: listRaceDaysSchema }) query: ListRaceDays) {
    return this.days.listUpcoming(query);
  }

  @Post()
  @Throttle(POSTING_LIMIT)
  @Can(AdminPolicy, 'manage')
  create(
    @CurrentUser() member: Member,
    @Body({ schema: createRaceDaySchema }) body: CreateRaceDay,
  ) {
    return this.days.create(member, body);
  }

  @Delete(':id')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  remove(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
  ) {
    return this.days.remove(member, id);
  }
}
