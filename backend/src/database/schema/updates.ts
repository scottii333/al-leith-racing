import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { app } from './app-schema.js';
import { createdAt, deletedAt, id } from './columns.js';
import { profiles } from './people.js';
import { horseTrainers } from './stable.js';

export const updates = app.table(
  'updates',
  {
    id: id(),
    trainerId: uuid('trainer_id').notNull(),
    horseId: uuid('horse_id').notNull(),
    postedBy: uuid('posted_by')
      .notNull()
      .references(() => profiles.id),
    createdAt: createdAt(),
    deletedAt: deletedAt(),
  },
  (t) => [
    // R4: a trainer posts only about a horse they train.
    foreignKey({
      name: 'updates_horse_trainer_fkey',
      columns: [t.horseId, t.trainerId],
      foreignColumns: [horseTrainers.horseId, horseTrainers.trainerId],
    }),
    // UUIDv7 ids follow time, so "newest first" reads these indexes by id.
    index('updates_feed_idx')
      .on(t.id)
      .where(sql`${t.deletedAt} is null`),
    index('updates_trainer_feed_idx')
      .on(t.trainerId, t.id)
      .where(sql`${t.deletedAt} is null`),
    index('updates_horse_trainer_idx').on(t.horseId, t.trainerId),
    index('updates_posted_by_idx').on(t.postedBy),
  ],
);

export const updateVideos = app.table(
  'update_videos',
  {
    id: id(),
    updateId: uuid('update_id')
      .notNull()
      .references(() => updates.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    videoKey: text('video_key').notNull().unique(),
    posterKey: text('poster_key'),
    seconds: integer('seconds'),
    status: text('status').notNull().default('uploading'),
  },
  (t) => [
    unique('update_videos_update_position_key').on(t.updateId, t.position),
    check('update_videos_position_positive', sql`${t.position} > 0`),
    check('update_videos_seconds_positive', sql`${t.seconds} > 0`),
    check(
      'update_videos_status',
      sql`${t.status} in ('uploading', 'ready', 'failed')`,
    ),
  ],
);

// R6: the two-column key means one like per person, enforced by the database.
export const updateLikes = app.table(
  'update_likes',
  {
    updateId: uuid('update_id')
      .notNull()
      .references(() => updates.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.updateId, t.profileId] }),
    index('update_likes_profile_id_idx').on(t.profileId),
  ],
);

export const updateComments = app.table(
  'update_comments',
  {
    id: id(),
    updateId: uuid('update_id')
      .notNull()
      .references(() => updates.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id),
    body: text('body').notNull(),
    createdAt: createdAt(),
    // Set only when the author changes the words, so everyone sees "Edited" (issue #287).
    editedAt: timestamp('edited_at', { withTimezone: true }),
    deletedAt: deletedAt(),
  },
  (t) => [
    // R6: trimmed, not empty, at most 500 characters.
    check(
      'update_comments_body',
      sql`${t.body} = btrim(${t.body}) and char_length(${t.body}) between 1 and 500`,
    ),
    index('update_comments_update_idx')
      .on(t.updateId, t.id)
      .where(sql`${t.deletedAt} is null`),
    index('update_comments_profile_id_idx').on(t.profileId),
  ],
);

// R5: one row per person per update, so "Seen by" counts each person once.
export const updateViews = app.table(
  'update_views',
  {
    updateId: uuid('update_id')
      .notNull()
      .references(() => updates.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.updateId, t.profileId] }),
    index('update_views_profile_id_idx').on(t.profileId),
  ],
);
