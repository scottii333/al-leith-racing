CREATE TYPE "account_status" AS ENUM('invited', 'active', 'removed');--> statement-breakpoint
CREATE TYPE "role" AS ENUM('user', 'trainer', 'owner', 'system_admin');--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"cognito_id" text NOT NULL UNIQUE,
	"email" text NOT NULL UNIQUE,
	"full_name" text NOT NULL,
	"role" "role" DEFAULT 'user'::"role" NOT NULL,
	"trainer_id" uuid UNIQUE,
	"status" "account_status" DEFAULT 'invited'::"account_status" NOT NULL,
	"photo_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_email_format" CHECK ("email" = lower("email") and char_length("email") <= 254 and "email" ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
	CONSTRAINT "profiles_full_name_length" CHECK (char_length("full_name") between 1 and 80),
	CONSTRAINT "profiles_trainer_link" CHECK (("role" = 'trainer') = ("trainer_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "trainers" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"slug" text NOT NULL UNIQUE,
	"full_name" text NOT NULL,
	"country" text NOT NULL,
	"known_for" text,
	"photo_key" text,
	"team_order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "trainers_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "trainers_full_name_length" CHECK (char_length("full_name") between 1 and 80),
	CONSTRAINT "trainers_country" CHECK ("country" in ('uae', 'uk', 'france')),
	CONSTRAINT "trainers_team_order_positive" CHECK ("team_order" > 0)
);
--> statement-breakpoint
CREATE TABLE "horse_trainers" (
	"horse_id" uuid,
	"trainer_id" uuid,
	CONSTRAINT "horse_trainers_pkey" PRIMARY KEY("horse_id","trainer_id")
);
--> statement-breakpoint
CREATE TABLE "horses" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"slug" text NOT NULL UNIQUE,
	"name" text NOT NULL,
	"bred_in" text,
	"sex" text,
	"foaled_year" integer,
	"colour" text,
	"sire" text,
	"dam" text,
	"photo_key" text,
	"added_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "horses_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "horses_name_format" CHECK (char_length("name") between 1 and 30 and "name" ~ '^[A-Za-z\u00C0-\u00FF'' .-]+$'),
	CONSTRAINT "horses_bred_in" CHECK ("bred_in" in ('AE', 'FR', 'GB', 'IRE', 'USA', 'CHI')),
	CONSTRAINT "horses_sex" CHECK ("sex" in ('colt', 'filly', 'gelding', 'mare', 'horse')),
	CONSTRAINT "horses_foaled_year" CHECK ("foaled_year" >= 1900)
);
--> statement-breakpoint
CREATE TABLE "race_entries" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"horse_id" uuid NOT NULL,
	"trainer_id" uuid NOT NULL,
	"race_name" text NOT NULL,
	"racecourse" text NOT NULL,
	"race_date" date NOT NULL,
	"start_time" time,
	"metres" integer,
	"race_class" text,
	"added_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "race_entries_race_name_length" CHECK (char_length("race_name") between 1 and 120),
	CONSTRAINT "race_entries_racecourse_length" CHECK (char_length("racecourse") between 1 and 80),
	CONSTRAINT "race_entries_metres" CHECK ("metres" between 800 and 7200),
	CONSTRAINT "race_entries_race_class_length" CHECK (char_length("race_class") <= 40)
);
--> statement-breakpoint
CREATE TABLE "update_comments" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"update_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "update_comments_body" CHECK ("body" = btrim("body") and char_length("body") between 1 and 500)
);
--> statement-breakpoint
CREATE TABLE "update_likes" (
	"update_id" uuid,
	"profile_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "update_likes_pkey" PRIMARY KEY("update_id","profile_id")
);
--> statement-breakpoint
CREATE TABLE "update_videos" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"update_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"video_key" text NOT NULL UNIQUE,
	"poster_key" text,
	"seconds" integer,
	"status" text DEFAULT 'uploading' NOT NULL,
	CONSTRAINT "update_videos_update_position_key" UNIQUE("update_id","position"),
	CONSTRAINT "update_videos_position_positive" CHECK ("position" > 0),
	CONSTRAINT "update_videos_seconds_positive" CHECK ("seconds" > 0),
	CONSTRAINT "update_videos_status" CHECK ("status" in ('uploading', 'ready', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "update_views" (
	"update_id" uuid,
	"profile_id" uuid,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "update_views_pkey" PRIMARY KEY("update_id","profile_id")
);
--> statement-breakpoint
CREATE TABLE "updates" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"trainer_id" uuid NOT NULL,
	"horse_id" uuid NOT NULL,
	"posted_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "audit_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"actor_id" uuid NOT NULL,
	"action" text NOT NULL,
	"target_table" text NOT NULL,
	"target_id" uuid NOT NULL,
	"details" jsonb DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audit_log_action" CHECK ("action" in ('invite', 'rename', 'change_role', 'remove', 'hide', 'restore'))
);
--> statement-breakpoint
CREATE INDEX "horse_trainers_trainer_id_idx" ON "horse_trainers" ("trainer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "horses_name_lower_key" ON "horses" (lower("name"));--> statement-breakpoint
CREATE INDEX "horses_added_by_idx" ON "horses" ("added_by");--> statement-breakpoint
CREATE INDEX "race_entries_horse_trainer_idx" ON "race_entries" ("horse_id","trainer_id");--> statement-breakpoint
CREATE INDEX "race_entries_upcoming_idx" ON "race_entries" ("race_date") WHERE "deleted_at" is null;--> statement-breakpoint
CREATE INDEX "race_entries_trainer_upcoming_idx" ON "race_entries" ("trainer_id","race_date") WHERE "deleted_at" is null;--> statement-breakpoint
CREATE INDEX "race_entries_added_by_idx" ON "race_entries" ("added_by");--> statement-breakpoint
CREATE INDEX "update_comments_update_idx" ON "update_comments" ("update_id","id") WHERE "deleted_at" is null;--> statement-breakpoint
CREATE INDEX "update_comments_profile_id_idx" ON "update_comments" ("profile_id");--> statement-breakpoint
CREATE INDEX "update_likes_profile_id_idx" ON "update_likes" ("profile_id");--> statement-breakpoint
CREATE INDEX "update_views_profile_id_idx" ON "update_views" ("profile_id");--> statement-breakpoint
CREATE INDEX "updates_feed_idx" ON "updates" ("id") WHERE "deleted_at" is null;--> statement-breakpoint
CREATE INDEX "updates_trainer_feed_idx" ON "updates" ("trainer_id","id") WHERE "deleted_at" is null;--> statement-breakpoint
CREATE INDEX "updates_horse_trainer_idx" ON "updates" ("horse_id","trainer_id");--> statement-breakpoint
CREATE INDEX "updates_posted_by_idx" ON "updates" ("posted_by");--> statement-breakpoint
CREATE INDEX "audit_log_actor_id_idx" ON "audit_log" ("actor_id");--> statement-breakpoint
CREATE INDEX "audit_log_target_idx" ON "audit_log" ("target_table","target_id");--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_trainer_id_trainers_id_fkey" FOREIGN KEY ("trainer_id") REFERENCES "trainers"("id");--> statement-breakpoint
ALTER TABLE "horse_trainers" ADD CONSTRAINT "horse_trainers_horse_id_horses_id_fkey" FOREIGN KEY ("horse_id") REFERENCES "horses"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "horse_trainers" ADD CONSTRAINT "horse_trainers_trainer_id_trainers_id_fkey" FOREIGN KEY ("trainer_id") REFERENCES "trainers"("id");--> statement-breakpoint
ALTER TABLE "horses" ADD CONSTRAINT "horses_added_by_profiles_id_fkey" FOREIGN KEY ("added_by") REFERENCES "profiles"("id");--> statement-breakpoint
ALTER TABLE "race_entries" ADD CONSTRAINT "race_entries_added_by_profiles_id_fkey" FOREIGN KEY ("added_by") REFERENCES "profiles"("id");--> statement-breakpoint
ALTER TABLE "race_entries" ADD CONSTRAINT "race_entries_horse_trainer_fkey" FOREIGN KEY ("horse_id","trainer_id") REFERENCES "horse_trainers"("horse_id","trainer_id");--> statement-breakpoint
ALTER TABLE "update_comments" ADD CONSTRAINT "update_comments_update_id_updates_id_fkey" FOREIGN KEY ("update_id") REFERENCES "updates"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "update_comments" ADD CONSTRAINT "update_comments_profile_id_profiles_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id");--> statement-breakpoint
ALTER TABLE "update_likes" ADD CONSTRAINT "update_likes_update_id_updates_id_fkey" FOREIGN KEY ("update_id") REFERENCES "updates"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "update_likes" ADD CONSTRAINT "update_likes_profile_id_profiles_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id");--> statement-breakpoint
ALTER TABLE "update_videos" ADD CONSTRAINT "update_videos_update_id_updates_id_fkey" FOREIGN KEY ("update_id") REFERENCES "updates"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "update_views" ADD CONSTRAINT "update_views_update_id_updates_id_fkey" FOREIGN KEY ("update_id") REFERENCES "updates"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "update_views" ADD CONSTRAINT "update_views_profile_id_profiles_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id");--> statement-breakpoint
ALTER TABLE "updates" ADD CONSTRAINT "updates_posted_by_profiles_id_fkey" FOREIGN KEY ("posted_by") REFERENCES "profiles"("id");--> statement-breakpoint
ALTER TABLE "updates" ADD CONSTRAINT "updates_horse_trainer_fkey" FOREIGN KEY ("horse_id","trainer_id") REFERENCES "horse_trainers"("horse_id","trainer_id");--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_profiles_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "profiles"("id");