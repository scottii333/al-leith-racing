import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import type { Member } from '../../auth/member.js';
import { AdminPolicy } from '../../common/admin.policy.js';
import { POSTING_LIMIT } from '../../common/rate-limit.js';
import {
  createContentHorseSchema,
  updateContentHorseSchema,
  type CreateContentHorse,
  type UpdateContentHorse,
} from './content-horses.schemas.js';
import { ContentHorsesService } from './content-horses.service.js';

// Only the system admin manages the public horses (content-api.md).
@Controller('admin/content/horses')
export class ContentHorsesController {
  constructor(private readonly horses: ContentHorsesService) {}

  @Get()
  @Can(AdminPolicy, 'manage')
  list() {
    return this.horses.list();
  }

  @Throttle(POSTING_LIMIT)
  @Post()
  @Can(AdminPolicy, 'manage')
  create(
    @CurrentUser() member: Member,
    @Body({ schema: createContentHorseSchema }) body: CreateContentHorse,
  ) {
    return this.horses.create(member, body);
  }

  @Throttle(POSTING_LIMIT)
  @Patch(':id')
  @Can(AdminPolicy, 'manage')
  update(
    @CurrentUser() member: Member,
    @Param('id') id: string,
    @Body({ schema: updateContentHorseSchema }) body: UpdateContentHorse,
  ) {
    return this.horses.update(member, id, body);
  }

  @Throttle(POSTING_LIMIT)
  @Delete(':id')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  hide(@CurrentUser() member: Member, @Param('id') id: string) {
    return this.horses.hide(member, id);
  }

  @Throttle(POSTING_LIMIT)
  @Post(':id/restore')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  restore(@CurrentUser() member: Member, @Param('id') id: string) {
    return this.horses.restore(member, id);
  }
}
