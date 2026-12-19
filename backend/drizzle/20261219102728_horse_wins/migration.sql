CREATE TABLE "app"."horse_wins" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"horse_id" uuid NOT NULL,
	"added_by" uuid NOT NULL,
	"race_name" text NOT NULL,
	"racecourse" text NOT NULL,
	"country" text NOT NULL,
	"race_date" date NOT NULL,
	"level" text,
	"jockey" text,
	"metres" integer,
	"winning_time" text,
	"margin" text,
	"odds" text,
	"field_size" integer,
	"surface" text,
	"prize" text,
	"report" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "horse_wins_race_name" CHECK (char_length("race_name") between 1 and 120 and "race_name" = btrim("race_name")),
	CONSTRAINT "horse_wins_racecourse" CHECK (char_length("racecourse") between 1 and 80 and "racecourse" = btrim("racecourse")),
	CONSTRAINT "horse_wins_country" CHECK ("country" in ('AE', 'FR', 'GB', 'IRE', 'USA', 'CHI')),
	CONSTRAINT "horse_wins_race_date" CHECK ("race_date" >= date '1900-01-01'),
	CONSTRAINT "horse_wins_level" CHECK ("level" in ('G1', 'G2', 'G3', 'listed', 'maiden', 'conditions', 'handicap')),
	CONSTRAINT "horse_wins_jockey" CHECK (char_length("jockey") between 1 and 80 and "jockey" = btrim("jockey")),
	CONSTRAINT "horse_wins_metres" CHECK ("metres" between 800 and 7200),
	CONSTRAINT "horse_wins_winning_time" CHECK ("winning_time" ~ '^([0-9]:)?[0-5]?[0-9]\.[0-9]{1,2}$'),
	CONSTRAINT "horse_wins_margin" CHECK (char_length("margin") between 1 and 40 and "margin" = btrim("margin")),
	CONSTRAINT "horse_wins_odds" CHECK ("odds" ~ '^[0-9]{1,3}/[0-9]{1,3}$'),
	CONSTRAINT "horse_wins_field_size" CHECK ("field_size" between 2 and 40),
	CONSTRAINT "horse_wins_surface" CHECK ("surface" in ('turf', 'dirt', 'all_weather')),
	CONSTRAINT "horse_wins_prize" CHECK (char_length("prize") between 1 and 40 and "prize" = btrim("prize")),
	CONSTRAINT "horse_wins_report" CHECK (char_length("report") between 1 and 2000 and "report" = btrim("report"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "horse_wins_same_race_key" ON "app"."horse_wins" ("horse_id","race_date",lower("race_name")) WHERE "deleted_at" is null;--> statement-breakpoint
CREATE INDEX "horse_wins_record_idx" ON "app"."horse_wins" ("horse_id","race_date","id") WHERE "deleted_at" is null;--> statement-breakpoint
CREATE INDEX "horse_wins_added_by_idx" ON "app"."horse_wins" ("added_by");--> statement-breakpoint
ALTER TABLE "app"."horse_wins" ADD CONSTRAINT "horse_wins_horse_id_horses_id_fkey" FOREIGN KEY ("horse_id") REFERENCES "app"."horses"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "app"."horse_wins" ADD CONSTRAINT "horse_wins_added_by_profiles_id_fkey" FOREIGN KEY ("added_by") REFERENCES "app"."profiles"("id");