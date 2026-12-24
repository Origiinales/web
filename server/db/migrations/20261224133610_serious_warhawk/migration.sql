CREATE TABLE "withdrawals" (
	"id" serial PRIMARY KEY,
	"order_id" integer NOT NULL,
	"name" text NOT NULL,
	"details" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "withdrawals" ADD CONSTRAINT "withdrawals_order_id_orders_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id");