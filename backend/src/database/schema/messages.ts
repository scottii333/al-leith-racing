import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  index,
  jsonb,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { app } from './app-schema.js';
import { createdAt, id } from './columns.js';
import { profiles } from './people.js';
import { raceDays, wins } from './content.js';
import { horses, raceEntries } from './stable.js';
import { updateComments, updates } from './updates.js';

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
      sql`${t.action} in ('invite', 'rename', 'change_role', 'remove', 'hide', 'restore', 'close_report', 'create', 'update', 'reorder', 'delete_account')`,
    ),
    index('audit_log_actor_id_idx').on(t.actorId),
    index('audit_log_target_idx').on(t.targetTable, t.targetId),
  ],
);

// Issue #206 and decision 0075: a member reports an update, a comment or an account, and the system admin acts on it.
export const reports = app.table(
  'reports',
  {
    id: id(),
    reporterId: uuid('reporter_id')
      .notNull()
      .references(() => profiles.id),
    kind: text('kind').notNull(),
    // An update or comment deleted for good (account deletion, R21) takes its reports with it: nothing is left to act on.
    updateId: uuid('update_id').references(() => updates.id, {
      onDelete: 'cascade',
    }),
    commentId: uuid('comment_id').references(() => updateComments.id, {
      onDelete: 'cascade',
    }),
    // An account is never deleted outright (an empty record stays, decision 0066), so its reports stay for the admin.
    profileId: uuid('profile_id').references(() => profiles.id),
    reason: text('reason').notNull(),
    details: text('details'),
    // Closing is the admin's step 2; until then these three stay empty.
    state: text('state').notNull().default('open'),
    action: text('action'),
    closedBy: uuid('closed_by').references(() => profiles.id),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    // Each kind points at exactly the thing it is about, and at nothing else.
    check(
      'reports_kind_target',
      sql`case ${t.kind}
        when 'update' then ${t.updateId} is not null and num_nonnulls(${t.commentId}, ${t.profileId}) = 0
        when 'comment' then ${t.commentId} is not null and num_nonnulls(${t.updateId}, ${t.profileId}) = 0
        when 'member' then ${t.profileId} is not null and num_nonnulls(${t.updateId}, ${t.commentId}) = 0
        else false end`,
    ),
    check(
      'reports_reason',
      sql`${t.reason} in ('spam', 'abuse', 'false', 'other')`,
    ),
    // Trimmed, 1 to 500 characters, and required for "Something else".
    check(
      'reports_details',
      sql`${t.details} = btrim(${t.details}) and char_length(${t.details}) between 1 and 500`,
    ),
    check(
      'reports_other_has_details',
      sql`${t.reason} <> 'other' or ${t.details} is not null`,
    ),
    // An open report has no outcome yet; a closed one says who closed it, when, and what they did.
    check(
      'reports_state',
      sql`case ${t.state}
        when 'open' then num_nonnulls(${t.action}, ${t.closedBy}, ${t.closedAt}) = 0
        when 'closed' then num_nonnulls(${t.action}, ${t.closedBy}, ${t.closedAt}) = 3
        else false end`,
    ),
    check(
      'reports_action',
      sql`${t.action} in ('remove_content', 'remove_access', 'no_action')`,
    ),
    check(
      'reports_not_own_account',
      sql`${t.reporterId} is distinct from ${t.profileId}`,
    ),
    // One open report per person per thing, so a double tap or two requests at once answer "Already reported".
    uniqueIndex('reports_open_once_key')
      .on(
        t.reporterId,
        t.kind,
        sql`coalesce(${t.updateId}, ${t.commentId}, ${t.profileId})`,
      )
      .where(sql`${t.state} = 'open'`),
    // The admin's list of open reports, newest first (UUIDv7 ids follow time).
    index('reports_open_idx')
      .on(t.id)
      .where(sql`${t.state} = 'open'`),
    index('reports_reporter_id_idx').on(t.reporterId),
    index('reports_update_id_idx').on(t.updateId),
    index('reports_comment_id_idx').on(t.commentId),
    index('reports_profile_id_idx').on(t.profileId),
    index('reports_closed_by_idx').on(t.closedBy),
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
    reportId: uuid('report_id').references(() => reports.id, {
      onDelete: 'cascade',
    }),
    createdAt: createdAt(),
    readAt: timestamp('read_at', { withTimezone: true }),
    // Set when the push for this line was sent (or there was nobody to send it to); empty means it is still to be sent (decision 0112).
    pushSentAt: timestamp('push_sent_at', { withTimezone: true }),
  },
  (t) => [
    // Each kind points at exactly the thing it is about, and at nothing else.
    check(
      'notifications_kind_target',
      sql`case ${t.kind}
        when 'newPost' then ${t.updateId} is not null and num_nonnulls(${t.horseId}, ${t.winId}, ${t.raceDayId}, ${t.raceEntryId}, ${t.reportId}) = 0
        when 'postLiked' then ${t.updateId} is not null and num_nonnulls(${t.horseId}, ${t.winId}, ${t.raceDayId}, ${t.raceEntryId}, ${t.reportId}) = 0
        when 'newComment' then ${t.updateId} is not null and num_nonnulls(${t.horseId}, ${t.winId}, ${t.raceDayId}, ${t.raceEntryId}, ${t.reportId}) = 0
        when 'newReply' then ${t.updateId} is not null and num_nonnulls(${t.horseId}, ${t.winId}, ${t.raceDayId}, ${t.raceEntryId}, ${t.reportId}) = 0
        when 'horseAdded' then ${t.horseId} is not null and num_nonnulls(${t.updateId}, ${t.winId}, ${t.raceDayId}, ${t.raceEntryId}, ${t.reportId}) = 0
        when 'newWin' then ${t.winId} is not null and num_nonnulls(${t.updateId}, ${t.horseId}, ${t.raceDayId}, ${t.raceEntryId}, ${t.reportId}) = 0
        when 'raceDay' then ${t.raceDayId} is not null and num_nonnulls(${t.updateId}, ${t.horseId}, ${t.winId}, ${t.raceEntryId}, ${t.reportId}) = 0
        when 'raceAdded' then ${t.raceEntryId} is not null and num_nonnulls(${t.updateId}, ${t.horseId}, ${t.winId}, ${t.raceDayId}, ${t.reportId}) = 0
        when 'newReport' then ${t.reportId} is not null and num_nonnulls(${t.updateId}, ${t.horseId}, ${t.winId}, ${t.raceDayId}, ${t.raceEntryId}) = 0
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
    // The few lines whose push is still to be sent, found without reading the whole table.
    index('notifications_unpushed_idx')
      .on(t.createdAt)
      .where(sql`${t.pushSentAt} is null`),
    index('notifications_actor_id_idx').on(t.actorId),
    index('notifications_update_id_idx').on(t.updateId),
    index('notifications_horse_id_idx').on(t.horseId),
    index('notifications_win_id_idx').on(t.winId),
    index('notifications_race_day_id_idx').on(t.raceDayId),
    index('notifications_race_entry_id_idx').on(t.raceEntryId),
    index('notifications_report_id_idx').on(t.reportId),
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
    installKeyHash: text('install_key_hash'),
    language: text('language').notNull().default('en'),
    createdAt: createdAt(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check('devices_platform', sql`${t.platform} in ('ios', 'android')`),
    check(
      'devices_install_key_hash_length',
      sql`char_length(${t.installKeyHash}) = 64`,
    ),
    check(
      'devices_push_token_length',
      sql`char_length(${t.pushToken}) between 1 and 4096`,
    ),
    check('devices_language', sql`${t.language} in ('en', 'ar')`),
    index('devices_profile_id_idx').on(t.profileId),
  ],
);
