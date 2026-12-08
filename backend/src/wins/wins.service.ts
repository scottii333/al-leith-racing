import { Injectable, NotFoundException } from '@nestjs/common';
import type { Member } from '../auth/member.js';
import { writeDateCursor } from '../common/date-cursor.js';
import { toPage } from '../common/paging.js';
import { WinsRepository } from './wins.repository.js';
import type { CreateWin, ListWins } from './wins.schemas.js';

type WinRow = NonNullable<Awaited<ReturnType<WinsRepository['findBySlug']>>>;

@Injectable()
export class WinsService {
  constructor(private readonly wins: WinsRepository) {}

  async list(query: ListWins) {
    const rows = await this.wins.list(query);
    const { items, next } = toPage(rows, query.limit, (last) =>
      writeDateCursor(last.raceDate, last.id),
    );
    return { items: await this.withTrainers(items), next };
  }

  async findBySlug(slug: string) {
    const win = await this.wins.findBySlug(slug);
    if (!win) throw new NotFoundException('Win not found');
    const [withTrainers] = await this.withTrainers([win]);
    return withTrainers!;
  }

  async create(member: Member, input: CreateWin) {
    const id = await this.wins.create(member, input);
    return this.findBySlug((await this.wins.slugOf(id))!);
  }

  async remove(member: Member, id: string) {
    if (!(await this.wins.hide(member, id)))
      throw new NotFoundException('Win not found');
  }
  async restore(member: Member, id: string) {
    if (!(await this.wins.restore(member, id)))
      throw new NotFoundException('Hidden win not found');
  }

  // One query for every win's trainers, never one per win.
  private async withTrainers(rows: WinRow[]) {
    const links = await this.wins.trainersOf(rows.map((row) => row.id));
    return rows.map(({ horseSlug, horseName, ...win }) => ({
      ...win,
      horse: { slug: horseSlug, name: horseName },
      trainers: links
        .filter((link) => link.winId === win.id)
        .map(({ id, fullName }) => ({ id, fullName })),
    }));
  }
}
