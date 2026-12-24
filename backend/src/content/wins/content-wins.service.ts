import { Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import type { Member } from '../../auth/member.js';
import { PhotoFiles } from '../../photos/photo-files.js';
import { Translator } from '../../translation/translator.js';
import type { PhotoUpload } from '../../photos/photos.schemas.js';
import type { PhotoFolder } from '../../photos/photo-rules.js';
import { winConflict } from './content-win-errors.js';
import {
  ContentWinsRepository,
  type PhotoField,
  type WinRow,
} from './content-wins.repository.js';
import type { CreateWinBody, UpdateWinBody } from './content-wins.schemas.js';
import { translatedWin } from './win-translation.js';

const FOLDER: Record<PhotoField, PhotoFolder> = {
  photo: 'content-wins',
  newsPhoto: 'content-wins-news',
};

const isUuid = (id: string) => z.uuid().safeParse(id).success;

@Injectable()
export class ContentWinsService {
  constructor(
    private readonly wins: ContentWinsRepository,
    private readonly photos: PhotoFiles,
    private readonly translator: Translator,
  ) {}

  async list() {
    const [rows, total] = await Promise.all([
      this.wins.listAll(),
      this.wins.total(),
    ]);
    const trainerIds = await this.wins.trainerIdsOf(rows.map((row) => row.id));
    const items = await Promise.all(
      rows.map((row) => this.item(row, trainerIds.get(row.id) ?? [])),
    );
    return { items, total };
  }

  async create(member: Member, input: CreateWinBody) {
    const words = await translatedWin(this.translator, input);
    return this.show(await this.wins.create(member, words));
  }

  async update(member: Member, id: string, input: UpdateWinBody) {
    // Translation waits for the network, so it runs before the save and its lock, and only for the boxes that changed.
    const { expectedVersion, ...english } = input;
    const current = await this.existing(id);
    if (current.version !== expectedVersion)
      throw winConflict('version_conflict');
    const words = await translatedWin(this.translator, english, current);
    const saved = await this.wins.update(member, current.id, {
      ...words,
      expectedVersion,
    });
    if (!saved) throw this.notFound();
    return this.show(saved.id);
  }

  async hide(member: Member, id: string) {
    if (!(await this.wins.hide(member, this.known(id)))) throw this.notFound();
  }

  async restore(member: Member, id: string) {
    if (!(await this.wins.restore(member, this.known(id))))
      throw this.notFound();
  }

  // The photo's name is made here, in this win's own folder, so the app never chooses where a file goes.
  async requestPhotoUpload(
    member: Member,
    id: string,
    field: PhotoField,
    input: PhotoUpload,
  ) {
    await this.existing(id);
    return this.photos.uploadLink(member, FOLDER[field], id, input);
  }

  // The photo is kept only when it really is in storage, in this win's folder, with its type and size (decision 0089).
  async setPhoto(member: Member, id: string, field: PhotoField, key: string) {
    const win = await this.existing(id);
    const alt = field === 'photo' ? win.photoAltEn : win.newsPhotoAltEn;
    if (alt === null) throw winConflict('alt_required');
    await this.photos.check(FOLDER[field], id, key);
    return this.saved(await this.wins.setPhoto(member, id, field, key));
  }

  async clearPhoto(member: Member, id: string, field: PhotoField) {
    await this.existing(id);
    await this.wins.setPhoto(member, id, field, null);
  }

  private async show(id: string) {
    const row = await this.existing(id);
    const trainerIds = await this.wins.trainerIdsOf([id]);
    return this.item(row, trainerIds.get(id) ?? []);
  }

  private async saved(row: WinRow | undefined) {
    if (!row) throw this.notFound();
    return this.show(row.id);
  }

  private async existing(id: string): Promise<WinRow> {
    const row = await this.wins.find(this.known(id));
    if (!row) throw this.notFound();
    return row;
  }

  // An id that is not even a UUID is simply not a win (contract, section 1).
  private known(id: string): string {
    if (!isUuid(id)) throw this.notFound();
    return id;
  }

  private notFound() {
    return new NotFoundException('Win not found');
  }

  // The public item plus what only the admin sees; every key is always there, empty is null (contract, sections 2 and 4).
  private async item(row: WinRow, trainerIds: string[]) {
    return {
      id: row.id,
      slug: row.slug,
      hidden: row.deletedAt !== null,
      version: row.version,
      updatedAt: row.updatedAt.toISOString(),
      raceDate: row.raceDate,
      country: row.country,
      grade: row.grade,
      surface: row.surface,
      goingEn: row.goingEn,
      goingAr: row.goingAr,
      winningTime: row.winningTime,
      odds: row.odds,
      horseId: row.horseId,
      trainerIds,
      otherTrainerEn: row.otherTrainerEn,
      otherTrainerAr: row.otherTrainerAr,
      raceNameEn: row.raceNameEn,
      raceNameAr: row.raceNameAr,
      racecourseEn: row.racecourseEn,
      racecourseAr: row.racecourseAr,
      categoryEn: row.categoryEn,
      categoryAr: row.categoryAr,
      distanceEn: row.distanceEn,
      distanceAr: row.distanceAr,
      jockeyEn: row.jockeyEn,
      jockeyAr: row.jockeyAr,
      marginEn: row.marginEn,
      marginAr: row.marginAr,
      fieldSize: row.fieldSize,
      prizeAed: row.prizeAed,
      reportEn: row.reportEn,
      reportAr: row.reportAr,
      photoUrl: await this.photos.url(row.photoKey),
      photoAltEn: row.photoAltEn,
      photoAltAr: row.photoAltAr,
      photoFocusX: row.photoFocusX,
      newsPhotoUrl: await this.photos.url(row.newsPhotoKey),
      newsPhotoAltEn: row.newsPhotoAltEn,
      newsPhotoAltAr: row.newsPhotoAltAr,
    };
  }
}
