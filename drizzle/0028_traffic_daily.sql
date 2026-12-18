CREATE TABLE "traffic_daily" (
	"day" date NOT NULL,
	"source" text NOT NULL,
	"counts" jsonb NOT NULL,
	"provisional" boolean DEFAULT false NOT NULL,
	"first_at" timestamp with time zone DEFAULT now() NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "traffic_daily_day_source_pk" PRIMARY KEY("day","source")
);
