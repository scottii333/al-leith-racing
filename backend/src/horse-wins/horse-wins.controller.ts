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
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import type { Member } from '../auth/member.js';
import { AdminPolicy } from '../common/admin.policy.js';
import { POSTING_LIMIT } from '../common/rate-limit.js';
import { RulesAgreed } from '../profiles/rules-agreed.guard.js';
import {
  horseWinSchema,
  listHorseWinsSchema,
  type HorseWinInput,
  type ListHorseWins,
} from './horse-wins.schemas.js';
import { HorseWinsService } from './horse-wins.service.js';

const uuid = { schema: z.uuid() };

// A trainer's own record of a horse's wins (decision 0088). It is not the public `/wins`, and never feeds it.
// Who may write which win is checked in the service, once the win is found; everything here is for signed-in members.
@Controller()
@Can.Anyone()
export class HorseWinsController {
  constructor(private readonly wins: HorseWinsService) {}

  @Get('horses/:slug/wins')
  list(
    @CurrentUser() member: Member,
    @Param('slug', {
      schema: z
        .string()
        .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
        .max(60),
    })
    slug: string,
    @Query({ schema: listHorseWinsSchema }) query: ListHorseWins,
  ) {
    return this.wins.list(member, slug, query);
  }

  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Post('horses/:id/wins')
  create(
    @CurrentUser() member: Member,
    @Param('id', uuid) id: string,
    @Body({ schema: horseWinSchema }) body: HorseWinInput,
  ) {
    return this.wins.create(member, id, body);
  }

  // The whole win, checked as on create, so a detail left out is cleared.
  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Patch('horse-wins/:id')
  update(
    @CurrentUser() member: Member,
    @Param('id', uuid) id: string,
    @Body({ schema: horseWinSchema }) body: HorseWinInput,
  ) {
    return this.wins.update(member, id, body);
  }

  @Delete('horse-wins/:id')
  @HttpCode(204)
  remove(@CurrentUser() member: Member, @Param('id', uuid) id: string) {
    return this.wins.remove(member, id);
  }

  // Only the system admin brings back a hidden item, and it goes in the admin record.
  @Post('horse-wins/:id/restore')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  restore(@CurrentUser() member: Member, @Param('id', uuid) id: string) {
    return this.wins.restore(member, id);
  }
}
