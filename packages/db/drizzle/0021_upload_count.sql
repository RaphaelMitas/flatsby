CREATE TABLE "flat-cove_upload_count" (
	"user_id" text NOT NULL,
	"day" date NOT NULL,
	"count" integer NOT NULL,
	CONSTRAINT "flat-cove_upload_count_user_id_day_pk" PRIMARY KEY("user_id","day")
);
