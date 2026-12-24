ALTER TABLE "app"."profiles" ADD COLUMN "is_review" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."horses" ADD COLUMN "is_review" boolean DEFAULT false NOT NULL;--> statement-breakpoint
DROP INDEX "app"."horses_name_lower_key";--> statement-breakpoint
CREATE UNIQUE INDEX "horses_name_lower_key" ON "app"."horses" (lower("name"),"is_review") WHERE "deleted_at" is null;--> statement-breakpoint
ALTER TABLE "app"."profiles" ADD CONSTRAINT "profiles_id_is_review_key" UNIQUE("id","is_review");--> statement-breakpoint
ALTER TABLE "app"."horses" ADD CONSTRAINT "horses_added_by_is_review_fkey" FOREIGN KEY ("added_by","is_review") REFERENCES "app"."profiles"("id","is_review");--> statement-breakpoint
ALTER TABLE "app"."profiles" ADD CONSTRAINT "profiles_review_role" CHECK (not "is_review" or "role" in ('trainer', 'owner'));