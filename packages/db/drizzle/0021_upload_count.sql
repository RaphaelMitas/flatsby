CREATE TABLE "flat-cove_upload_count" (
	"user_id" text NOT NULL,
	"day" date NOT NULL,
	"count" integer NOT NULL,
	CONSTRAINT "flat-cove_upload_count_user_id_day_pk" PRIMARY KEY("user_id","day")
);
--> statement-breakpoint
ALTER TABLE "flat-cove_upload_count" ADD CONSTRAINT "flat-cove_upload_count_user_id_flat-cove_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."flat-cove_user"("id") ON DELETE cascade ON UPDATE no action;