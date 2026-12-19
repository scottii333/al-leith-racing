import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { Member } from '../auth/member.js';
import { AdminPolicy } from '../common/admin.policy.js';
import {
  attachPhotoSchema,
  photoUploadSchema,
  type AttachPhoto,
  type PhotoUpload,
} from '../photos/photos.schemas.js';
import { HorsePolicy } from './horses.policy.js';
import {
  createHorseSchema,
  horseSlugSchema,
  type CreateHorse,
} from './horses.schemas.js';
import { HorsesService } from './horses.service.js';
import { Throttle } from '@nestjs/throttler';
import { POSTING_LIMIT } from '../common/rate-limit.js';
import { RulesAgreed } from '../profiles/rules-agreed.guard.js';

@Controller('horses')
export class HorsesController {
  constructor(private readonly horses: HorsesService) {}

  // Every member may ask; the service shows a trainer only their own horses (R3).
  @Get()
  @Can.Anyone()
  list(@CurrentUser() member: Member) {
    return this.horses.list(member);
  }

  @Get(':slug')
  @Can.Anyone()
  findOne(
    @CurrentUser() member: Member,
    @Param('slug', { schema: horseSlugSchema }) slug: string,
  ) {
    return this.horses.findBySlug(member, slug);
  }

  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Post()
  @Can(HorsePolicy, 'create')
  create(
    @CurrentUser() member: Member,
    @Body({ schema: createHorseSchema }) body: CreateHorse,
  ) {
    return this.horses.create(member, body);
  }

  // The whole horse, checked as on create; who may edit which horse is checked in the service, once the horse is found.
  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Patch(':id')
  @Can.Anyone()
  update(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: createHorseSchema }) body: CreateHorse,
  ) {
    return this.horses.update(member, id, body);
  }

  // The horse's one photo (decision 0089): ask for an upload link, send the file straight to storage, then keep it here.
  // Who may do this to which horse is checked in the service, once the horse is found.
  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Post(':id/photo/upload')
  @Can.Anyone()
  requestPhotoUpload(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: photoUploadSchema }) body: PhotoUpload,
  ) {
    return this.horses.requestPhotoUpload(member, id, body);
  }

  @Throttle(POSTING_LIMIT)
  @RulesAgreed()
  @Put(':id/photo')
  @Can.Anyone()
  setPhoto(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: attachPhotoSchema }) body: AttachPhoto,
  ) {
    return this.horses.setPhoto(member, id, body.key);
  }

  @Throttle(POSTING_LIMIT)
  @Delete(':id/photo')
  @Can.Anyone()
  @HttpCode(204)
  clearPhoto(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
  ) {
    return this.horses.clearPhoto(member, id);
  }

  // Who may remove which horse is checked in the service, once the horse is found.
  @Delete(':id')
  @Can.Anyone()
  @HttpCode(204)
  remove(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
  ) {
    return this.horses.remove(member, id);
  }

  // Only the system admin brings back a hidden horse, and it goes in the admin record.
  @Post(':id/restore')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  restore(
    @CurrentUser() member: Member,
    @Param('id', { schema: z.uuid() }) id: string,
  ) {
    return this.horses.restore(member, id);
  }
}
