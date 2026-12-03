CREATE TABLE "flat-cove_itemised_guess" (
	"group_id" integer NOT NULL,
	"year" integer NOT NULL,
	"group_member_id" integer NOT NULL,
	"question" varchar(16) NOT NULL,
	"value" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "flat-cove_itemised_guess_group_member_id_year_question_pk" PRIMARY KEY("group_member_id","year","question")
);
--> statement-breakpoint
CREATE TABLE "flat-cove_itemised_year" (
	"group_id" integer NOT NULL,
	"year" integer NOT NULL,
	"data" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "flat-cove_itemised_year_group_id_year_pk" PRIMARY KEY("group_id","year")
);
--> statement-breakpoint
ALTER TABLE "flat-cove_itemised_guess" ADD CONSTRAINT "flat-cove_itemised_guess_group_id_flat-cove_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."flat-cove_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flat-cove_itemised_guess" ADD CONSTRAINT "flat-cove_itemised_guess_group_member_id_flat-cove_group_members_id_fk" FOREIGN KEY ("group_member_id") REFERENCES "public"."flat-cove_group_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flat-cove_itemised_year" ADD CONSTRAINT "flat-cove_itemised_year_group_id_flat-cove_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."flat-cove_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "itemised_guess_group_year_idx" ON "flat-cove_itemised_guess" USING btree ("group_id","year");