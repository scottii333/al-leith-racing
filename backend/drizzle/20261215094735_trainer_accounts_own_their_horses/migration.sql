ALTER TABLE "horse_trainers" DROP CONSTRAINT "horse_trainers_trainer_id_trainers_id_fkey";--> statement-breakpoint
ALTER TABLE "profiles" DROP CONSTRAINT "profiles_trainer_id_trainers_id_fkey";--> statement-breakpoint
ALTER TABLE "profiles" DROP CONSTRAINT "profiles_trainer_id_key";--> statement-breakpoint
ALTER TABLE "profiles" DROP CONSTRAINT "profiles_trainer_link";--> statement-breakpoint
ALTER TABLE "profiles" DROP COLUMN "trainer_id";--> statement-breakpoint
ALTER TABLE "horse_trainers" ADD CONSTRAINT "horse_trainers_trainer_id_profiles_id_fkey" FOREIGN KEY ("trainer_id") REFERENCES "profiles"("id");