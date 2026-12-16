import { Injectable, NotFoundException } from '@nestjs/common';
import type { Member } from '../auth/member.js';
import { toPage, type PageAfterId } from '../common/paging.js';
import { NotificationsRepository } from './notifications.repository.js';

type Row = Awaited<ReturnType<NotificationsRepository['list']>>[number];

// Each line names what it is about, so the app can write the words in either language and open the page.
function toView(row: Row) {
  return {
    id: row.id,
    kind: row.kind,
    createdAt: row.createdAt,
    readAt: row.readAt,
    actor: row.actorId ? { id: row.actorId, fullName: row.actorName } : null,
    update: row.updateId
      ? {
          id: row.updateId,
          horse: { slug: row.updateHorseSlug, name: row.updateHorseName },
        }
      : null,
    horse: row.horseSlug ? { slug: row.horseSlug, name: row.horseName } : null,
    win: row.winSlug
      ? {
          slug: row.winSlug,
          raceNameEn: row.winRaceNameEn,
          raceNameAr: row.winRaceNameAr,
          racecourseEn: row.winRacecourseEn,
          racecourseAr: row.winRacecourseAr,
          horseName: row.winHorseName,
        }
      : null,
    raceDay: row.raceDayId
      ? {
          id: row.raceDayId,
          raceDate: row.raceDayDate,
          venue: row.raceDayVenue,
        }
      : null,
    raceEntry: row.raceEntryId
      ? {
          id: row.raceEntryId,
          raceName: row.raceName,
          racecourse: row.raceRacecourse,
          raceDate: row.raceDate,
          horse: { slug: row.raceHorseSlug, name: row.raceHorseName },
        }
      : null,
    report: row.reportId ? { id: row.reportId, kind: row.reportKind } : null,
  };
}

@Injectable()
export class NotificationsService {
  constructor(private readonly notifications: NotificationsRepository) {}

  async list(member: Member, page: PageAfterId) {
    const rows = await this.notifications.list(member.id, page);
    const { items, next } = toPage(rows, page.limit, (last) => last.id);
    return { items: items.map(toView), next };
  }

  async unreadCount(member: Member) {
    return { count: await this.notifications.unreadCount(member.id) };
  }

  async markRead(member: Member, id: string) {
    if (!(await this.notifications.markRead(member.id, id)))
      throw new NotFoundException('Notification not found');
  }

  markAllRead(member: Member) {
    return this.notifications.markAllRead(member.id);
  }
}
