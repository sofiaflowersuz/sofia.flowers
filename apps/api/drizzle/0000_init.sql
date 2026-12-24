CREATE TYPE "public"."delivery_method" AS ENUM('courier', 'express');--> statement-breakpoint
CREATE TYPE "public"."fulfillment" AS ENUM('delivery', 'pickup');--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('accepted', 'preparing', 'on_the_way', 'delivered');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('cash', 'points');--> statement-breakpoint
CREATE TYPE "public"."points_reason" AS ENUM('order', 'game', 'referral', 'spend', 'adjust');--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"google_id" text NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"phone" text,
	"points_balance" integer DEFAULT 0 NOT NULL,
	"game_points_total" integer DEFAULT 0 NOT NULL,
	"referral_code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customers_google_id_unique" UNIQUE("google_id"),
	CONSTRAINT "customers_referral_code_unique" UNIQUE("referral_code"),
	CONSTRAINT "customers_balance_not_negative" CHECK ("customers"."points_balance" >= 0),
	CONSTRAINT "customers_game_cap" CHECK ("customers"."game_points_total" between 0 and 25000)
);
--> statement-breakpoint
CREATE TABLE "game_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"obstacles" integer,
	"points" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "order_items" (
	"order_id" uuid NOT NULL,
	"product_id" text NOT NULL,
	"name_uz" text NOT NULL,
	"name_ru" text NOT NULL,
	"quantity" integer NOT NULL,
	"price" integer NOT NULL,
	"points" integer NOT NULL,
	CONSTRAINT "order_items_order_id_product_id_pk" PRIMARY KEY("order_id","product_id"),
	CONSTRAINT "order_items_quantity_positive" CHECK ("order_items"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" serial NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"customer_id" uuid,
	"status" "order_status" DEFAULT 'accepted' NOT NULL,
	"subtotal" integer NOT NULL,
	"delivery_fee" integer NOT NULL,
	"total" integer NOT NULL,
	"points_used" integer DEFAULT 0 NOT NULL,
	"amount_due" integer NOT NULL,
	"points_earned" integer NOT NULL,
	"fulfillment" "fulfillment" NOT NULL,
	"delivery_method" "delivery_method",
	"district" text,
	"address" text,
	"lat" double precision,
	"lng" double precision,
	"slot_date" date NOT NULL,
	"slot_start" text NOT NULL,
	"slot_end" text NOT NULL,
	"customer_name" text,
	"phone" text NOT NULL,
	"is_gift" boolean DEFAULT false NOT NULL,
	"recipient_name" text,
	"recipient_phone" text,
	"surprise" boolean DEFAULT false NOT NULL,
	"card_text" text,
	"payment_method" "payment_method" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"delivered_at" timestamp with time zone,
	CONSTRAINT "orders_number_unique" UNIQUE("number"),
	CONSTRAINT "orders_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "orders_sums" CHECK ("orders"."total" = "orders"."subtotal" + "orders"."delivery_fee" and "orders"."amount_due" = "orders"."total" - "orders"."points_used" and "orders"."amount_due" >= 0 and "orders"."points_used" >= 0)
);
--> statement-breakpoint
CREATE TABLE "points_ledger" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"reason" "points_reason" NOT NULL,
	"order_id" uuid,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" text PRIMARY KEY NOT NULL,
	"name_uz" text NOT NULL,
	"name_ru" text NOT NULL,
	"brand" text DEFAULT 'Sofia Flowers' NOT NULL,
	"description" text,
	"category" text NOT NULL,
	"price" integer NOT NULL,
	"old_price" integer,
	"points_percent" integer DEFAULT 10 NOT NULL,
	"images" jsonb NOT NULL,
	"available" boolean DEFAULT true NOT NULL,
	"on_sale" boolean DEFAULT false NOT NULL,
	"on_home" boolean DEFAULT true NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "products_price_positive" CHECK ("products"."price" > 0),
	CONSTRAINT "products_old_price_higher" CHECK ("products"."old_price" is null or "products"."old_price" > "products"."price")
);
--> statement-breakpoint
CREATE TABLE "referrals" (
	"referred_id" uuid PRIMARY KEY NOT NULL,
	"referrer_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"rewarded_at" timestamp with time zone,
	CONSTRAINT "referrals_not_self" CHECK ("referrals"."referred_id" <> "referrals"."referrer_id")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"customer_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "game_results" ADD CONSTRAINT "game_results_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "points_ledger" ADD CONSTRAINT "points_ledger_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "points_ledger" ADD CONSTRAINT "points_ledger_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referred_id_customers_id_fk" FOREIGN KEY ("referred_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referrer_id_customers_id_fk" FOREIGN KEY ("referrer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "game_results_customer_idx" ON "game_results" USING btree ("customer_id","obstacles");--> statement-breakpoint
CREATE INDEX "orders_customer_idx" ON "orders" USING btree ("customer_id","number");--> statement-breakpoint
CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status","number");--> statement-breakpoint
CREATE INDEX "points_ledger_customer_idx" ON "points_ledger" USING btree ("customer_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "points_ledger_once_per_order" ON "points_ledger" USING btree ("order_id","reason") WHERE "points_ledger"."order_id" is not null;--> statement-breakpoint
ALTER SEQUENCE "orders_number_seq" RESTART WITH 1001;
