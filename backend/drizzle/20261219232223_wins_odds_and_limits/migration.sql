-- Decision 0092, slice B5: the optional betting odds of a win, and the limits the public wins need at the last layer (V03, V13, V14).
ALTER TABLE "content"."wins" ADD COLUMN "odds" text;--> statement-breakpoint
CREATE UNIQUE INDEX "wins_duplicate_key" ON "content"."wins" ("horse_id","race_date",lower("race_name_en")) WHERE "deleted_at" is null;--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_odds" CHECK (char_length("odds") between 1 and 20 and "odds" = btrim("odds"));--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_race_date_from" CHECK ("race_date" >= date '2000-01-01');--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_distance_jockey_length" CHECK (char_length("distance_en") between 1 and 40 and char_length("distance_ar") between 1 and 40
        and char_length("jockey_en") between 1 and 80 and char_length("jockey_ar") between 1 and 80);--> statement-breakpoint
ALTER TABLE "content"."wins" ADD CONSTRAINT "wins_text_trimmed" CHECK ("race_name_en" = btrim("race_name_en") and "race_name_ar" = btrim("race_name_ar") and "racecourse_en" = btrim("racecourse_en") and "racecourse_ar" = btrim("racecourse_ar")
        and "category_en" = btrim("category_en") and "category_ar" = btrim("category_ar") and "distance_en" = btrim("distance_en") and "distance_ar" = btrim("distance_ar")
        and "jockey_en" = btrim("jockey_en") and "jockey_ar" = btrim("jockey_ar") and "report_en" = btrim("report_en") and "report_ar" = btrim("report_ar"));--> statement-breakpoint
ALTER TABLE "content"."wins" DROP CONSTRAINT "wins_prize_aed", ADD CONSTRAINT "wins_prize_aed" CHECK ("prize_aed" between 0 and 2000000000);