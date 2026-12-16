ALTER TABLE "app"."notifications" ADD COLUMN "race_entry_id" uuid;--> statement-breakpoint
CREATE INDEX "notifications_race_entry_id_idx" ON "app"."notifications" ("race_entry_id");--> statement-breakpoint
ALTER TABLE "app"."notifications" ADD CONSTRAINT "notifications_race_entry_id_race_entries_id_fkey" FOREIGN KEY ("race_entry_id") REFERENCES "app"."race_entries"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "app"."notifications" DROP CONSTRAINT "notifications_kind_target", ADD CONSTRAINT "notifications_kind_target" CHECK (case "kind"
        when 'newPost' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id", "race_entry_id") = 0
        when 'postLiked' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id", "race_entry_id") = 0
        when 'newComment' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id", "race_entry_id") = 0
        when 'horseAdded' then "horse_id" is not null and num_nonnulls("update_id", "win_id", "race_day_id", "race_entry_id") = 0
        when 'newWin' then "win_id" is not null and num_nonnulls("update_id", "horse_id", "race_day_id", "race_entry_id") = 0
        when 'raceDay' then "race_day_id" is not null and num_nonnulls("update_id", "horse_id", "win_id", "race_entry_id") = 0
        when 'raceAdded' then "race_entry_id" is not null and num_nonnulls("update_id", "horse_id", "win_id", "race_day_id") = 0
        else false end);