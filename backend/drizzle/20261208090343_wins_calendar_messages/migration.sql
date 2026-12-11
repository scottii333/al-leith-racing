CREATE TABLE "race_day_races" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"race_day_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"number" integer,
	"name" text,
	"breed" text NOT NULL,
	"race_class" text,
	"band" text,
	"min_age" integer,
	"and_up" boolean,
	"northern_age" integer,
	"southern_age" integer,
	"metres" integer NOT NULL,
	"surface" text NOT NULL,
	"prize_aed" integer,
	CONSTRAINT "race_day_races_day_position_key" UNIQUE("race_day_id","position"),
	CONSTRAINT "race_day_races_day_number_key" UNIQUE("race_day_id","number"),
	CONSTRAINT "race_day_races_position_positive" CHECK ("position" > 0),
	CONSTRAINT "race_day_races_number_positive" CHECK ("number" > 0),
	CONSTRAINT "race_day_races_name_length" CHECK (char_length("name") between 1 and 120),
	CONSTRAINT "race_day_races_breed" CHECK ("breed" in ('thoroughbred', 'arabian')),
	CONSTRAINT "race_day_races_class" CHECK ("race_class" in ('G1', 'G2', 'G3', 'listed', 'maiden', 'conditions', 'handicap')),
	CONSTRAINT "race_day_races_band" CHECK ("band" ~ '^[0-9]{1,3}-[0-9]{1,3}$'),
	CONSTRAINT "race_day_races_ages" CHECK (("min_age" is not null and "and_up" is not null and "northern_age" is null and "southern_age" is null)
        or ("min_age" is null and "and_up" is null and "northern_age" is not null and "southern_age" is not null)
        or ("min_age" is null and "and_up" is null and "northern_age" is null and "southern_age" is null)),
	CONSTRAINT "race_day_races_metres" CHECK ("metres" between 800 and 7200),
	CONSTRAINT "race_day_races_surface" CHECK ("surface" in ('turf', 'dirt')),
	CONSTRAINT "race_day_races_prize" CHECK ("prize_aed" >= 0)
);
--> statement-breakpoint
CREATE TABLE "race_days" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"race_date" date NOT NULL,
	"venue" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "race_days_date_venue_key" UNIQUE("race_date","venue"),
	CONSTRAINT "race_days_venue" CHECK ("venue" in ('meydan', 'jebelali', 'abudhabi', 'alain', 'sharjah'))
);
--> statement-breakpoint
CREATE TABLE "win_trainers" (
	"win_id" uuid,
	"trainer_id" uuid,
	CONSTRAINT "win_trainers_pkey" PRIMARY KEY("win_id","trainer_id")
);
--> statement-breakpoint
CREATE TABLE "wins" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"slug" text NOT NULL UNIQUE,
	"horse_id" uuid NOT NULL,
	"race_date" date NOT NULL,
	"country" text NOT NULL,
	"grade" text,
	"surface" text,
	"winning_time" text,
	"race_name_en" text NOT NULL,
	"race_name_ar" text NOT NULL,
	"racecourse_en" text NOT NULL,
	"racecourse_ar" text NOT NULL,
	"category_en" text NOT NULL,
	"category_ar" text NOT NULL,
	"distance_en" text,
	"distance_ar" text,
	"jockey_en" text,
	"jockey_ar" text,
	"report_en" text NOT NULL,
	"report_ar" text NOT NULL,
	"photo_key" text,
	"photo_alt_en" text,
	"photo_alt_ar" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "wins_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "wins_country" CHECK ("country" in ('uae', 'uk', 'france', 'morocco')),
	CONSTRAINT "wins_grade" CHECK ("grade" in ('G1', 'G2', 'G3')),
	CONSTRAINT "wins_surface" CHECK ("surface" in ('turf', 'dirt', 'all_weather')),
	CONSTRAINT "wins_winning_time" CHECK ("winning_time" ~ '^([0-9]:)?[0-5]?[0-9]\.[0-9]{1,2}$'),
	CONSTRAINT "wins_words_length" CHECK (char_length("race_name_en") between 1 and 120 and char_length("race_name_ar") between 1 and 120
        and char_length("racecourse_en") between 1 and 80 and char_length("racecourse_ar") between 1 and 80
        and char_length("category_en") between 1 and 80 and char_length("category_ar") between 1 and 80
        and char_length("report_en") between 1 and 2000 and char_length("report_ar") between 1 and 2000),
	CONSTRAINT "wins_distance_both_languages" CHECK (("distance_en" is null) = ("distance_ar" is null)),
	CONSTRAINT "wins_jockey_both_languages" CHECK (("jockey_en" is null) = ("jockey_ar" is null)),
	CONSTRAINT "wins_photo_alt_both_languages" CHECK (("photo_alt_en" is null) = ("photo_alt_ar" is null))
);
--> statement-breakpoint
CREATE TABLE "devices" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"profile_id" uuid,
	"platform" text NOT NULL,
	"push_token" text NOT NULL UNIQUE,
	"sns_endpoint" text,
	"language" text DEFAULT 'en' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "devices_platform" CHECK ("platform" in ('ios', 'android')),
	CONSTRAINT "devices_push_token_length" CHECK (char_length("push_token") between 1 and 4096),
	CONSTRAINT "devices_language" CHECK ("language" in ('en', 'ar'))
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"profile_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"actor_id" uuid,
	"update_id" uuid,
	"horse_id" uuid,
	"win_id" uuid,
	"race_day_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone,
	CONSTRAINT "notifications_kind_target" CHECK (case "kind"
        when 'newPost' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id") = 0
        when 'postLiked' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id") = 0
        when 'newComment' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id") = 0
        when 'horseAdded' then "horse_id" is not null and num_nonnulls("update_id", "win_id", "race_day_id") = 0
        when 'newWin' then "win_id" is not null and num_nonnulls("update_id", "horse_id", "race_day_id") = 0
        when 'raceDay' then "race_day_id" is not null and num_nonnulls("update_id", "horse_id", "win_id") = 0
        else false end),
	CONSTRAINT "notifications_not_own_action" CHECK ("actor_id" is distinct from "profile_id")
);
--> statement-breakpoint
CREATE INDEX "win_trainers_trainer_id_idx" ON "win_trainers" ("trainer_id");--> statement-breakpoint
CREATE INDEX "wins_horse_id_idx" ON "wins" ("horse_id");--> statement-breakpoint
CREATE INDEX "wins_race_date_idx" ON "wins" ("race_date") WHERE "deleted_at" is null;--> statement-breakpoint
CREATE INDEX "devices_profile_id_idx" ON "devices" ("profile_id");--> statement-breakpoint
CREATE INDEX "notifications_profile_idx" ON "notifications" ("profile_id","id");--> statement-breakpoint
CREATE INDEX "notifications_unread_idx" ON "notifications" ("profile_id") WHERE "read_at" is null;--> statement-breakpoint
CREATE INDEX "notifications_actor_id_idx" ON "notifications" ("actor_id");--> statement-breakpoint
CREATE INDEX "notifications_update_id_idx" ON "notifications" ("update_id");--> statement-breakpoint
CREATE INDEX "notifications_horse_id_idx" ON "notifications" ("horse_id");--> statement-breakpoint
CREATE INDEX "notifications_win_id_idx" ON "notifications" ("win_id");--> statement-breakpoint
CREATE INDEX "notifications_race_day_id_idx" ON "notifications" ("race_day_id");--> statement-breakpoint
ALTER TABLE "race_day_races" ADD CONSTRAINT "race_day_races_race_day_id_race_days_id_fkey" FOREIGN KEY ("race_day_id") REFERENCES "race_days"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "win_trainers" ADD CONSTRAINT "win_trainers_win_id_wins_id_fkey" FOREIGN KEY ("win_id") REFERENCES "wins"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "win_trainers" ADD CONSTRAINT "win_trainers_trainer_id_trainers_id_fkey" FOREIGN KEY ("trainer_id") REFERENCES "trainers"("id");--> statement-breakpoint
ALTER TABLE "wins" ADD CONSTRAINT "wins_horse_id_horses_id_fkey" FOREIGN KEY ("horse_id") REFERENCES "horses"("id");--> statement-breakpoint
ALTER TABLE "devices" ADD CONSTRAINT "devices_profile_id_profiles_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id");--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_profile_id_profiles_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id");--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_actor_id_profiles_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "profiles"("id");--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_update_id_updates_id_fkey" FOREIGN KEY ("update_id") REFERENCES "updates"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_horse_id_horses_id_fkey" FOREIGN KEY ("horse_id") REFERENCES "horses"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_win_id_wins_id_fkey" FOREIGN KEY ("win_id") REFERENCES "wins"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_race_day_id_race_days_id_fkey" FOREIGN KEY ("race_day_id") REFERENCES "race_days"("id") ON DELETE CASCADE;