import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, isNull } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { trainers } from '../database/schema/index.js';

// Only the team facts: whether a trainer has an account, and its email, stay private.
const trainerColumns = {
  id: trainers.id,
  slug: trainers.slug,
  fullName: trainers.fullName,
  country: trainers.country,
  knownFor: trainers.knownFor,
};

@Injectable()
export class TrainersRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // The team is a few dozen trainers at most, so the list comes in one answer. A hidden trainer is never shown.
  list() {
    return this.db
      .select(trainerColumns)
      .from(trainers)
      .where(isNull(trainers.deletedAt))
      .orderBy(asc(trainers.country), asc(trainers.position), asc(trainers.id));
  }

  async findBySlug(slug: string) {
    const [row] = await this.db
      .select(trainerColumns)
      .from(trainers)
      .where(and(eq(trainers.slug, slug), isNull(trainers.deletedAt)));
    return row;
  }
}
