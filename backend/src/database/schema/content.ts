import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { content } from './content-schema.js';
import { createdAt, deletedAt, id } from './columns.js';

// Every public table has `updated_at` and `version`: a database trigger moves both on each change, so the admin's save can say "only if still version N" and never overwrite someone else's edit.
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();
const version = () => integer('version').notNull().default(1);

// Written into the check as text, not as a value, since a check holds no values.
const SLUG = sql.raw("'^[a-z0-9]+(-[a-z0-9]+)*$'");
const TRIMMED = (column: unknown) => sql`${column} = btrim(${column})`;

// R16: a pair of words comes in both languages or in neither.
const both = (en: unknown, ar: unknown) =>
  sql`(${en} is null) = (${ar} is null)`;

// Decision 0089: a photo lives in its own folder, so no row can show another row's picture.
const photoKeyIn = (folder: string, key: unknown, rowId: unknown) =>
  sql`starts_with(${key}, ${sql.raw(`'${folder}'`)} || ${rowId}::text || '/') and ${key} ~ '\\.(jpg|png|heic)$' and char_length(${key}) <= 200`;

// The trainers on the public Team page: published content, never sign-in accounts (decision 0063).
export const trainers = content.table(
  'trainers',
  {
    id: id(),
    slug: text('slug').notNull(),
    // Names are proper nouns, so only the Arabic spelling is written separately.
    fullName: text('full_name').notNull(),
    fullNameAr: text('full_name_ar').notNull(),
    country: text('country').notNull(),
    knownFor: text('known_for'),
    bioEn: text('bio_en'),
    bioAr: text('bio_ar'),
    photoKey: text('photo_key'),
    photoAltEn: text('photo_alt_en'),
    photoAltAr: text('photo_alt_ar'),
    // The order inside the country, from 1 without gaps; only the reorder address changes it.
    position: integer('position').notNull(),
    version: version(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (t) => [
    check('trainers_slug_format', sql`${t.slug} ~ ${SLUG}`),
    check(
      'trainers_full_name_length',
      sql`char_length(${t.fullName}) between 2 and 80 and ${TRIMMED(t.fullName)}`,
    ),
    check(
      'trainers_full_name_ar_length',
      sql`char_length(${t.fullNameAr}) between 2 and 80 and ${TRIMMED(t.fullNameAr)}`,
    ),
    check('trainers_country', sql`${t.country} in ('uae', 'uk', 'france')`),
    check('trainers_position_positive', sql`${t.position} > 0`),
    check(
      'trainers_known_for',
      sql`char_length(${t.knownFor}) between 1 and 30 and ${TRIMMED(t.knownFor)}`,
    ),
    check('trainers_bio_both_languages', both(t.bioEn, t.bioAr)),
    check(
      'trainers_bio_length',
      sql`char_length(${t.bioEn}) between 1 and 240 and ${TRIMMED(t.bioEn)} and char_length(${t.bioAr}) between 1 and 240 and ${TRIMMED(t.bioAr)}`,
    ),
    check(
      'trainers_photo_alt_both_languages',
      both(t.photoAltEn, t.photoAltAr),
    ),
    check(
      'trainers_photo_alt_length',
      sql`char_length(${t.photoAltEn}) between 1 and 300 and ${TRIMMED(t.photoAltEn)} and char_length(${t.photoAltAr}) between 1 and 300 and ${TRIMMED(t.photoAltAr)}`,
    ),
    // A photo always has its description (accessibility).
    check(
      'trainers_photo_has_alt',
      sql`${t.photoKey} is null or ${t.photoAltEn} is not null`,
    ),
    check(
      'trainers_photo_key',
      photoKeyIn('content/trainers/', t.photoKey, t.id),
    ),
    check('trainers_version_positive', sql`${t.version} > 0`),
    // A link is never given twice, hidden rows included, so bringing one back cannot clash.
    uniqueIndex('trainers_slug_key').on(t.slug),
    // A hidden trainer's name and place can be used again; bringing it back then fails cleanly.
    uniqueIndex('trainers_full_name_lower_key')
      .on(sql`lower(${t.fullName})`)
      .where(sql`${t.deletedAt} is null`),
    uniqueIndex('trainers_country_position_key')
      .on(t.country, t.position)
      .where(sql`${t.deletedAt} is null`),
  ],
);

// The horses shown in public: named in a trainer's list and in a win. Apart from a trainer's own horses in the app, so a trainer removing or renaming theirs never changes a public win (issue #221).
export const contentHorses = content.table(
  'horses',
  {
    id: id(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    bredIn: text('bred_in'),
    version: version(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (t) => [
    check('content_horses_slug_format', sql`${t.slug} ~ ${SLUG}`),
    // R9: the same letters the app allows (Latin, accents but not the times and divide signs, ' . -), at most 30.
    check(
      'content_horses_name_format',
      sql`char_length(${t.name}) between 1 and 30 and ${t.name} = btrim(${t.name}) and ${t.name} ~ '^[A-Za-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u00FF'' .-]+$'`,
    ),
    check(
      'content_horses_bred_in',
      sql`${t.bredIn} in ('AE', 'FR', 'GB', 'IRE', 'USA', 'CHI')`,
    ),
    check('content_horses_version_positive', sql`${t.version} > 0`),
    uniqueIndex('content_horses_name_lower_key')
      .on(sql`lower(${t.name})`)
      .where(sql`${t.deletedAt} is null`),
    uniqueIndex('content_horses_slug_key').on(t.slug),
  ],
);

// Which horses a trainer shows on the Team page, in the owner's order. The "G1 winner" mark is worked out from the wins, never stored.
export const trainerHorses = content.table(
  'trainer_horses',
  {
    trainerId: uuid('trainer_id')
      .notNull()
      .references(() => trainers.id, { onDelete: 'cascade' }),
    horseId: uuid('horse_id')
      .notNull()
      .references(() => contentHorses.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.trainerId, t.horseId] }),
    unique('trainer_horses_trainer_position_key').on(t.trainerId, t.position),
    check('trainer_horses_position_positive', sql`${t.position} > 0`),
    index('trainer_horses_horse_id_idx').on(t.horseId),
  ],
);

// Wins are public facts (R15): every word in English and Arabic (R16), so both columns come together.
export const wins = content.table(
  'wins',
  {
    id: id(),
    slug: text('slug').notNull(),
    horseId: uuid('horse_id')
      .notNull()
      .references(() => contentHorses.id),
    raceDate: date('race_date').notNull(),
    country: text('country').notNull(),
    grade: text('grade'),
    surface: text('surface'),
    // The going as the race record words it ("Good-soft", "Standard").
    goingEn: text('going_en'),
    goingAr: text('going_ar'),
    winningTime: text('winning_time'),
    // The betting odds as the race record gives them ("12/1", "11/10 favourite").
    odds: text('odds'),
    raceNameEn: text('race_name_en').notNull(),
    raceNameAr: text('race_name_ar').notNull(),
    racecourseEn: text('racecourse_en').notNull(),
    racecourseAr: text('racecourse_ar').notNull(),
    categoryEn: text('category_en').notNull(),
    categoryAr: text('category_ar').notNull(),
    // Kept as racing wrote it ("1,200m", "5 furlongs"), so no distance is converted or rounded.
    distanceEn: text('distance_en'),
    distanceAr: text('distance_ar'),
    jockeyEn: text('jockey_en'),
    jockeyAr: text('jockey_ar'),
    // A trainer who is not on the team; the team's trainers of a win are in win_trainers instead.
    otherTrainerEn: text('other_trainer_en'),
    otherTrainerAr: text('other_trainer_ar'),
    marginEn: text('margin_en'),
    marginAr: text('margin_ar'),
    fieldSize: integer('field_size'),
    // The winner's share in dirhams.
    prizeAed: integer('prize_aed'),
    // A race report, or a short note about the win, in both languages.
    reportEn: text('report_en'),
    reportAr: text('report_ar'),
    photoKey: text('photo_key'),
    photoAltEn: text('photo_alt_en'),
    photoAltAr: text('photo_alt_ar'),
    // Where to centre the photo when it is cropped, so the horse stays in view: 0 is the left edge, 100 the right.
    photoFocusX: smallint('photo_focus_x'),
    // A second photo for the race report, when the website has one.
    newsPhotoKey: text('news_photo_key'),
    newsPhotoAltEn: text('news_photo_alt_en'),
    newsPhotoAltAr: text('news_photo_alt_ar'),
    version: version(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
    // Set when the push to phones with no account was sent (or there was none to send); empty means it is still to be sent (decision 0112).
    visitorsPushedAt: timestamp('visitors_pushed_at', { withTimezone: true }),
  },
  (t) => [
    check('wins_slug_format', sql`${t.slug} ~ ${SLUG}`),
    check(
      'wins_country',
      sql`${t.country} in ('uae', 'uk', 'france', 'morocco')`,
    ),
    check('wins_grade', sql`${t.grade} in ('G1', 'G2', 'G3')`),
    check('wins_surface', sql`${t.surface} in ('turf', 'dirt', 'all_weather')`),
    // A winning time as racing writes it: 1:12.90, 1:26.2 or 55.08 (seconds only).
    check(
      'wins_winning_time',
      sql`${t.winningTime} ~ '^([0-9]:)?[0-5]?[0-9]\\.[0-9]{1,2}$'`,
    ),
    check(
      'wins_words_length',
      sql`char_length(${t.raceNameEn}) between 1 and 120 and char_length(${t.raceNameAr}) between 1 and 120
        and char_length(${t.racecourseEn}) between 1 and 80 and char_length(${t.racecourseAr}) between 1 and 80
        and char_length(${t.categoryEn}) between 1 and 80 and char_length(${t.categoryAr}) between 1 and 80
        and char_length(${t.reportEn}) between 1 and 2000 and char_length(${t.reportAr}) between 1 and 2000`,
    ),
    // R16: a distance, a jockey name, a photo description and the other optional words come in both languages or in neither.
    check('wins_distance_both_languages', both(t.distanceEn, t.distanceAr)),
    check('wins_jockey_both_languages', both(t.jockeyEn, t.jockeyAr)),
    check('wins_photo_alt_both_languages', both(t.photoAltEn, t.photoAltAr)),
    check('wins_report_both_languages', both(t.reportEn, t.reportAr)),
    check('wins_margin_both_languages', both(t.marginEn, t.marginAr)),
    check('wins_going_both_languages', both(t.goingEn, t.goingAr)),
    check(
      'wins_other_trainer_both_languages',
      both(t.otherTrainerEn, t.otherTrainerAr),
    ),
    check(
      'wins_news_photo_alt_both_languages',
      both(t.newsPhotoAltEn, t.newsPhotoAltAr),
    ),
    check(
      'wins_extra_words_length',
      sql`char_length(${t.marginEn}) between 1 and 40 and char_length(${t.marginAr}) between 1 and 40
        and char_length(${t.goingEn}) between 1 and 40 and char_length(${t.goingAr}) between 1 and 40
        and char_length(${t.otherTrainerEn}) between 1 and 80 and char_length(${t.otherTrainerAr}) between 1 and 80
        and char_length(${t.photoAltEn}) between 1 and 300 and char_length(${t.photoAltAr}) between 1 and 300
        and char_length(${t.newsPhotoAltEn}) between 1 and 300 and char_length(${t.newsPhotoAltAr}) between 1 and 300`,
    ),
    check('wins_field_size', sql`${t.fieldSize} between 2 and 40`),
    check('wins_prize_aed', sql`${t.prizeAed} between 0 and 2000000000`),
    check(
      'wins_odds',
      sql`char_length(${t.odds}) between 1 and 20 and ${TRIMMED(t.odds)}`,
    ),
    check('wins_race_date', sql`${t.raceDate} >= date '1900-01-01'`),
    check(
      'wins_distance_jockey_length',
      sql`char_length(${t.distanceEn}) between 1 and 40 and char_length(${t.distanceAr}) between 1 and 40
        and char_length(${t.jockeyEn}) between 1 and 80 and char_length(${t.jockeyAr}) between 1 and 80`,
    ),
    // No word starts or ends with a space, so the same text never exists twice.
    check(
      'wins_text_trimmed',
      sql`${TRIMMED(t.raceNameEn)} and ${TRIMMED(t.raceNameAr)} and ${TRIMMED(t.racecourseEn)} and ${TRIMMED(t.racecourseAr)}
        and ${TRIMMED(t.categoryEn)} and ${TRIMMED(t.categoryAr)} and ${TRIMMED(t.distanceEn)} and ${TRIMMED(t.distanceAr)}
        and ${TRIMMED(t.jockeyEn)} and ${TRIMMED(t.jockeyAr)} and ${TRIMMED(t.reportEn)} and ${TRIMMED(t.reportAr)}`,
    ),
    check('wins_photo_focus_x', sql`${t.photoFocusX} between 0 and 100`),
    // A photo always has its description (accessibility).
    check(
      'wins_photo_has_alt',
      sql`${t.photoKey} is null or ${t.photoAltEn} is not null`,
    ),
    check(
      'wins_news_photo_has_alt',
      sql`${t.newsPhotoKey} is null or ${t.newsPhotoAltEn} is not null`,
    ),
    check('wins_photo_key', photoKeyIn('content/wins/', t.photoKey, t.id)),
    check(
      'wins_news_photo_key',
      photoKeyIn('content/wins-news/', t.newsPhotoKey, t.id),
    ),
    check('wins_version_positive', sql`${t.version} > 0`),
    uniqueIndex('wins_slug_key').on(t.slug),
    // The same horse, day and English race name is one win; a hidden win does not count.
    uniqueIndex('wins_duplicate_key')
      .on(t.horseId, t.raceDate, sql`lower(${t.raceNameEn})`)
      .where(sql`${t.deletedAt} is null`),
    index('wins_horse_id_idx').on(t.horseId),
    // The Wins page lists the newest first.
    index('wins_race_date_idx')
      .on(t.raceDate)
      .where(sql`${t.deletedAt} is null`),
    // The few wins whose push to visitors is still to be sent.
    index('wins_unpushed_idx')
      .on(t.createdAt)
      .where(sql`${t.visitorsPushedAt} is null and ${t.deletedAt} is null`),
  ],
);

export const winTrainers = content.table(
  'win_trainers',
  {
    winId: uuid('win_id')
      .notNull()
      .references(() => wins.id, { onDelete: 'cascade' }),
    trainerId: uuid('trainer_id')
      .notNull()
      .references(() => trainers.id),
  },
  (t) => [
    primaryKey({ columns: [t.winId, t.trainerId] }),
    index('win_trainers_trainer_id_idx').on(t.trainerId),
  ],
);

// The headline numbers of the stable (owner's figures). One row only, so there is one set of figures to keep right.
export const stableFacts = content.table(
  'stable_facts',
  {
    // A real id, so an admin record line can point at it; the unique index below allows one row only.
    id: id(),
    horsesTotal: integer('horses_total').notNull(),
    stables: integer('stables').notNull(),
    countries: integer('countries').notNull(),
    // The owner's own count; the list of wins with full records can be shorter.
    winsTotal: integer('wins_total').notNull(),
    uaeWins: integer('uae_wins').notNull(),
    uaeRuns: integer('uae_runs').notNull(),
    uaePlacings: integer('uae_placings').notNull(),
    uaePrizeAed: integer('uae_prize_aed').notNull(),
    franceWins: integer('france_wins').notNull(),
    ukWins: integer('uk_wins').notNull(),
    europePlacings: integer('europe_placings').notNull(),
    // The date the figures are right to, so an old figure can be seen.
    asOf: date('as_of').notNull(),
    version: version(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check(
      'stable_facts_not_negative',
      sql`${t.horsesTotal} >= 0 and ${t.stables} >= 0 and ${t.countries} >= 0 and ${t.winsTotal} >= 0
        and ${t.uaeWins} >= 0 and ${t.uaeRuns} >= 0 and ${t.uaePlacings} >= 0 and ${t.uaePrizeAed} >= 0
        and ${t.franceWins} >= 0 and ${t.ukWins} >= 0 and ${t.europePlacings} >= 0`,
    ),
    check('stable_facts_version_positive', sql`${t.version} > 0`),
    uniqueIndex('stable_facts_single_row_key').on(sql`(true)`),
  ],
);

// The UAE racing calendar: one meeting a day at a racecourse.
export const raceDays = content.table(
  'race_days',
  {
    id: id(),
    raceDate: date('race_date').notNull(),
    venue: text('venue').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      'race_days_venue',
      sql`${t.venue} in ('meydan', 'jebelali', 'abudhabi', 'alain', 'sharjah')`,
    ),
    unique('race_days_date_venue_key').on(t.raceDate, t.venue),
  ],
);

export const raceDayRaces = content.table(
  'race_day_races',
  {
    id: id(),
    raceDayId: uuid('race_day_id')
      .notNull()
      .references(() => raceDays.id, { onDelete: 'cascade' }),
    // The order on our list; the official race number and name are not known for every race.
    position: integer('position').notNull(),
    number: integer('number'),
    name: text('name'),
    breed: text('breed').notNull(),
    raceClass: text('race_class'),
    band: text('band'),
    // Ages are "4 and up" (min_age, and_up) or by hemisphere (northern, southern), never both.
    minAge: integer('min_age'),
    andUp: boolean('and_up'),
    northernAge: integer('northern_age'),
    southernAge: integer('southern_age'),
    metres: integer('metres').notNull(),
    surface: text('surface').notNull(),
    prizeAed: integer('prize_aed'),
  },
  (t) => [
    unique('race_day_races_day_position_key').on(t.raceDayId, t.position),
    unique('race_day_races_day_number_key').on(t.raceDayId, t.number),
    check('race_day_races_position_positive', sql`${t.position} > 0`),
    check('race_day_races_number_positive', sql`${t.number} > 0`),
    check(
      'race_day_races_name_length',
      sql`char_length(${t.name}) between 1 and 120 and ${TRIMMED(t.name)}`,
    ),
    check(
      'race_day_races_breed',
      sql`${t.breed} in ('thoroughbred', 'arabian')`,
    ),
    check(
      'race_day_races_class',
      sql`${t.raceClass} in ('G1', 'G2', 'G3', 'listed', 'maiden', 'conditions', 'handicap')`,
    ),
    // A rating band reads low to high, like 70-90, never 90-70.
    check(
      'race_day_races_band',
      sql`${t.band} ~ '^[0-9]{1,3}-[0-9]{1,3}$' and split_part(${t.band}, '-', 1)::int <= split_part(${t.band}, '-', 2)::int`,
    ),
    check(
      'race_day_races_ages',
      sql`(${t.minAge} is not null and ${t.andUp} is not null and ${t.northernAge} is null and ${t.southernAge} is null)
        or (${t.minAge} is null and ${t.andUp} is null and ${t.northernAge} is not null and ${t.southernAge} is not null)
        or (${t.minAge} is null and ${t.andUp} is null and ${t.northernAge} is null and ${t.southernAge} is null)`,
    ),
    check('race_day_races_metres', sql`${t.metres} between 800 and 7200`),
    check('race_day_races_surface', sql`${t.surface} in ('turf', 'dirt')`),
    check('race_day_races_prize', sql`${t.prizeAed} >= 0`),
  ],
);
