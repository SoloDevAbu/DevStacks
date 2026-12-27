CREATE TABLE "free_launch_reasons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"reasons" text[] DEFAULT '{}'::text[] NOT NULL,
	"details" text,
	"asked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"answered_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "free_launch_reasons_user_id_asked_at_idx" ON "free_launch_reasons" ("user_id","asked_at");--> statement-breakpoint
CREATE INDEX "free_launch_reasons_answered_at_idx" ON "free_launch_reasons" ("answered_at");--> statement-breakpoint
ALTER TABLE "free_launch_reasons" ADD CONSTRAINT "free_launch_reasons_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;