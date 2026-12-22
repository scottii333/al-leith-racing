import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  eq,
  gt,
  inArray,
  isNull,
  sql,
  type SQLWrapper,
} from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { devices, notifications, wins } from '../database/schema/index.js';

// A push older than this is never sent: late news on a lock screen is worse than none, and the bell still has it.
export const PUSH_WINDOW_MINUTES = 10;
const withinWindow = (createdAt: SQLWrapper) =>
  gt(createdAt, sql`now() - make_interval(mins => ${PUSH_WINDOW_MINUTES})`);

export type PendingNotification = {
  id: string;
  profileId: string;
  kind: string;
  updateId: string | null;
  horseId: string | null;
  winId: string | null;
  raceDayId: string | null;
  raceEntryId: string | null;
  reportId: string | null;
};
export type PendingWin = { id: string; slug: string };
export type PhoneRow = {
  id: string;
  profileId: string | null;
  pushToken: string;
  snsEndpoint: string | null;
  language: string;
};

// Every claim is one statement that marks the lines as sent while it picks them, so two copies of the server never take the same line.
@Injectable()
export class PushRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  claimNotifications(limit: number): Promise<PendingNotification[]> {
    const due = this.db
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        and(
          isNull(notifications.pushSentAt),
          withinWindow(notifications.createdAt),
        ),
      )
      .orderBy(notifications.createdAt)
      .limit(limit)
      .for('update', { skipLocked: true });
    return this.db
      .update(notifications)
      .set({ pushSentAt: sql`now()` })
      .where(inArray(notifications.id, due))
      .returning({
        id: notifications.id,
        profileId: notifications.profileId,
        kind: notifications.kind,
        updateId: notifications.updateId,
        horseId: notifications.horseId,
        winId: notifications.winId,
        raceDayId: notifications.raceDayId,
        raceEntryId: notifications.raceEntryId,
        reportId: notifications.reportId,
      });
  }

  // A tap on a win's push opens its report page by this link name, so the phone needs it too.
  async slugsOfWins(ids: string[]): Promise<Map<string, string>> {
    if (ids.length === 0) return new Map();
    const rows = await this.db
      .select({ id: wins.id, slug: wins.slug })
      .from(wins)
      .where(inArray(wins.id, ids));
    return new Map(rows.map((row) => [row.id, row.slug]));
  }

  // Put back for the next try (nothing reached the phone).
  async releaseNotifications(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await this.db
      .update(notifications)
      .set({ pushSentAt: null })
      .where(inArray(notifications.id, ids));
  }

  // Visitors hear only about wins the admin has not hidden (R10).
  claimWinsForVisitors(limit: number): Promise<PendingWin[]> {
    const due = this.db
      .select({ id: wins.id })
      .from(wins)
      .where(
        and(
          isNull(wins.visitorsPushedAt),
          isNull(wins.deletedAt),
          withinWindow(wins.createdAt),
        ),
      )
      .orderBy(wins.createdAt)
      .limit(limit)
      .for('update', { skipLocked: true });
    return this.db
      .update(wins)
      .set({ visitorsPushedAt: sql`now()` })
      .where(inArray(wins.id, due))
      .returning({ id: wins.id, slug: wins.slug });
  }

  async releaseWins(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await this.db
      .update(wins)
      .set({ visitorsPushedAt: null })
      .where(inArray(wins.id, ids));
  }

  private readonly phoneColumns = {
    id: devices.id,
    profileId: devices.profileId,
    pushToken: devices.pushToken,
    snsEndpoint: devices.snsEndpoint,
    language: devices.language,
  };

  // Only iPhones for now: there is no Android app or Google key yet (decision 0102).
  phonesOf(profileIds: string[]): Promise<PhoneRow[]> {
    if (profileIds.length === 0) return Promise.resolve([]);
    return this.db
      .select(this.phoneColumns)
      .from(devices)
      .where(
        and(
          inArray(devices.profileId, profileIds),
          eq(devices.platform, 'ios'),
        ),
      );
  }

  visitorPhones(): Promise<PhoneRow[]> {
    return this.db
      .select(this.phoneColumns)
      .from(devices)
      .where(and(isNull(devices.profileId), eq(devices.platform, 'ios')));
  }

  async saveEndpoint(deviceId: string, endpoint: string): Promise<void> {
    await this.db
      .update(devices)
      .set({ snsEndpoint: endpoint })
      .where(eq(devices.id, deviceId));
  }

  async forgetPhone(deviceId: string): Promise<void> {
    await this.db.delete(devices).where(eq(devices.id, deviceId));
  }
}
