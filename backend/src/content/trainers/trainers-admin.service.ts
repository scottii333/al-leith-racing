import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Member } from '../../auth/member.js';
import {
  pgConstraint,
  pgErrorCode,
  UNIQUE_VIOLATION,
} from '../../database/errors.js';
import { PhotoFiles } from '../../photos/photo-files.js';
import { Translator } from '../../translation/translator.js';
import type { PhotoUpload } from '../../photos/photos.schemas.js';
import { contentConflict, referenceNotFound } from '../content-errors.js';
import { changedFields, editableValues, trainerItem } from './trainer-item.js';
import { translatedTrainer } from './trainer-translation.js';
import {
  ContentTrainersRepository,
  type TrainerRow,
} from './trainers-admin.repository.js';
import {
  MAX_TRAINERS,
  type CreateTrainer,
  type EditTrainer,
  type OrderTrainers,
  type TrainerHorses,
} from './trainers-admin.schemas.js';

const NAME_INDEX = 'trainers_full_name_lower_key';

const versionConflict = () =>
  contentConflict('version_conflict', 'Someone changed this');
const nameTaken = () =>
  contentConflict('name_taken', 'A trainer with this name is already shown');
const missing = () => new NotFoundException('Trainer not found');

@Injectable()
export class ContentTrainersService {
  constructor(
    private readonly trainers: ContentTrainersRepository,
    private readonly photos: PhotoFiles,
    private readonly translator: Translator,
  ) {}

  async list() {
    const rows = await this.trainers.list();
    const horses = await this.trainers.horseIdsOf(rows.map((row) => row.id));
    const items = await Promise.all(
      rows.map(async (row) =>
        trainerItem(
          row,
          horses.get(row.id) ?? [],
          await this.photos.url(row.photoKey),
        ),
      ),
    );
    return { items, total: items.length };
  }

  async create(member: Member, input: CreateTrainer) {
    const words = await translatedTrainer(this.translator, input);
    const id = await this.write(() =>
      this.trainers.inLock(async (tx) => {
        if ((await this.trainers.totalTrainers(tx)) >= MAX_TRAINERS)
          throw contentConflict('limit_reached', 'There are too many trainers');
        return this.trainers.create(tx, member, words);
      }),
    );
    return this.get(id);
  }

  async edit(member: Member, id: string, input: EditTrainer) {
    const { expectedVersion, ...english } = input;
    const current = await this.trainers.findById(id);
    if (!current) throw missing();
    if (current.version !== expectedVersion) throw versionConflict();
    const words = await translatedTrainer(this.translator, english, current);
    await this.write(() =>
      this.trainers.inLock(async (tx) => {
        const row = await this.trainers.find(tx, id);
        if (!row) throw missing();
        if (row.version !== expectedVersion) throw versionConflict();
        if (row.photoKey && words.photoAltEn === undefined)
          throw new BadRequestException('A photo needs its description');
        const fields = changedFields(row, words);
        if (fields.length === 0) return;
        // A trainer who moves country goes last there, and the country left closes up.
        const moves = row.country !== words.country && row.deletedAt === null;
        const values = {
          ...editableValues(words),
          ...(moves && {
            position: (await this.trainers.lastPlace(tx, words.country)) + 1,
          }),
        };
        if (
          !(await this.trainers.update(
            tx,
            member,
            id,
            row.version,
            values,
            fields,
          ))
        )
          throw versionConflict();
        if (moves) await this.trainers.closeGaps(tx, row.country);
      }),
    );
    return this.get(id);
  }

  // Hiding twice is fine: the second changes nothing and writes nothing.
  async hide(member: Member, id: string) {
    await this.trainers.inLock(async (tx) => {
      const row = await this.trainers.find(tx, id);
      if (!row) throw missing();
      if (row.deletedAt === null) await this.trainers.hide(tx, member, row);
    });
  }

  async restore(member: Member, id: string) {
    await this.write(() =>
      this.trainers.inLock(async (tx) => {
        const row = await this.trainers.find(tx, id);
        if (!row) throw missing();
        if (row.deletedAt !== null)
          await this.trainers.restore(tx, member, row);
      }),
    );
  }

  async reorder(member: Member, { country, ids }: OrderTrainers) {
    const result = await this.trainers.inLock((tx) =>
      this.trainers.reorder(tx, member, country, ids),
    );
    if (result === 'mismatch')
      throw contentConflict(
        'order_mismatch',
        'The team changed. Reload the list.',
      );
  }

  async setHorses(
    member: Member,
    id: string,
    { horseIds, expectedVersion }: TrainerHorses,
  ) {
    await this.trainers.inLock(async (tx) => {
      const row = await this.trainers.find(tx, id);
      if (!row) throw missing();
      if (row.version !== expectedVersion) throw versionConflict();
      if (
        (await this.trainers.shownHorseCount(tx, horseIds)) !== horseIds.length
      )
        throw referenceNotFound('A horse is not in the list of horses');
      const now = await this.trainers.horseIdsInTx(tx, id);
      if (
        now.length === horseIds.length &&
        now.every((h, i) => h === horseIds[i])
      )
        return;
      if (
        !(await this.trainers.setHorses(tx, member, id, row.version, horseIds))
      )
        throw versionConflict();
    });
    return this.get(id);
  }

  async requestPhotoUpload(member: Member, id: string, input: PhotoUpload) {
    if (!(await this.trainers.findById(id))) throw missing();
    return this.photos.uploadLink(member, 'content-trainers', id, input);
  }

  // The photo is kept only when it is in storage, in this trainer's folder, and the description exists in both languages first.
  async setPhoto(member: Member, id: string, key: string) {
    const first = await this.trainers.findById(id);
    if (!first) throw missing();
    if (first.photoAltEn === null) throw this.altRequired();
    await this.photos.check('content-trainers', id, key);
    await this.trainers.inLock(async (tx) => {
      const row = await this.trainers.find(tx, id);
      if (!row) throw missing();
      if (row.photoAltEn === null) throw this.altRequired();
      await this.trainers.update(
        tx,
        member,
        id,
        row.version,
        { photoKey: key },
        ['photo'],
      );
    });
    return this.get(id);
  }

  async clearPhoto(member: Member, id: string) {
    await this.trainers.inLock(async (tx) => {
      const row = await this.trainers.find(tx, id);
      if (!row) throw missing();
      if (row.photoKey === null) return;
      await this.trainers.update(
        tx,
        member,
        id,
        row.version,
        { photoKey: null },
        ['photo'],
      );
    });
  }

  private altRequired() {
    return contentConflict(
      'alt_required',
      'Describe the photo first, in both languages',
    );
  }

  private async get(id: string) {
    const row = await this.trainers.findById(id);
    if (!row) throw missing();
    return this.item(row);
  }

  private async item(row: TrainerRow) {
    const horses = await this.trainers.horseIdsOf([row.id]);
    return trainerItem(
      row,
      horses.get(row.id) ?? [],
      await this.photos.url(row.photoKey),
    );
  }

  // Two trainers cannot share a name while both are shown; the database says so, and the answer says why.
  private async write<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (
        pgErrorCode(error) === UNIQUE_VIOLATION &&
        pgConstraint(error) === NAME_INDEX
      )
        throw nameTaken();
      throw error;
    }
  }
}
