import { Injectable, NotFoundException } from '@nestjs/common';
import { TrainersRepository } from './trainers.repository.js';

@Injectable()
export class TrainersService {
  constructor(private readonly trainers: TrainersRepository) {}

  async list() {
    return { items: await this.trainers.list() };
  }

  async findBySlug(slug: string) {
    const trainer = await this.trainers.findBySlug(slug);
    if (!trainer) throw new NotFoundException('Trainer not found');
    return trainer;
  }
}
