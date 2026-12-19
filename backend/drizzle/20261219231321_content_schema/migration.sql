-- Decisions 0063 and 0092: the public content gets its own schema, apart from the app's people. Written by hand, since Drizzle Kit would stop to ask about every moved table.
CREATE SCHEMA "content";
--> statement-breakpoint
ALTER TABLE "trainers" SET SCHEMA "content";
--> statement-breakpoint
ALTER TABLE "wins" SET SCHEMA "content";
--> statement-breakpoint
ALTER TABLE "win_trainers" SET SCHEMA "content";
--> statement-breakpoint
ALTER TABLE "race_days" SET SCHEMA "content";
--> statement-breakpoint
ALTER TABLE "race_day_races" SET SCHEMA "content";
--> statement-breakpoint
-- Every change moves `version` and `updated_at`, so a save can say "only if still version N" and never overwrite another edit. The clock at the change, not at the start of the transaction, keeps the public answer's unchanged-check right.
CREATE FUNCTION "content"."touch_row"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.version := OLD.version + 1;
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$$;
--> statement-breakpoint
-- Trainers on the Team page: Arabic name, bio, photo, order inside the country, and hiding.
ALTER TABLE "content"."trainers" ADD COLUMN "full_name_ar" text;
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD COLUMN "bio_en" text;
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD COLUMN "bio_ar" text;
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD COLUMN "photo_alt_en" text;
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD COLUMN "photo_alt_ar" text;
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD COLUMN "deleted_at" timestamp with time zone;
--> statement-breakpoint
-- A row already there gets its English name as the Arabic one until the admin (or the content seed with --overwrite) writes the real spelling.
UPDATE "content"."trainers" SET "full_name_ar" = "full_name";
--> statement-breakpoint
ALTER TABLE "content"."trainers" ALTER COLUMN "full_name_ar" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "content"."trainers" RENAME COLUMN "team_order" TO "position";
--> statement-breakpoint
ALTER TABLE "content"."trainers" RENAME CONSTRAINT "trainers_team_order_positive" TO "trainers_position_positive";
--> statement-breakpoint
-- The order was across the whole team; it is now inside each country, from 1 without gaps.
UPDATE "content"."trainers" t SET "position" = n.rank
  FROM (SELECT "id", row_number() OVER (PARTITION BY "country" ORDER BY "position", "id") AS rank FROM "content"."trainers") n
  WHERE t."id" = n."id";
