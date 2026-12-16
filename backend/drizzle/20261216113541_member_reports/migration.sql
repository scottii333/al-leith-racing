CREATE TABLE "app"."reports" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"reporter_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"update_id" uuid,
	"comment_id" uuid,
	"profile_id" uuid,
	"reason" text NOT NULL,
	"details" text,
	"state" text DEFAULT 'open' NOT NULL,
	"action" text,
	"closed_by" uuid,
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reports_kind_target" CHECK (case "kind"
        when 'update' then "update_id" is not null and num_nonnulls("comment_id", "profile_id") = 0
        when 'comment' then "comment_id" is not null and num_nonnulls("update_id", "profile_id") = 0
        when 'member' then "profile_id" is not null and num_nonnulls("update_id", "comment_id") = 0
        else false end),
	CONSTRAINT "reports_reason" CHECK ("reason" in ('spam', 'abuse', 'false', 'other')),
	CONSTRAINT "reports_details" CHECK ("details" = btrim("details") and char_length("details") between 1 and 500),
	CONSTRAINT "reports_other_has_details" CHECK ("reason" <> 'other' or "details" is not null),
	CONSTRAINT "reports_state" CHECK (case "state"
        when 'open' then num_nonnulls("action", "closed_by", "closed_at") = 0
        when 'closed' then num_nonnulls("action", "closed_by", "closed_at") = 3
        else false end),
	CONSTRAINT "reports_action" CHECK ("action" in ('remove_content', 'remove_access', 'no_action')),
	CONSTRAINT "reports_not_own_account" CHECK ("reporter_id" is distinct from "profile_id")
);
--> statement-breakpoint
ALTER TABLE "app"."notifications" ADD COLUMN "report_id" uuid;--> statement-breakpoint
CREATE INDEX "notifications_report_id_idx" ON "app"."notifications" ("report_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reports_open_once_key" ON "app"."reports" ("reporter_id","kind",coalesce("update_id", "comment_id", "profile_id")) WHERE "state" = 'open';--> statement-breakpoint
CREATE INDEX "reports_open_idx" ON "app"."reports" ("id") WHERE "state" = 'open';--> statement-breakpoint
CREATE INDEX "reports_reporter_id_idx" ON "app"."reports" ("reporter_id");--> statement-breakpoint
CREATE INDEX "reports_update_id_idx" ON "app"."reports" ("update_id");--> statement-breakpoint
CREATE INDEX "reports_comment_id_idx" ON "app"."reports" ("comment_id");--> statement-breakpoint
CREATE INDEX "reports_profile_id_idx" ON "app"."reports" ("profile_id");--> statement-breakpoint
CREATE INDEX "reports_closed_by_idx" ON "app"."reports" ("closed_by");--> statement-breakpoint
ALTER TABLE "app"."notifications" ADD CONSTRAINT "notifications_report_id_reports_id_fkey" FOREIGN KEY ("report_id") REFERENCES "app"."reports"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "app"."reports" ADD CONSTRAINT "reports_reporter_id_profiles_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "app"."profiles"("id");--> statement-breakpoint
ALTER TABLE "app"."reports" ADD CONSTRAINT "reports_update_id_updates_id_fkey" FOREIGN KEY ("update_id") REFERENCES "app"."updates"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "app"."reports" ADD CONSTRAINT "reports_comment_id_update_comments_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "app"."update_comments"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "app"."reports" ADD CONSTRAINT "reports_profile_id_profiles_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "app"."profiles"("id");--> statement-breakpoint
ALTER TABLE "app"."reports" ADD CONSTRAINT "reports_closed_by_profiles_id_fkey" FOREIGN KEY ("closed_by") REFERENCES "app"."profiles"("id");--> statement-breakpoint
ALTER TABLE "app"."notifications" DROP CONSTRAINT "notifications_kind_target", ADD CONSTRAINT "notifications_kind_target" CHECK (case "kind"
        when 'newPost' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id", "race_entry_id", "report_id") = 0
        when 'postLiked' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id", "race_entry_id", "report_id") = 0
        when 'newComment' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id", "race_entry_id", "report_id") = 0
        when 'horseAdded' then "horse_id" is not null and num_nonnulls("update_id", "win_id", "race_day_id", "race_entry_id", "report_id") = 0
        when 'newWin' then "win_id" is not null and num_nonnulls("update_id", "horse_id", "race_day_id", "race_entry_id", "report_id") = 0
        when 'raceDay' then "race_day_id" is not null and num_nonnulls("update_id", "horse_id", "win_id", "race_entry_id", "report_id") = 0
        when 'raceAdded' then "race_entry_id" is not null and num_nonnulls("update_id", "horse_id", "win_id", "race_day_id", "report_id") = 0
        when 'newReport' then "report_id" is not null and num_nonnulls("update_id", "horse_id", "win_id", "race_day_id", "race_entry_id") = 0
        else false end);