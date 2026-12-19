ALTER TABLE "app"."update_comments" ADD COLUMN "client_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."updates" ADD COLUMN "client_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."update_comments" ADD CONSTRAINT "update_comments_profile_id_client_id_key" UNIQUE("profile_id","client_id");--> statement-breakpoint
ALTER TABLE "app"."updates" ADD CONSTRAINT "updates_posted_by_client_id_key" UNIQUE("posted_by","client_id");