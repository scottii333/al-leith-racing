import { Injectable, NotFoundException } from '@nestjs/common';
import type { Member } from '../auth/member.js';
import type { CreateHorse } from './horses.schemas.js';
import { HorsesRepository, type HorseRow } from './horses.repository.js';

@Injectable()
export class HorsesService {
  constructor(private readonly horses: HorsesRepository) {}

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
