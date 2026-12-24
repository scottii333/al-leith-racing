import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { requireAllowedWords } from '../common/words-allowed.js';
import { PhotoFiles } from '../photos/photo-files.js';
import type { PhotoUpload } from '../photos/photos.schemas.js';
import { HorsePolicy } from './horses.policy.js';
import type { CreateHorse } from './horses.schemas.js';
import { HorsesRepository, type HorseRow } from './horses.repository.js';
import { HorseRemovalRepository } from './horse-removal.repository.js';

@Injectable()
export class HorsesService {
  constructor(
    private readonly horses: HorsesRepository,
    private readonly removal: HorseRemovalRepository,
    private readonly authorization: AuthorizationService,
    private readonly photos: PhotoFiles,
  ) {}

  async list(member: Member) {
    return { items: await this.withTrainers(await this.horses.list(member)) };
  }

  async findBySlug(member: Member, slug: string) {
    const horse = await this.horses.findBySlug(member, slug);
    if (!horse) throw new NotFoundException('Horse not found');
    const [withTrainers] = await this.withTrainers([horse]);
    return withTrainers!;
  }

  async create(member: Member, input: CreateHorse) {
    requireAllowedWords(input);
    // Always the caller's own account, never one from the request, so nobody adds a horse for another trainer.
    const horse = await this.horses.create(member, member.id, input);
    const [withTrainers] = await this.withTrainers([horse]);
    return withTrainers!;
  }

  async update(member: Member, id: string, input: CreateHorse) {
    // "Not found" comes first, so a trainer never learns that another trainer's horse exists (R3).
    const horse = await this.horses.findById(member, id);
    if (!horse) throw new NotFoundException('Horse not found');
    await this.authorization.authorize(HorsePolicy, 'update', member, horse);
    requireAllowedWords(input);
    // No notification: owners and the admin were told when the horse was added (decision 0077).
    const saved = await this.horses.update(member.id, id, input);
    if (saved === 'not-found') throw new NotFoundException('Horse not found');
    if (saved === 'same-name')
      throw new ConflictException('This horse is already in the stable');
    if (saved === 'has-wins')
      throw new ConflictException(
        'This horse has wins, so only the system admin can change its name',
      );
    const [withTrainers] = await this.withTrainers([saved]);
    return withTrainers!;
  }

  // The app asks for a link; the name is made under this horse's own folder.
  async requestPhotoUpload(member: Member, id: string, input: PhotoUpload) {
    await this.ownHorse(member, id);
    return this.photos.uploadLink(member, 'horses', id, input);
  }

  // The photo is kept only when it really is in storage, in this horse's folder, with its type and size (decision 0089).
  async setPhoto(member: Member, id: string, key: string) {
    await this.ownHorse(member, id);
    await this.photos.check('horses', id, key);
    return this.savePhoto(member, id, key);
  }

  // The old file stays in storage until the clean-up job (issue #376) removes unused files.
  async clearPhoto(member: Member, id: string) {
    await this.ownHorse(member, id);
    await this.savePhoto(member, id, null);
  }

  async remove(member: Member, id: string) {
    // "Not found" comes first, so a trainer never learns that another trainer's horse exists (R3).
    const horse = await this.horses.findById(member, id);
    if (!horse) throw new NotFoundException('Horse not found');
    await this.authorization.authorize(HorsePolicy, 'remove', member, horse);
    // No notification: owners and the admin were told when the horse was added, and a removal tells nobody (decision 0077).
    if (!(await this.removal.hide(member.id, id)))
      throw new NotFoundException('Horse not found');
  }

  async restore(member: Member, id: string) {
    const result = await this.removal.restore(member.id, id);
    if (result === 'not-found')
      throw new NotFoundException('Hidden horse not found');
    if (result === 'same-name')
      throw new ConflictException(
        'A horse with this name is already in the stable',
      );
  }

  // "Not found" comes first, so a trainer never learns that another trainer's horse exists (R3).
  private async ownHorse(member: Member, id: string) {
    const horse = await this.horses.findById(member, id);
    if (!horse) throw new NotFoundException('Horse not found');
    await this.authorization.authorize(HorsePolicy, 'photo', member, horse);
  }

  private async savePhoto(member: Member, id: string, key: string | null) {
    if (!(await this.horses.setPhoto(member.id, id, key)))
      throw new NotFoundException('Horse not found');
    const horse = await this.horses.findById(member, id);
    if (!horse) throw new NotFoundException('Horse not found');
    const [withTrainers] = await this.withTrainers([horse]);
    return withTrainers!;
  }

  // One query for every horse's trainers, never one per horse. The stored file name never goes out, only a short-lived link.
  private async withTrainers(rows: HorseRow[]) {
    const links = await this.horses.trainersOf(rows.map((row) => row.id));
    return Promise.all(
      rows.map(async ({ photoKey, ...row }) => ({
        ...row,
        photoUrl: await this.photos.url(photoKey),
        trainers: await Promise.all(
          links
            .filter((link) => link.horseId === row.id)
            .map(async ({ id, fullName, photoKey: trainerPhoto }) => ({
              id,
              fullName,
              photoUrl: await this.photos.url(trainerPhoto),
            })),
        ),
      })),
    );
  }
}
