ALTER TYPE "public"."points_reason" ADD VALUE 'instagram';--> statement-breakpoint
ALTER TYPE "public"."points_reason" ADD VALUE 'telegram';--> statement-breakpoint
CREATE TABLE "social_bonuses" (
	"customer_id" uuid NOT NULL,
	"network" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "social_bonuses_customer_id_network_pk" PRIMARY KEY("customer_id","network")
);
--> statement-breakpoint
ALTER TABLE "social_bonuses" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "social_bonuses" ADD CONSTRAINT "social_bonuses_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;