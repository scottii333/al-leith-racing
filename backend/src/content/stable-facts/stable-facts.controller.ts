import { Body, Controller, Get, Put, UseInterceptors } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import type { Member } from '../../auth/member.js';
import { AdminPolicy } from '../../common/admin.policy.js';
import { NoStoreInterceptor } from '../no-store.interceptor.js';
import { POSTING_LIMIT } from '../../common/rate-limit.js';
import {
  stableFactsSchema,
  type StableFactsInput,
} from './stable-facts.schemas.js';
import { StableFactsService } from './stable-facts.service.js';

// The stable numbers are the owner's own figures; only the system admin changes them (decision 0092).
@Controller('admin/content/stable-facts')
@UseInterceptors(NoStoreInterceptor)
export class StableFactsController {
  constructor(private readonly facts: StableFactsService) {}

  @Get()
  @Can(AdminPolicy, 'manage')
  read() {
    return this.facts.read();
  }

  // No @RulesAgreed(): this is a figure sheet, not words one member writes for others.
  @Throttle(POSTING_LIMIT)
  @Put()
  @Can(AdminPolicy, 'manage')
  save(
    @CurrentUser() member: Member,
    @Body({ schema: stableFactsSchema }) body: StableFactsInput,
  ) {
    return this.facts.save(member, body);
  }
}
