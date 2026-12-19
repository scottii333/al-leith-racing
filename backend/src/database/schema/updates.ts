import { sql } from 'drizzle-orm';
import {
  boolean,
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
    // Optional (decision 0085): an update can be about no horse. With no horse the key below is not checked.
    horseId: uuid('horse_id'),
    // Words are optional, trimmed, and at most 2,200 characters, the same as the app.
    description: text('description'),
    feeling: text('feeling'),
    postedBy: uuid('posted_by')
      .notNull()
      .references(() => profiles.id),
    // Sent by the phone with a post so the same post sent twice is saved once; empty from older phones.
    clientId: uuid('client_id'),
    createdAt: createdAt(),
    // Set by the server when the trainer edits the update; empty if it was never changed after posting.
    editedAt: timestamp('edited_at', { withTimezone: true }),
    deletedAt: deletedAt(),
  },
  (t) => [
    unique('updates_posted_by_client_id_key').on(t.postedBy, t.clientId),
    check(
      'updates_edited_after_posting',
      sql`${t.editedAt} is null or ${t.editedAt} >= ${t.createdAt}`,
    ),
    check(
      'updates_description',
      sql`${t.description} is null or (${t.description} = btrim(${t.description}) and char_length(${t.description}) between 1 and 2200)`,
    ),
    check(
      'updates_feeling',
      sql`${t.feeling} is null or ${t.feeling} in ('happy', 'excited', 'proud', 'thankful', 'hopeful', 'calm', 'worried', 'sad')`,
    ),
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

// One photo or video of an update, at most five (decision 0085). The file name is a key in our file storage.
export const updateMedia = app.table(
  'update_media',
  {
    id: id(),
    updateId: uuid('update_id')
      .notNull()
      .references(() => updates.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    kind: text('kind').notNull().default('video'),
    mediaKey: text('media_key').notNull().unique(),
    posterKey: text('poster_key'),
    seconds: integer('seconds'),
    status: text('status').notNull().default('uploading'),
  },
  (t) => [
    unique('update_media_update_position_key').on(t.updateId, t.position),
    check('update_media_position', sql`${t.position} between 1 and 5`),
    check('update_media_kind', sql`${t.kind} in ('photo', 'video')`),
    // Only a video has a length and a still picture of its own.
    check(
      'update_media_video_only_fields',
      sql`${t.kind} = 'video' or (${t.seconds} is null and ${t.posterKey} is null)`,
    ),
    check('update_media_seconds_positive', sql`${t.seconds} > 0`),
    check(
      'update_media_status',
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
    // Sent by the phone with a post so the same post sent twice is saved once; empty from older phones.
    clientId: uuid('client_id'),
    // Decision 0086: a reply points at a top-level comment of the same update; empty for a top-level comment.
    parentId: uuid('parent_id'),
    // Both are worked out by the database, so a reply to a reply has no parent key to match and is refused.
    isReply: boolean('is_reply').generatedAlwaysAs(sql`parent_id is not null`),
    parentIsReply: boolean('parent_is_reply').generatedAlwaysAs(
      sql`case when parent_id is null then null else false end`,
    ),
    createdAt: createdAt(),
    // Set only when the author changes the words, so everyone sees "Edited" (issue #287).
    editedAt: timestamp('edited_at', { withTimezone: true }),
    deletedAt: deletedAt(),
  },
  (t) => [
    unique('update_comments_profile_id_client_id_key').on(
      t.profileId,
      t.clientId,
    ),
    // R6: trimmed, not empty, at most 500 characters.
    check(
      'update_comments_body',
      sql`${t.body} = btrim(${t.body}) and char_length(${t.body}) between 1 and 500`,
    ),
    // The target of the reply key below: the comment's id, its update and that it is not a reply.
    unique('update_comments_reply_target_key').on(t.id, t.updateId, t.isReply),
    // Decision 0086: one level only. The parent must be in the same update and must not itself be a reply.
    foreignKey({
      name: 'update_comments_parent_fkey',
      columns: [t.parentId, t.updateId, t.parentIsReply],
      foreignColumns: [t.id, t.updateId, t.isReply],
    }).onDelete('cascade'),
    index('update_comments_update_idx')
      .on(t.updateId, t.id)
      .where(sql`${t.deletedAt} is null`),
    index('update_comments_parent_idx')
      .on(t.parentId, t.id)
      .where(sql`${t.parentId} is not null and ${t.deletedAt} is null`),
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
