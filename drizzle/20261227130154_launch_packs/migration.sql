CREATE TABLE "launch_packs" (
	"payment_id" uuid PRIMARY KEY,
	"user_id" text NOT NULL,
	"tier" "tier" NOT NULL,
	"launches_total" integer NOT NULL,
	"launches_used" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "launch_packs_used_chk" CHECK ("launches_used" BETWEEN 0 AND "launches_total")
);
--> statement-breakpoint
CREATE INDEX "launch_packs_user_id_idx" ON "launch_packs" ("user_id");--> statement-breakpoint
ALTER TABLE "launch_packs" ADD CONSTRAINT "launch_packs_payment_id_payments_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "launch_packs" ADD CONSTRAINT "launch_packs_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;