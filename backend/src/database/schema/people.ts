import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  integer,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { app } from './app-schema.js';
import { createdAt, deletedAt, id } from './columns.js';

export const role = app.enum('role', [
  'user',
  'trainer',
  'owner',
  'system_admin',
]);
export const accountStatus = app.enum('account_status', [
  'invited',
  'active',
  'removed',
]);

export const profiles = app.table(
  'profiles',
  {
    id: id(),
    cognitoId: text('cognito_id').notNull().unique(),
    email: text('email').notNull().unique(),
    fullName: text('full_name').notNull(),
    role: role('role').notNull().default('user'),
    status: accountStatus('status').notNull().default('invited'),
    // One of the accounts made for the stores' reviewers, a closed group (decision 0125). Set when the account is made; a trigger in drizzle/*_review_mark_is_fixed refuses any change.
    isReview: boolean('is_review').notNull().default(false),
    photoKey: text('photo_key'),
    createdAt: createdAt(),
    // When an owner or the admin last opened Updates; newer updates are "not seen" (issue #296).
    updatesSeenAt: timestamp('updates_seen_at', { withTimezone: true }),
    // When the member agreed to the community rules, and which version (decision 0076).
    rulesAcceptedAt: timestamp('rules_accepted_at', { withTimezone: true }),
    rulesVersion: smallint('rules_version'),
    // Set when the member deletes their own account (R21): the row stays, empty, so the admin record keeps pointing at it.
    deletedAt: deletedAt(),
  },
  (t) => [
    // What a horse points at, so its own mark always agrees with the person who added it.
    unique('profiles_id_is_review_key').on(t.id, t.isReview),
    // The system admin sees everything, so a reviewer's account is never one.
    check(
      'profiles_review_role',
      sql`not ${t.isReview} or ${t.role} in ('trainer', 'owner')`,
    ),
    // Stored in small letters, so one person cannot get two accounts by changing capitals.
    check(
      'profiles_email_format',
      sql`${t.email} = lower(${t.email}) and char_length(${t.email}) <= 254 and ${t.email} ~ '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'`,
    ),
    check(
      'profiles_full_name_length',
      sql`char_length(${t.fullName}) between 1 and 80 and ${t.fullName} = btrim(${t.fullName}) and ${t.fullName} !~ '[\\u0001-\\u001F\\u007F-\\u009F]'`,
    ),
    // An agreement always says both when and to which rules, never only one of them.
    check(
      'profiles_rules_accepted_together',
      sql`(${t.rulesAcceptedAt} is null) = (${t.rulesVersion} is null)`,
    ),
    // A deleted account is also a removed one, so every place that turns removed accounts away turns it away too.
    check(
      'profiles_deleted_is_removed',
      sql`${t.deletedAt} is null or ${t.status} = 'removed'`,
    ),
    check('profiles_rules_version_positive', sql`${t.rulesVersion} > 0`),
    // Decision 0089: a member's one photo lives in their own folder and is a photo file.
    check(
      'profiles_photo_key',
      sql`starts_with(${t.photoKey}, 'profiles/' || ${t.id}::text || '/') and ${t.photoKey} ~ '\\.(jpg|png|heic)$' and char_length(${t.photoKey}) <= 200`,
    ),
  ],
);

// How many files, and how much, one member may ask to send in one day (issue #557): far above real use, low enough to keep the storage bill small.
export const DAILY_UPLOAD_FILES = 200;
export const DAILY_UPLOAD_BYTES = 5 * 1024 ** 3;

// One row for each member, started again each day, so the table never grows and needs no clean-up.
export const dailyUploads = app.table(
  'daily_uploads',
  {
    profileId: uuid('profile_id')
      .primaryKey()
      .references(() => profiles.id),
    day: date('day').notNull(),
    files: integer('files').notNull(),
    bytes: bigint('bytes', { mode: 'number' }).notNull(),
  },
  (t) => [
    check(
      'daily_uploads_files',
      sql`${t.files} between 1 and ${sql.raw(String(DAILY_UPLOAD_FILES))}`,
    ),
    check(
      'daily_uploads_bytes',
      sql`${t.bytes} between 1 and ${sql.raw(String(DAILY_UPLOAD_BYTES))}`,
    ),
  ],
);
