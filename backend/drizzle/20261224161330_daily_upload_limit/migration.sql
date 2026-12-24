CREATE TABLE "app"."daily_uploads" (
	"profile_id" uuid PRIMARY KEY,
	"day" date NOT NULL,
	"files" integer NOT NULL,
	"bytes" bigint NOT NULL,
	CONSTRAINT "daily_uploads_files" CHECK ("files" between 1 and 200),
	CONSTRAINT "daily_uploads_bytes" CHECK ("bytes" between 1 and 5368709120)
);
--> statement-breakpoint
ALTER TABLE "app"."daily_uploads" ADD CONSTRAINT "daily_uploads_profile_id_profiles_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "app"."profiles"("id");