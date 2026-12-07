CREATE TYPE "claim_reason" AS ENUM('ownership_claim', 'unauthorized_listing', 'duplicate');--> statement-breakpoint
CREATE TYPE "claim_status" AS ENUM('pending', 'resolved', 'dismissed');--> statement-breakpoint
CREATE TABLE "listing_claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"item_type" "launch_item_type" NOT NULL,
	"product_id" uuid,
	"tool_id" uuid,
	"website_url" text NOT NULL,
	"normalized_website_url" text NOT NULL,
	"reporter_user_id" text,
	"reporter_email" text NOT NULL,
	"reason" "claim_reason" NOT NULL,
	"proof_details" text NOT NULL,
	"status" "claim_status" DEFAULT 'pending'::"claim_status" NOT NULL,
	"admin_note" text,
	"resolved_by" text,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listing_claims_one_item_chk" CHECK (num_nonnulls("tool_id", "product_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "rate_limit_buckets" (
	"key" text PRIMARY KEY,
	"count" integer DEFAULT 0 NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "normalized_website_url" text;--> statement-breakpoint
ALTER TABLE "tools" ADD COLUMN "normalized_website_url" text;--> statement-breakpoint
CREATE INDEX "listing_claims_status_idx" ON "listing_claims" ("status");--> statement-breakpoint
CREATE INDEX "listing_claims_normalized_url_idx" ON "listing_claims" ("normalized_website_url");--> statement-breakpoint
CREATE INDEX "listing_claims_created_at_idx" ON "listing_claims" ("created_at");--> statement-breakpoint
CREATE INDEX "products_normalized_website_url_idx" ON "products" ("normalized_website_url");--> statement-breakpoint
CREATE INDEX "tools_normalized_website_url_idx" ON "tools" ("normalized_website_url");--> statement-breakpoint
CREATE INDEX "rate_limit_buckets_reset_at_idx" ON "rate_limit_buckets" ("reset_at");--> statement-breakpoint
ALTER TABLE "listing_claims" ADD CONSTRAINT "listing_claims_product_id_products_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "listing_claims" ADD CONSTRAINT "listing_claims_tool_id_tools_id_fkey" FOREIGN KEY ("tool_id") REFERENCES "tools"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "listing_claims" ADD CONSTRAINT "listing_claims_reporter_user_id_users_id_fkey" FOREIGN KEY ("reporter_user_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "listing_claims" ADD CONSTRAINT "listing_claims_resolved_by_users_id_fkey" FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE SET NULL;