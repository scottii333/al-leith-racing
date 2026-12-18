ALTER TABLE "app"."horses" DROP CONSTRAINT "horses_slug_key";--> statement-breakpoint
ALTER TABLE "app"."horses" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
DROP INDEX "app"."horses_name_lower_key";--> statement-breakpoint
CREATE UNIQUE INDEX "horses_name_lower_key" ON "app"."horses" (lower("name")) WHERE "deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "horses_slug_key" ON "app"."horses" ("slug") WHERE "deleted_at" is null;