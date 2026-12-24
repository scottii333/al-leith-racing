import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { writeDateCursor } from '../common/date-cursor.js';
import { toPage } from '../common/paging.js';
import { requireAllowedWords } from '../common/words-allowed.js';
import { HorseWinPolicy } from './horse-wins.policy.js';
import { HorseWinsRepository } from './horse-wins.repository.js';
import {
  HORSE_WINS_MAX,
  type HorseWinInput,
  type ListHorseWins,
} from './horse-wins.schemas.js';

type FoundWin = NonNullable<Awaited<ReturnType<HorseWinsRepository['find']>>>;

// The permission detail stays inside the server.
function toView({ horseAddedBy: _horseAddedBy, ...win }: FoundWin) {
  return win;
}

function refuse(result: 'same-race' | 'too-many'): never {
  throw new ConflictException(
    result === 'same-race'
      ? 'This win is already added'
      : `A horse can have at most ${HORSE_WINS_MAX} wins`,
  );
}

@Injectable()
export class HorseWinsService {
  constructor(
    private readonly wins: HorseWinsRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  // Every member who may see the horse may read its wins; for anyone else the horse is simply not found (R3).
  async list(member: Member, slug: string, query: ListHorseWins) {
    const horse = await this.wins.findHorse(member, { slug });
    if (!horse) throw new NotFoundException('Horse not found');
    const rows = await this.wins.list(horse.id, query);
    return toPage(rows, query.limit, (last) =>
      writeDateCursor(last.raceDate, last.id),
    );
  }

  async create(member: Member, horseId: string, input: HorseWinInput) {
    // "Not found" comes first, so a trainer never learns that another trainer's horse exists (R3).
    const horse = await this.wins.findHorse(member, { id: horseId });
    if (!horse) throw new NotFoundException('Horse not found');
    await this.authorization.authorize(HorseWinPolicy, 'write', member, horse);
    requireAllowedWords(input);
    // No notification: nothing in the rules asks for one (decision 0088).
    const saved = await this.wins.create(member.id, horse.id, input);
    if (saved === 'horse-not-found')
      throw new NotFoundException('Horse not found');
    if (typeof saved === 'string') refuse(saved);
    return this.findOne(member, saved.id);
  }

  async findOne(member: Member, id: string) {
    const win = await this.wins.find(member, id);
    if (!win) throw new NotFoundException('Win not found');
    return toView(win);
  }

  async update(member: Member, id: string, input: HorseWinInput) {
    const win = await this.wins.find(member, id);
    if (!win) throw new NotFoundException('Win not found');
    await this.authorization.authorize(HorseWinPolicy, 'write', member, {
      addedBy: win.horseAddedBy,
    });
    requireAllowedWords(input);
    const saved = await this.wins.update(member.id, id, input);
    if (saved === 'not-found') throw new NotFoundException('Win not found');
    if (saved !== 'updated') refuse(saved);
    return this.findOne(member, id);
  }

  async remove(member: Member, id: string) {
    const win = await this.wins.find(member, id);
    if (!win) throw new NotFoundException('Win not found');
    await this.authorization.authorize(HorseWinPolicy, 'write', member, {
      addedBy: win.horseAddedBy,
    });
    if (!(await this.wins.hide(member.id, id)))
      throw new NotFoundException('Win not found');
  }

  async restore(member: Member, id: string) {
    const result = await this.wins.restore(member.id, id);
    if (result === 'not-found')
      throw new NotFoundException('Hidden win not found');
    if (result !== 'restored') refuse(result);
  }
}
