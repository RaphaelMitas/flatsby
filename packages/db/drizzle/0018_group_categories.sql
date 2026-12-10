CREATE TABLE "flat-cove_group_categories" (
	"group_id" integer NOT NULL,
	"kind" varchar(20) NOT NULL,
	"key" varchar(50) NOT NULL,
	"name" varchar(30),
	"icon" varchar(50),
	"color" varchar(20),
	"hidden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "flat-cove_group_categories_group_id_kind_key_pk" PRIMARY KEY("group_id","kind","key")
);
--> statement-breakpoint
ALTER TABLE "flat-cove_group_categories" ADD CONSTRAINT "flat-cove_group_categories_group_id_flat-cove_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."flat-cove_groups"("id") ON DELETE cascade ON UPDATE no action;