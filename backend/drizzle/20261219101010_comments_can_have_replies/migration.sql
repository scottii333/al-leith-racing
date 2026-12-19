ALTER TABLE "app"."update_comments" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."update_comments" ADD COLUMN "is_reply" boolean GENERATED ALWAYS AS (parent_id is not null) STORED;--> statement-breakpoint
ALTER TABLE "app"."update_comments" ADD COLUMN "parent_is_reply" boolean GENERATED ALWAYS AS (case when parent_id is null then null else false end) STORED;--> statement-breakpoint
ALTER TABLE "app"."update_comments" ADD CONSTRAINT "update_comments_reply_target_key" UNIQUE("id","update_id","is_reply");--> statement-breakpoint
CREATE INDEX "update_comments_parent_idx" ON "app"."update_comments" ("parent_id","id") WHERE "parent_id" is not null and "deleted_at" is null;--> statement-breakpoint
ALTER TABLE "app"."update_comments" ADD CONSTRAINT "update_comments_parent_fkey" FOREIGN KEY ("parent_id","update_id","parent_is_reply") REFERENCES "app"."update_comments"("id","update_id","is_reply") ON DELETE CASCADE;