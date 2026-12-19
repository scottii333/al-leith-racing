ALTER TABLE "app"."horses" ADD COLUMN "breed" text;--> statement-breakpoint
ALTER TABLE "app"."horses" ADD CONSTRAINT "horses_breed" CHECK ("breed" in ('Thoroughbred', 'Arabian', 'Quarter Horse', 'Other'));--> statement-breakpoint
ALTER TABLE "app"."horses" ADD CONSTRAINT "horses_colour" CHECK (char_length("colour") between 1 and 40 and "colour" = btrim("colour"));--> statement-breakpoint
ALTER TABLE "app"."horses" ADD CONSTRAINT "horses_sire" CHECK (char_length("sire") between 1 and 80 and "sire" = btrim("sire"));--> statement-breakpoint
ALTER TABLE "app"."horses" ADD CONSTRAINT "horses_dam" CHECK (char_length("dam") between 1 and 80 and "dam" = btrim("dam"));