CREATE TABLE "flat-cove_user_avatar" (
	"user_id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"jpeg" "bytea" NOT NULL,
	CONSTRAINT "flat-cove_user_avatar_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "flat-cove_user_avatar" ADD CONSTRAINT "flat-cove_user_avatar_user_id_flat-cove_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."flat-cove_user"("id") ON DELETE cascade ON UPDATE no action;