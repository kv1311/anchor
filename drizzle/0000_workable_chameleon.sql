CREATE TABLE "item_attachments" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"item_id" varchar(255) NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"mime_type" varchar(255) NOT NULL,
	"size" integer NOT NULL,
	"url" text NOT NULL,
	"is_image" boolean NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_labelled_values" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"item_id" varchar(255) NOT NULL,
	"label" text NOT NULL,
	"value" text NOT NULL,
	"value_type" varchar(50) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"record_id" varchar(255) NOT NULL,
	"title" text NOT NULL,
	"occurrence_date" timestamp NOT NULL,
	"description" text,
	"tags" text[],
	"reminder_date" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "records" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"tags" text[],
	"cover_image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "item_attachments" ADD CONSTRAINT "item_attachments_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_labelled_values" ADD CONSTRAINT "item_labelled_values_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_record_id_records_id_fk" FOREIGN KEY ("record_id") REFERENCES "public"."records"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "item_attachments_item_id_idx" ON "item_attachments" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "item_labelled_values_item_id_idx" ON "item_labelled_values" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "items_record_id_idx" ON "items" USING btree ("record_id");--> statement-breakpoint
CREATE INDEX "items_occurrence_date_idx" ON "items" USING btree ("occurrence_date");