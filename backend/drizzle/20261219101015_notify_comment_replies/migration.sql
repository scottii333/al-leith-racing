ALTER TABLE "app"."notifications" DROP CONSTRAINT "notifications_kind_target", ADD CONSTRAINT "notifications_kind_target" CHECK (case "kind"
        when 'newPost' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id", "race_entry_id", "report_id") = 0
        when 'postLiked' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id", "race_entry_id", "report_id") = 0
        when 'newComment' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id", "race_entry_id", "report_id") = 0
        when 'newReply' then "update_id" is not null and num_nonnulls("horse_id", "win_id", "race_day_id", "race_entry_id", "report_id") = 0
        when 'horseAdded' then "horse_id" is not null and num_nonnulls("update_id", "win_id", "race_day_id", "race_entry_id", "report_id") = 0
        when 'newWin' then "win_id" is not null and num_nonnulls("update_id", "horse_id", "race_day_id", "race_entry_id", "report_id") = 0
        when 'raceDay' then "race_day_id" is not null and num_nonnulls("update_id", "horse_id", "win_id", "race_entry_id", "report_id") = 0
        when 'raceAdded' then "race_entry_id" is not null and num_nonnulls("update_id", "horse_id", "win_id", "race_day_id", "report_id") = 0
        when 'newReport' then "report_id" is not null and num_nonnulls("update_id", "horse_id", "win_id", "race_day_id", "race_entry_id") = 0
        else false end);