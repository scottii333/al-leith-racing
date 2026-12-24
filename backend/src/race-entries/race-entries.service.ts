import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { writeDateCursor } from '../common/date-cursor.js';
import { toPage } from '../common/paging.js';
import { uaeToday } from '../common/uae-date.js';
import { requireAllowedWords } from '../common/words-allowed.js';
import { RaceEntryPolicy } from './race-entries.policy.js';
import { RaceEntriesRepository } from './race-entries.repository.js';
import type {
  CreateRaceEntry,
  ListRaceEntries,
} from './race-entries.schemas.js';

type EntryRow = NonNullable<Awaited<ReturnType<RaceEntriesRepository['find']>>>;

function toView(row: EntryRow) {
  const { trainerId, trainerName, horseId, horseSlug, horseName, ...race } =
    row;
  return {
    ...race,
    trainer: { id: trainerId, fullName: trainerName },
    horse: { id: horseId, slug: horseSlug, name: horseName },
  };
}

@Injectable()
export class RaceEntriesService {
  constructor(
    private readonly entries: RaceEntriesRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  async listUpcoming(member: Member, query: ListRaceEntries) {
    const rows = await this.entries.listUpcoming(member, query, uaeToday());
    const page = toPage(rows, query.limit, (last) =>
      writeDateCursor(last.raceDate, last.id),
    );
    return { items: page.items.map(toView), next: page.next };
  }

  async findOne(member: Member, id: string) {
    const row = await this.entries.find(member, id);
    if (!row) throw new NotFoundException('Race not found');
    return toView(row);
  }

  async create(member: Member, input: CreateRaceEntry) {
    requireAllowedWords(input);
    // Always the caller's own account, never one from the request, so nobody enters a race for another trainer.
    const saved = await this.entries.create(member, member.id, input);
    // The database checks the same race before the trainer link, so "already added" is said only for the caller's own horse (R3).
    if (
      saved === 'same-race' &&
      (await this.entries.trainsHorse(member.id, input.horseId))
    )
      throw new ConflictException('This race is already added');
    if (saved === 'same-race' || saved === 'not-linked')
      throw new NotFoundException('Horse not found');
    const row = await this.entries.find(member, saved.id);
    return toView(row!);
  }

  async update(member: Member, id: string, input: CreateRaceEntry) {
    const entry = await this.entries.find(member, id);
    if (!entry) throw new NotFoundException('Race not found');
    await this.authorization.authorize(
      RaceEntryPolicy,
      'update',
      member,
      entry,
    );
    // A race that has passed is history, so it cannot be moved to a new day or changed (R7).
    if (entry.raceDate < uaeToday())
      throw new ConflictException('This race has passed');
    requireAllowedWords(input);
    // No notification: owners and the admin were told when the race was added, and an edit would only be noise.
    const saved = await this.entries.update(member.id, id, input);
    if (saved === 'not-found') throw new NotFoundException('Race not found');
    if (
      saved === 'same-race' &&
      (await this.entries.trainsHorse(member.id, input.horseId))
    )
      throw new ConflictException('This race is already added');
    if (saved === 'same-race' || saved === 'not-linked')
      throw new NotFoundException('Horse not found');
    return this.findOne(member, id);
  }

  async remove(member: Member, id: string) {
    const entry = await this.entries.find(member, id);
    if (!entry) throw new NotFoundException('Race not found');
    await this.authorization.authorize(
      RaceEntryPolicy,
      'delete',
      member,
      entry,
    );
    if (!(await this.entries.hide(member, id)))
      throw new NotFoundException('Race not found');
  }
  async restore(member: Member, id: string) {
    const result = await this.entries.restore(member, id);
    if (result === 'not-found')
      throw new NotFoundException('Hidden race not found');
    if (result === 'same-race')
      throw new ConflictException('An identical race is already added');
  }
}