--> statement-breakpoint
ALTER TABLE "content"."trainers" DROP CONSTRAINT "trainers_slug_key";
--> statement-breakpoint
ALTER TABLE "content"."trainers" DROP CONSTRAINT "trainers_full_name_length";
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD CONSTRAINT "trainers_full_name_length" CHECK (char_length("full_name") between 2 and 80);
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD CONSTRAINT "trainers_full_name_ar_length" CHECK (char_length("full_name_ar") between 2 and 80);
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD CONSTRAINT "trainers_known_for" CHECK (char_length("known_for") between 1 and 30 and "known_for" = btrim("known_for"));
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD CONSTRAINT "trainers_bio_both_languages" CHECK (("bio_en" is null) = ("bio_ar" is null));
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD CONSTRAINT "trainers_bio_length" CHECK (char_length("bio_en") between 1 and 240 and char_length("bio_ar") between 1 and 240);
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD CONSTRAINT "trainers_photo_alt_both_languages" CHECK (("photo_alt_en" is null) = ("photo_alt_ar" is null));
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD CONSTRAINT "trainers_photo_alt_length" CHECK (char_length("photo_alt_en") between 1 and 300 and char_length("photo_alt_ar") between 1 and 300);
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD CONSTRAINT "trainers_photo_has_alt" CHECK ("photo_key" is null or "photo_alt_en" is not null);
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD CONSTRAINT "trainers_photo_key" CHECK (starts_with("photo_key", 'content/trainers/' || "id"::text || '/') and "photo_key" ~ '\.(jpg|png|heic)$' and char_length("photo_key") <= 200);
--> statement-breakpoint
ALTER TABLE "content"."trainers" ADD CONSTRAINT "trainers_version_positive" CHECK ("version" > 0);
--> statement-breakpoint
CREATE UNIQUE INDEX "trainers_slug_key" ON "content"."trainers" ("slug");
--> statement-breakpoint
CREATE UNIQUE INDEX "trainers_full_name_lower_key" ON "content"."trainers" (lower("full_name")) WHERE "deleted_at" is null;
--> statement-breakpoint
CREATE UNIQUE INDEX "trainers_country_position_key" ON "content"."trainers" ("country", "position") WHERE "deleted_at" is null;
--> statement-breakpoint
CREATE TRIGGER "trainers_touch" BEFORE UPDATE ON "content"."trainers" FOR EACH ROW EXECUTE FUNCTION "content"."touch_row"();
--> statement-breakpoint
-- The horses shown in public, apart from a trainer's own horses in the app.
CREATE TABLE "content"."horses" (
  "id" uuid PRIMARY KEY DEFAULT uuidv7(),
  "slug" text NOT NULL,
  "name" text NOT NULL,
  "bred_in" text,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone,
  CONSTRAINT "content_horses_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT "content_horses_name_format" CHECK (char_length("name") between 1 and 30 and "name" ~ '^[A-Za-z\u00C0-\u00FF'' .-]+$'),
  CONSTRAINT "content_horses_bred_in" CHECK ("bred_in" in ('AE', 'FR', 'GB', 'IRE', 'USA', 'CHI')),
  CONSTRAINT "content_horses_version_positive" CHECK ("version" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "content_horses_name_lower_key" ON "content"."horses" (lower("name")) WHERE "deleted_at" is null;
--> statement-breakpoint
CREATE UNIQUE INDEX "content_horses_slug_key" ON "content"."horses" ("slug");
--> statement-breakpoint
CREATE TRIGGER "horses_touch" BEFORE UPDATE ON "content"."horses" FOR EACH ROW EXECUTE FUNCTION "content"."touch_row"();
--> statement-breakpoint
-- Wins already point at a trainer's horse in the app: each such horse gets a public copy with the same id, so every win stays valid. A link already taken gets a number.
INSERT INTO "content"."horses" ("id", "slug", "name", "bred_in")
  SELECT h."id",
         CASE WHEN row_number() OVER (PARTITION BY h."slug" ORDER BY h."id") = 1 THEN h."slug"
              ELSE h."slug" || '-' || row_number() OVER (PARTITION BY h."slug" ORDER BY h."id") END,
         h."name", h."bred_in"
    FROM "app"."horses" h
   WHERE h."id" IN (SELECT "horse_id" FROM "content"."wins");
--> statement-breakpoint
ALTER TABLE "content"."wins" DROP CONSTRAINT "wins_horse_id_horses_id_fkey";
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_horse_id_horses_id_fkey" FOREIGN KEY ("horse_id") REFERENCES "content"."horses"("id");
--> statement-breakpoint
CREATE TABLE "content"."trainer_horses" (
  "trainer_id" uuid NOT NULL REFERENCES "content"."trainers"("id") ON DELETE CASCADE,
  "horse_id" uuid NOT NULL REFERENCES "content"."horses"("id") ON DELETE CASCADE,
  "position" integer NOT NULL,
  CONSTRAINT "trainer_horses_pkey" PRIMARY KEY ("trainer_id", "horse_id"),
  CONSTRAINT "trainer_horses_trainer_position_key" UNIQUE ("trainer_id", "position"),
  CONSTRAINT "trainer_horses_position_positive" CHECK ("position" > 0)
);
--> statement-breakpoint
CREATE INDEX "trainer_horses_horse_id_idx" ON "content"."trainer_horses" ("horse_id");
--> statement-breakpoint
-- Wins: the going, the figures, a second photo, and the version for conflict checks.
ALTER TABLE "content"."wins" ADD COLUMN "going_en" text;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "going_ar" text;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "other_trainer_en" text;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "other_trainer_ar" text;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "margin_en" text;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "margin_ar" text;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "field_size" integer;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "prize_aed" integer;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "photo_focus_x" smallint;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "news_photo_key" text;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "news_photo_alt_en" text;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "news_photo_alt_ar" text;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
--> statement-breakpoint
-- Some wins have no report to give (the race record has none), so it comes in both languages or in neither; the admin's form still asks for it.
ALTER TABLE "content"."wins" ALTER COLUMN "report_en" DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE "content"."wins" ALTER COLUMN "report_ar" DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE "content"."wins" DROP CONSTRAINT "wins_slug_key";
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_report_both_languages" CHECK (("report_en" is null) = ("report_ar" is null));
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_margin_both_languages" CHECK (("margin_en" is null) = ("margin_ar" is null));
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_going_both_languages" CHECK (("going_en" is null) = ("going_ar" is null));
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_other_trainer_both_languages" CHECK (("other_trainer_en" is null) = ("other_trainer_ar" is null));
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_news_photo_alt_both_languages" CHECK (("news_photo_alt_en" is null) = ("news_photo_alt_ar" is null));
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_extra_words_length" CHECK (
  char_length("margin_en") between 1 and 40 and char_length("margin_ar") between 1 and 40
  and char_length("going_en") between 1 and 40 and char_length("going_ar") between 1 and 40
  and char_length("other_trainer_en") between 1 and 80 and char_length("other_trainer_ar") between 1 and 80
  and char_length("photo_alt_en") between 1 and 300 and char_length("photo_alt_ar") between 1 and 300
  and char_length("news_photo_alt_en") between 1 and 300 and char_length("news_photo_alt_ar") between 1 and 300);
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_field_size" CHECK ("field_size" between 2 and 40);
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_prize_aed" CHECK ("prize_aed" >= 0);
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_photo_focus_x" CHECK ("photo_focus_x" between 0 and 100);
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_photo_has_alt" CHECK ("photo_key" is null or "photo_alt_en" is not null);
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_news_photo_has_alt" CHECK ("news_photo_key" is null or "news_photo_alt_en" is not null);
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_photo_key" CHECK (starts_with("photo_key", 'content/wins/' || "id"::text || '/') and "photo_key" ~ '\.(jpg|png|heic)$' and char_length("photo_key") <= 200);
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_news_photo_key" CHECK (starts_with("news_photo_key", 'content/wins-news/' || "id"::text || '/') and "news_photo_key" ~ '\.(jpg|png|heic)$' and char_length("news_photo_key") <= 200);
--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_version_positive" CHECK ("version" > 0);
--> statement-breakpoint
CREATE UNIQUE INDEX "wins_slug_key" ON "content"."wins" ("slug");
--> statement-breakpoint
CREATE TRIGGER "wins_touch" BEFORE UPDATE ON "content"."wins" FOR EACH ROW EXECUTE FUNCTION "content"."touch_row"();
--> statement-breakpoint
-- The stable's headline figures: one row, with a real id so the admin record can point at it.
CREATE TABLE "content"."stable_facts" (
  "id" uuid PRIMARY KEY DEFAULT uuidv7(),
  "horses_total" integer NOT NULL,
  "stables" integer NOT NULL,
  "countries" integer NOT NULL,
  "wins_total" integer NOT NULL,
  "uae_wins" integer NOT NULL,
  "uae_runs" integer NOT NULL,
  "uae_placings" integer NOT NULL,
  "uae_prize_aed" integer NOT NULL,
  "france_wins" integer NOT NULL,
  "uk_wins" integer NOT NULL,
  "europe_placings" integer NOT NULL,
  "as_of" date NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "stable_facts_not_negative" CHECK ("horses_total" >= 0 and "stables" >= 0 and "countries" >= 0 and "wins_total" >= 0
    and "uae_wins" >= 0 and "uae_runs" >= 0 and "uae_placings" >= 0 and "uae_prize_aed" >= 0
    and "france_wins" >= 0 and "uk_wins" >= 0 and "europe_placings" >= 0),
  CONSTRAINT "stable_facts_version_positive" CHECK ("version" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "stable_facts_single_row_key" ON "content"."stable_facts" ((true));
--> statement-breakpoint
CREATE TRIGGER "stable_facts_touch" BEFORE UPDATE ON "content"."stable_facts" FOR EACH ROW EXECUTE FUNCTION "content"."touch_row"();
--> statement-breakpoint
-- The admin record learns what content changes are called.
ALTER TABLE "app"."audit_log" DROP CONSTRAINT "audit_log_action", ADD CONSTRAINT "audit_log_action" CHECK ("action" in ('invite', 'rename', 'change_role', 'remove', 'hide', 'restore', 'close_report', 'create', 'update', 'reorder'));
