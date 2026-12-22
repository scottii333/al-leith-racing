ALTER TABLE "content"."wins" ADD COLUMN "visitors_pushed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "app"."notifications" ADD COLUMN "push_sent_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "wins_unpushed_idx" ON "content"."wins" ("created_at") WHERE "visitors_pushed_at" is null and "deleted_at" is null;--> statement-breakpoint
CREATE INDEX "notifications_unpushed_idx" ON "app"."notifications" ("created_at") WHERE "push_sent_at" is null;--> statement-breakpoint
-- Marking a win as pushed is not an edit: it must not move `version`, or an admin who is editing it would get a conflict.
DROP TRIGGER "wins_touch" ON "content"."wins";--> statement-breakpoint
CREATE TRIGGER "wins_touch" BEFORE UPDATE ON "content"."wins" FOR EACH ROW WHEN (OLD."visitors_pushed_at" IS NOT DISTINCT FROM NEW."visitors_pushed_at") EXECUTE FUNCTION "content"."touch_row"();--> statement-breakpoint
-- Everything that exists today counts as already pushed, so switching push on never sends old news.
UPDATE "app"."notifications" SET "push_sent_at" = now() WHERE "push_sent_at" IS NULL;--> statement-breakpoint
UPDATE "content"."wins" SET "visitors_pushed_at" = now() WHERE "visitors_pushed_at" IS NULL;
