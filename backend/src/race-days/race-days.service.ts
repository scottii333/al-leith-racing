import { Injectable, NotFoundException } from '@nestjs/common';
import type { Member } from '../auth/member.js';
import { writeDateCursor } from '../common/date-cursor.js';
import { toPage } from '../common/paging.js';
import { uaeToday } from '../common/uae-date.js';
import { RaceDaysRepository } from './race-days.repository.js';
import type { CreateRaceDay, ListRaceDays } from './race-days.schemas.js';

type DayRow = NonNullable<Awaited<ReturnType<RaceDaysRepository['find']>>>;

@Injectable()
export class RaceDaysService {
  constructor(private readonly days: RaceDaysRepository) {}

  async listUpcoming(query: ListRaceDays) {
    const rows = await this.days.listUpcoming(query, uaeToday());
    const { items, next } = toPage(rows, query.limit, (last) =>
      writeDateCursor(last.raceDate, last.id),
    );
    return { items: await this.withRaces(items), next };
  }

  async create(member: Member, input: CreateRaceDay) {
    const id = await this.days.create(member, input);
    const [day] = await this.withRaces([(await this.days.find(id))!]);
    return day!;
  }

  async remove(member: Member, id: string) {
    if (!(await this.days.remove(member, id)))
      throw new NotFoundException('Race day not found');
  }

  private async withRaces(days: DayRow[]) {
    const races = await this.days.racesOf(days.map((day) => day.id));
    return days.map((day) => ({
      ...day,
      races: races
        .filter((race) => race.raceDayId === day.id)
        .map(
          ({
            raceDayId: _day,
            minAge,
            andUp,
            northernAge,
            southernAge,
            ...race
          }) => ({
            ...race,
            ages:
              minAge !== null
                ? { minAge, andUp }
                : northernAge !== null
                  ? { northernAge, southernAge }
                  : null,
          }),
        ),
    }));
  }
}
