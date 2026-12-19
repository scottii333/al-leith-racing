import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Member } from '../../auth/member.js';
import { stableFactsAnswer } from './stable-facts.answer.js';
import {
  StableFactsRepository,
  type StableFactsRow,
} from './stable-facts.repository.js';
import type { StableFactsInput } from './stable-facts.schemas.js';

// The admin sees the numbers with the version to send back and when they last changed.
const adminAnswer = (row: StableFactsRow) => ({
  ...stableFactsAnswer(row),
  version: row.version,
  updatedAt: row.updatedAt.toISOString(),
});

@Injectable()
export class StableFactsService {
  constructor(private readonly facts: StableFactsRepository) {}

  async read() {
    const row = await this.facts.find();
    if (!row) throw new NotFoundException('The stable numbers are not set up');
    return adminAnswer(row);
  }

  async save(member: Member, input: StableFactsInput) {
    const result = await this.facts.save(member, input);
    if (result.done === 'missing')
      throw new NotFoundException('The stable numbers are not set up');
    if (result.done === 'conflict')
      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: 'Someone changed this',
        errorCode: 'version_conflict',
      });
    return adminAnswer(result.row);
  }
}
