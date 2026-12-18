import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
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

  // One query for every horse's trainers, never one per horse.
  private async withTrainers(rows: HorseRow[]) {
    const links = await this.horses.trainersOf(rows.map((row) => row.id));
    return rows.map((row) => ({
      ...row,
      trainers: links
        .filter((link) => link.horseId === row.id)
        .map(({ id, fullName }) => ({ id, fullName })),
    }));
  }
}
