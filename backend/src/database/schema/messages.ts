import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  index,
  jsonb,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { app } from './app-schema.js';
import { createdAt, id } from './columns.js';
import { profiles } from './people.js';
import { horses, raceDays, raceEntries, wins } from './stable.js';
import { updates } from './updates.js';

// R14 and decision 2: a record of every admin action and every removal that nobody can change.
// The block on changing or deleting rows is in the migrations drizzle/*_audit_log_append_only and *_audit_lock_in_app_schema.
export const auditLog = app.table(
  'audit_log',
  {
    // A counting number is fine here: nobody outside ever sees it.
    id: bigint('id', { mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    actorId: uuid('actor_id')
      .notNull()
      .references(() => profiles.id),
    action: text('action').notNull(),
    targetTable: text('target_table').notNull(),
    targetId: uuid('target_id').notNull(),
    details: jsonb('details').notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      'audit_log_action',
      sql`${t.action} in ('invite', 'rename', 'change_role', 'remove', 'hide', 'restore')`,
    ),
    index('audit_log_actor_id_idx').on(t.actorId),
    index('audit_log_target_idx').on(t.targetTable, t.targetId),
  ],
);

// One notification for one member; visitors get only push messages about new wins (R10), never a row here.
export const notifications = app.table(
  'notifications',
  {
    id: id(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id),
    kind: text('kind').notNull(),
    actorId: uuid('actor_id').references(() => profiles.id),
    updateId: uuid('update_id').references(() => updates.id, {
      onDelete: 'cascade',
    }),
    horseId: uuid('horse_id').references(() => horses.id, {
      onDelete: 'cascade',
    }),
    winId: uuid('win_id').references(() => wins.id, { onDelete: 'cascade' }),
    raceDayId: uuid('race_day_id').references(() => raceDays.id, {
      onDelete: 'cascade',
    }),
    raceEntryId: uuid('race_entry_id').references(() => raceEntries.id, {
      onDelete: 'cascade',
    }),
    createdAt: createdAt(),
    readAt: timestamp('read_at', { withTimezone: true }),
  },
  (t) => [
    // Each kind points at exactly the thing it is about, and at nothing else.
    check(
      'notifications_kind_target',
      sql`case ${t.kind}
        when 'newPost' then ${t.updateId} is not null and num_nonnulls(${t.horseId}, ${t.winId}, ${t.raceDayId}, ${t.raceEntryId}) = 0
        when 'postLiked' then ${t.updateId} is not null and num_nonnulls(${t.horseId}, ${t.winId}, ${t.raceDayId}, ${t.raceEntryId}) = 0
        when 'newComment' then ${t.updateId} is not null and num_nonnulls(${t.horseId}, ${t.winId}, ${t.raceDayId}, ${t.raceEntryId}) = 0
        when 'horseAdded' then ${t.horseId} is not null and num_nonnulls(${t.updateId}, ${t.winId}, ${t.raceDayId}, ${t.raceEntryId}) = 0
        when 'newWin' then ${t.winId} is not null and num_nonnulls(${t.updateId}, ${t.horseId}, ${t.raceDayId}, ${t.raceEntryId}) = 0
        when 'raceDay' then ${t.raceDayId} is not null and num_nonnulls(${t.updateId}, ${t.horseId}, ${t.winId}, ${t.raceEntryId}) = 0
        when 'raceAdded' then ${t.raceEntryId} is not null and num_nonnulls(${t.updateId}, ${t.horseId}, ${t.winId}, ${t.raceDayId}) = 0
        else false end`,
    ),
    // R10: nobody is notified about their own action.
    check(
      'notifications_not_own_action',
      sql`${t.actorId} is distinct from ${t.profileId}`,
    ),
    // A member's list, newest first, and the unread count on the bell.
    index('notifications_profile_idx').on(t.profileId, t.id),
    index('notifications_unread_idx')
      .on(t.profileId)
      .where(sql`${t.readAt} is null`),
    index('notifications_actor_id_idx').on(t.actorId),
    index('notifications_update_id_idx').on(t.updateId),
    index('notifications_horse_id_idx').on(t.horseId),
    index('notifications_win_id_idx').on(t.winId),
    index('notifications_race_day_id_idx').on(t.raceDayId),
    index('notifications_race_entry_id_idx').on(t.raceEntryId),
  ],
);

// One phone that receives push messages; a visitor's phone has no profile (new wins only, R10).
export const devices = app.table(
  'devices',
  {
    id: id(),
    profileId: uuid('profile_id').references(() => profiles.id),
    platform: text('platform').notNull(),
    pushToken: text('push_token').notNull().unique(),
    snsEndpoint: text('sns_endpoint'),
    language: text('language').notNull().default('en'),
    createdAt: createdAt(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check('devices_platform', sql`${t.platform} in ('ios', 'android')`),
    check(
      'devices_push_token_length',
      sql`char_length(${t.pushToken}) between 1 and 4096`,
    ),
    check('devices_language', sql`${t.language} in ('en', 'ar')`),
    index('devices_profile_id_idx').on(t.profileId),
  ],
);
