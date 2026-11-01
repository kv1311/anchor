CREATE TABLE "record_attachments" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"record_id" varchar(255) NOT NULL,
	"user_id" varchar(255) DEFAULT 'default' NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"mime_type" varchar(255) NOT NULL,
	"size" integer NOT NULL,
	"url" text NOT NULL,
	"is_image" boolean NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sms_ingestion_logs" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) DEFAULT 'default' NOT NULL,
	"raw_sms" text NOT NULL,
	"sender_id" varchar(255),
	"parsed_amount" integer,
	"parsed_merchant" varchar(255),
	"parsed_type" varchar(50),
	"source" varchar(50),
	"status" varchar(50) DEFAULT 'PENDING' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sms_parsing_rules" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) DEFAULT 'default' NOT NULL,
	"bank_name" varchar(255) NOT NULL,
	"sender_id_pattern" text,
	"regex_pattern" text NOT NULL,
	"sample_sms" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "target_record_id" varchar(255);--> statement-breakpoint
ALTER TABLE "records" ADD COLUMN "user_id" varchar(255) DEFAULT 'default' NOT NULL;--> statement-breakpoint
ALTER TABLE "record_attachments" ADD CONSTRAINT "record_attachments_record_id_records_id_fk" FOREIGN KEY ("record_id") REFERENCES "public"."records"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "record_attachments_record_id_idx" ON "record_attachments" USING btree ("record_id");