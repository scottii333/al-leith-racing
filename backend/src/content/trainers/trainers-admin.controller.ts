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
  UseInterceptors,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import type { Member } from '../../auth/member.js';
import { AdminPolicy } from '../../common/admin.policy.js';
import { POSTING_LIMIT, UPLOAD_LINK_LIMIT } from '../../common/rate-limit.js';
import {
  attachPhotoSchema,
  photoUploadSchema,
  type AttachPhoto,
  type PhotoUpload,
} from '../../photos/photos.schemas.js';
import { NoStoreInterceptor } from '../no-store.interceptor.js';
import {
  createTrainerSchema,
  editTrainerSchema,
  orderTrainersSchema,
  trainerHorsesSchema,
  type CreateTrainer,
  type EditTrainer,
  type OrderTrainers,
  type TrainerHorses,
} from './trainers-admin.schemas.js';
import { ContentTrainersService } from './trainers-admin.service.js';

// An id that is not a UUID is read as one nobody has, so it answers 404 like any unknown id (content-api.md, section 1).
const id = z.uuid().catch('00000000-0000-0000-0000-000000000000');

// The public team's trainers, written by the system admin only (content-api.md). Every address answers 401 signed out and 403 to an owner or a trainer.
@Controller('admin/content/trainers')
@UseInterceptors(NoStoreInterceptor)
export class ContentTrainersController {
  constructor(private readonly trainers: ContentTrainersService) {}

  @Get()
  @Can(AdminPolicy, 'manage')
  list() {
    return this.trainers.list();
  }

  @Throttle(POSTING_LIMIT)
  @Post()
  @Can(AdminPolicy, 'manage')
  create(
    @CurrentUser() member: Member,
    @Body({ schema: createTrainerSchema }) body: CreateTrainer,
  ) {
    return this.trainers.create(member, body);
  }

  // Declared before the `:id` addresses so "order" is never read as an id.
  @Throttle(POSTING_LIMIT)
  @Put('order')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  reorder(
    @CurrentUser() member: Member,
    @Body({ schema: orderTrainersSchema }) body: OrderTrainers,
  ) {
    return this.trainers.reorder(member, body);
  }

  @Throttle(POSTING_LIMIT)
  @Patch(':id')
  @Can(AdminPolicy, 'manage')
  edit(
    @CurrentUser() member: Member,
    @Param('id', { schema: id }) trainerId: string,
    @Body({ schema: editTrainerSchema }) body: EditTrainer,
  ) {
    return this.trainers.edit(member, trainerId, body);
  }

  @Throttle(POSTING_LIMIT)
  @Delete(':id')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  hide(
    @CurrentUser() member: Member,
    @Param('id', { schema: id }) trainerId: string,
  ) {
    return this.trainers.hide(member, trainerId);
  }

  @Throttle(POSTING_LIMIT)
  @Post(':id/restore')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  restore(
    @CurrentUser() member: Member,
    @Param('id', { schema: id }) trainerId: string,
  ) {
    return this.trainers.restore(member, trainerId);
  }

  @Throttle(POSTING_LIMIT)
  @Put(':id/horses')
  @Can(AdminPolicy, 'manage')
  setHorses(
    @CurrentUser() member: Member,
    @Param('id', { schema: id }) trainerId: string,
    @Body({ schema: trainerHorsesSchema }) body: TrainerHorses,
  ) {
    return this.trainers.setHorses(member, trainerId, body);
  }

  // The photo: ask for an upload link, send the file straight to storage, then keep it here (decision 0089).
  @Throttle(UPLOAD_LINK_LIMIT)
  @Post(':id/photo/upload')
  @Can(AdminPolicy, 'manage')
  requestPhotoUpload(
    @Param('id', { schema: id }) trainerId: string,
    @Body({ schema: photoUploadSchema }) body: PhotoUpload,
  ) {
    return this.trainers.requestPhotoUpload(trainerId, body);
  }

  @Throttle(POSTING_LIMIT)
  @Put(':id/photo')
  @Can(AdminPolicy, 'manage')
  setPhoto(
    @CurrentUser() member: Member,
    @Param('id', { schema: id }) trainerId: string,
    @Body({ schema: attachPhotoSchema }) body: AttachPhoto,
  ) {
    return this.trainers.setPhoto(member, trainerId, body.key);
  }

  @Throttle(POSTING_LIMIT)
  @Delete(':id/photo')
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  clearPhoto(
    @CurrentUser() member: Member,
    @Param('id', { schema: id }) trainerId: string,
  ) {
    return this.trainers.clearPhoto(member, trainerId);
  }
}
