CREATE TABLE "message_log" (
	"id" uuid PRIMARY KEY NOT NULL,
	"company_id" uuid,
	"notification_id" uuid,
	"channel" text NOT NULL,
	"provider" text NOT NULL,
	"provider_message_id" text,
	"to_address" text,
	"status" text NOT NULL,
	"hard_failure" boolean DEFAULT false NOT NULL,
	"address_undeliverable" boolean DEFAULT false NOT NULL,
	"segments" integer,
	"cost_minor" integer,
	"currency" char(3),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "message_log_provider_provider_message_id_unique" UNIQUE("provider","provider_message_id"),
	CONSTRAINT "message_log_channel_check" CHECK ("message_log"."channel" in ('email', 'sms')),
	CONSTRAINT "message_log_status_check" CHECK ("message_log"."status" in ('sent', 'delivered', 'failed')),
	CONSTRAINT "message_log_sms_cost_check" CHECK ("message_log"."channel" <> 'sms' or num_nonnulls("message_log"."segments", "message_log"."cost_minor", "message_log"."currency") = 3)
);
--> statement-breakpoint
ALTER TABLE "message_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "message_log" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "message_log" ADD CONSTRAINT "message_log_company_id_company_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."company"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "message_log_company_id_created_at_index" ON "message_log" USING btree ("company_id","created_at");--> statement-breakpoint
CREATE POLICY "message_log_company" ON "message_log" AS PERMISSIVE FOR ALL TO public USING (company_id = nullif(current_setting('app.company_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "message_log_no_company" ON "message_log" AS PERMISSIVE FOR INSERT TO public WITH CHECK (company_id is null and nullif(current_setting('app.company_id', true), '')::uuid is null);--> statement-breakpoint
-- No UPDATE or DELETE: R0-21 adds database functions for delivery reports and the 90-day clean-up,
-- which must also reach rows with no company. app_auth gets nothing.
GRANT SELECT, INSERT ON "message_log" TO "app_api";
