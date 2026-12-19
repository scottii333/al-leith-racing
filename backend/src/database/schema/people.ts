import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import { app } from './app-schema.js';
import { createdAt, id } from './columns.js';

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

// The trainers on the public Team page: published content, never sign-in accounts (decision 0063).
export const trainers = pgTable(
  'trainers',
  {
    id: id(),
    slug: text('slug').notNull().unique(),
    fullName: text('full_name').notNull(),
    country: text('country').notNull(),
    knownFor: text('known_for'),
    photoKey: text('photo_key'),
    teamOrder: integer('team_order').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check('trainers_slug_format', sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check(
      'trainers_full_name_length',
      sql`char_length(${t.fullName}) between 1 and 80`,
    ),
    check('trainers_country', sql`${t.country} in ('uae', 'uk', 'france')`),
    check('trainers_team_order_positive', sql`${t.teamOrder} > 0`),
  ],
);

export const profiles = app.table(
  'profiles',
  {
    id: id(),
    cognitoId: text('cognito_id').notNull().unique(),
    email: text('email').notNull().unique(),
    fullName: text('full_name').notNull(),
    role: role('role').notNull().default('user'),
    status: accountStatus('status').notNull().default('invited'),
    photoKey: text('photo_key'),
    createdAt: createdAt(),
    // When an owner or the admin last opened Updates; newer updates are "not seen" (issue #296).
    updatesSeenAt: timestamp('updates_seen_at', { withTimezone: true }),
    // When the member agreed to the community rules, and which version (decision 0076).
    rulesAcceptedAt: timestamp('rules_accepted_at', { withTimezone: true }),
    rulesVersion: smallint('rules_version'),
  },
  (t) => [
    // Stored in small letters, so one person cannot get two accounts by changing capitals.
    check(
      'profiles_email_format',
      sql`${t.email} = lower(${t.email}) and char_length(${t.email}) <= 254 and ${t.email} ~ '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'`,
    ),
    check(
      'profiles_full_name_length',
      sql`char_length(${t.fullName}) between 1 and 80`,
    ),
    // An agreement always says both when and to which rules, never only one of them.
    check(
      'profiles_rules_accepted_together',
      sql`(${t.rulesAcceptedAt} is null) = (${t.rulesVersion} is null)`,
    ),
    check('profiles_rules_version_positive', sql`${t.rulesVersion} > 0`),
    // Decision 0089: a member's one photo lives in their own folder and is a photo file.
    check(
      'profiles_photo_key',
      sql`starts_with(${t.photoKey}, 'profiles/' || ${t.id}::text || '/') and ${t.photoKey} ~ '\\.(jpg|png|heic)$' and char_length(${t.photoKey}) <= 200`,
    ),
  ],
);
