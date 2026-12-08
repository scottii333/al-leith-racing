import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  pgEnum,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, id } from './columns.js';

export const role = pgEnum('role', [
  'user',
  'trainer',
  'owner',
  'system_admin',
]);
export const accountStatus = pgEnum('account_status', [
  'invited',
  'active',
  'removed',
]);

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

export const profiles = pgTable(
  'profiles',
  {
    id: id(),
    cognitoId: text('cognito_id').notNull().unique(),
    email: text('email').notNull().unique(),
    fullName: text('full_name').notNull(),
    role: role('role').notNull().default('user'),
    // Unique: one trainer on the team signs in as one account at most.
    trainerId: uuid('trainer_id')
      .unique()
      .references(() => trainers.id),
    status: accountStatus('status').notNull().default('invited'),
    photoKey: text('photo_key'),
    createdAt: createdAt(),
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
    // R2: a trainer account must be linked to a trainer on the team, and only a trainer account.
    check(
      'profiles_trainer_link',
      sql`(${t.role} = 'trainer') = (${t.trainerId} is not null)`,
    ),
  ],
);
