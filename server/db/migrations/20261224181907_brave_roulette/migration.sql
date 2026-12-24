CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY,
	"hits" integer DEFAULT 1 NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
