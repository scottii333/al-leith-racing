ALTER TABLE "app"."update_videos" RENAME TO "update_media";--> statement-breakpoint
ALTER TABLE "app"."update_media" RENAME COLUMN "video_key" TO "media_key";--> statement-breakpoint
ALTER TABLE "app"."update_media" DROP CONSTRAINT "update_videos_update_position_key";--> statement-breakpoint
ALTER TABLE "app"."update_media" DROP CONSTRAINT "update_videos_position_positive";--> statement-breakpoint
ALTER TABLE "app"."update_media" DROP CONSTRAINT "update_videos_seconds_positive";--> statement-breakpoint
ALTER TABLE "app"."update_media" DROP CONSTRAINT "update_videos_status";--> statement-breakpoint
ALTER TABLE "app"."update_media" ADD COLUMN "kind" text DEFAULT 'video' NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."updates" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "app"."updates" ADD COLUMN "feeling" text;--> statement-breakpoint
ALTER TABLE "app"."updates" ALTER COLUMN "horse_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."update_media" ADD CONSTRAINT "update_media_update_position_key" UNIQUE("update_id","position");--> statement-breakpoint
ALTER TABLE "app"."update_media" ADD CONSTRAINT "update_media_position" CHECK ("position" between 1 and 5);--> statement-breakpoint
ALTER TABLE "app"."update_media" ADD CONSTRAINT "update_media_kind" CHECK ("kind" in ('photo', 'video'));--> statement-breakpoint
ALTER TABLE "app"."update_media" ADD CONSTRAINT "update_media_video_only_fields" CHECK ("kind" = 'video' or ("seconds" is null and "poster_key" is null));--> statement-breakpoint
ALTER TABLE "app"."update_media" ADD CONSTRAINT "update_media_seconds_positive" CHECK ("seconds" > 0);--> statement-breakpoint
ALTER TABLE "app"."update_media" ADD CONSTRAINT "update_media_status" CHECK ("status" in ('uploading', 'ready', 'failed'));--> statement-breakpoint
ALTER TABLE "app"."updates" ADD CONSTRAINT "updates_description" CHECK ("description" is null or ("description" = btrim("description") and char_length("description") between 1 and 2200));--> statement-breakpoint
ALTER TABLE "app"."updates" ADD CONSTRAINT "updates_feeling" CHECK ("feeling" is null or "feeling" in ('happy', 'excited', 'proud', 'thankful', 'hopeful', 'calm', 'worried', 'sad'));