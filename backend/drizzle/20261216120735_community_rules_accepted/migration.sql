ALTER TABLE "app"."profiles" ADD COLUMN "rules_accepted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "app"."profiles" ADD COLUMN "rules_version" smallint;--> statement-breakpoint
ALTER TABLE "app"."profiles" ADD CONSTRAINT "profiles_rules_accepted_together" CHECK (("rules_accepted_at" is null) = ("rules_version" is null));--> statement-breakpoint
ALTER TABLE "app"."profiles" ADD CONSTRAINT "profiles_rules_version_positive" CHECK ("rules_version" > 0);