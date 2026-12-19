import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import type { Member } from '../../auth/member.js';
import { AdminPolicy } from '../../common/admin.policy.js';
import { POSTING_LIMIT, UPLOAD_LINK_LIMIT } from '../../common/rate-limit.js';
import {
  attachPhotoSchema,
  photoUploadSchema,
  type AttachPhoto,
  type PhotoUpload,
} from '../../photos/photos.schemas.js';
import {
  createWinSchema,
  updateWinSchema,
  winIdSchema,
  type CreateWinBody,
  type UpdateWinBody,
} from './content-wins.schemas.js';
import { ContentWinsService } from './content-wins.service.js';

// Admin answers are never kept by a cache (contract, section 1).
const NoStore = () => Header('Cache-Control', 'no-store');
const WinId = () => Param('id', { schema: winIdSchema });

// The public wins, edited by the system admin only (decision 0092). Reading them in public is GET /content.
@Controller('admin/content/wins')
export class ContentWinsController {
  constructor(private readonly wins: ContentWinsService) {}

  @Get()
  @Can(AdminPolicy, 'manage')
  @NoStore()
  list() {
    return this.wins.list();
  }

  // A new win is told to every member, as the old address did (R10).
  @Post()
  @Throttle(POSTING_LIMIT)
  @Can(AdminPolicy, 'manage')
  @NoStore()
  create(
    @CurrentUser() member: Member,
    @Body({ schema: createWinSchema }) body: CreateWinBody,
  ) {
    return this.wins.create(member, body);
  }

  @Patch(':id')
  @Throttle(POSTING_LIMIT)
  @Can(AdminPolicy, 'manage')
  @NoStore()
  update(
    @CurrentUser() member: Member,
    @WinId() id: string,
    @Body({ schema: updateWinSchema }) body: UpdateWinBody,
  ) {
    return this.wins.update(member, id, body);
  }

  @Delete(':id')
  @Throttle(POSTING_LIMIT)
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  hide(@CurrentUser() member: Member, @WinId() id: string) {
    return this.wins.hide(member, id);
  }

  @Post(':id/restore')
  @Throttle(POSTING_LIMIT)
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  restore(@CurrentUser() member: Member, @WinId() id: string) {
    return this.wins.restore(member, id);
  }

  // The win's photo and the second photo of its race report: ask for a link, send the file to storage, then keep it here.
  @Post(':id/photo/upload')
  @Throttle(UPLOAD_LINK_LIMIT)
  @Can(AdminPolicy, 'manage')
  @NoStore()
  requestPhotoUpload(
    @WinId() id: string,
    @Body({ schema: photoUploadSchema }) body: PhotoUpload,
  ) {
    return this.wins.requestPhotoUpload(id, 'photo', body);
  }

  @Put(':id/photo')
  @Throttle(POSTING_LIMIT)
  @Can(AdminPolicy, 'manage')
  @NoStore()
  setPhoto(
    @CurrentUser() member: Member,
    @WinId() id: string,
    @Body({ schema: attachPhotoSchema }) body: AttachPhoto,
  ) {
    return this.wins.setPhoto(member, id, 'photo', body.key);
  }

  @Delete(':id/photo')
  @Throttle(POSTING_LIMIT)
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  clearPhoto(@CurrentUser() member: Member, @WinId() id: string) {
    return this.wins.clearPhoto(member, id, 'photo');
  }

  @Post(':id/news-photo/upload')
  @Throttle(UPLOAD_LINK_LIMIT)
  @Can(AdminPolicy, 'manage')
  @NoStore()
  requestNewsPhotoUpload(
    @WinId() id: string,
    @Body({ schema: photoUploadSchema }) body: PhotoUpload,
  ) {
    return this.wins.requestPhotoUpload(id, 'newsPhoto', body);
  }

  @Put(':id/news-photo')
  @Throttle(POSTING_LIMIT)
  @Can(AdminPolicy, 'manage')
  @NoStore()
  setNewsPhoto(
    @CurrentUser() member: Member,
    @WinId() id: string,
    @Body({ schema: attachPhotoSchema }) body: AttachPhoto,
  ) {
    return this.wins.setPhoto(member, id, 'newsPhoto', body.key);
  }

  @Delete(':id/news-photo')
  @Throttle(POSTING_LIMIT)
  @Can(AdminPolicy, 'manage')
  @HttpCode(204)
  clearNewsPhoto(@CurrentUser() member: Member, @WinId() id: string) {
    return this.wins.clearPhoto(member, id, 'newsPhoto');
  }
}
