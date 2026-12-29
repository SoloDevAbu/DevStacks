CREATE TABLE "reward_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"item_id" uuid NOT NULL,
	"tool_comment_id" uuid UNIQUE,
	"product_comment_id" uuid UNIQUE,
	"iso_year" integer NOT NULL,
	"iso_week" integer NOT NULL,
	"body_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reward_comments_one_comment_chk" CHECK (num_nonnulls("tool_comment_id", "product_comment_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "rewards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"iso_year" integer NOT NULL,
	"iso_week" integer NOT NULL,
	"position" integer NOT NULL,
	"percent_off" integer NOT NULL,
	"status" text NOT NULL,
	"expires_at" timestamp with time zone,
	"payment_id" uuid,
	"site_key" text,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "reward_comments_user_item_idx" ON "reward_comments" ("user_id","item_id");--> statement-breakpoint
CREATE INDEX "reward_comments_user_week_idx" ON "reward_comments" ("user_id","iso_year","iso_week");--> statement-breakpoint
CREATE INDEX "reward_comments_body_hash_idx" ON "reward_comments" ("body_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "rewards_user_week_idx" ON "rewards" ("user_id","iso_year","iso_week") WHERE "status" <> 'cancelled';--> statement-breakpoint
CREATE INDEX "rewards_status_idx" ON "rewards" ("status");--> statement-breakpoint
CREATE INDEX "rewards_site_key_idx" ON "rewards" ("site_key");--> statement-breakpoint
ALTER TABLE "reward_comments" ADD CONSTRAINT "reward_comments_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reward_comments" ADD CONSTRAINT "reward_comments_tool_comment_id_tool_comments_id_fkey" FOREIGN KEY ("tool_comment_id") REFERENCES "tool_comments"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reward_comments" ADD CONSTRAINT "reward_comments_product_comment_id_product_comments_id_fkey" FOREIGN KEY ("product_comment_id") REFERENCES "product_comments"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "rewards" ADD CONSTRAINT "rewards_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "rewards" ADD CONSTRAINT "rewards_payment_id_payments_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE SET NULL;