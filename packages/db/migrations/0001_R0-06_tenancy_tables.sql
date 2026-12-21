CREATE TABLE "company" (
	"id" uuid PRIMARY KEY NOT NULL,
	"code" char(6) NOT NULL,
	"name" text NOT NULL,
	"country" char(2) NOT NULL,
	"time_zone" text NOT NULL,
	"locale" text NOT NULL,
	"industry_preset" text NOT NULL,
	"status" text NOT NULL,
	"settings" jsonb NOT NULL,
	"closed_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "company_code_unique" UNIQUE("code"),
	CONSTRAINT "company_industry_preset_check" CHECK ("company"."industry_preset" in ('general', 'hospitality', 'retail', 'care', 'security', 'cleaning', 'staffing_agency')),
	CONSTRAINT "company_status_check" CHECK ("company"."status" in ('trial', 'active', 'past_due', 'closed'))
);
--> statement-breakpoint
ALTER TABLE "company" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "company" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "company_counter" (
	"company_id" uuid NOT NULL,
	"prefix" text NOT NULL,
	"next_value" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "company_counter_company_id_prefix_pk" PRIMARY KEY("company_id","prefix"),
	CONSTRAINT "company_counter_prefix_check" CHECK ("company_counter"."prefix" in ('SI', 'CL', 'PO', 'PE', 'SH', 'RQ', 'CE', 'TS'))
);
--> statement-breakpoint
ALTER TABLE "company_counter" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "company_counter" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "membership" (
	"person_id" uuid,
	"code" text NOT NULL,
	"status" text NOT NULL,
	"access_role" text NOT NULL,
	"client_id" uuid,
	"can_see_absence_reasons" boolean DEFAULT false NOT NULL,
	"can_see_pay_rates" boolean DEFAULT false NOT NULL,
	"given_name" text NOT NULL,
	"family_name" text NOT NULL,
	"email" text,
	"phone" text,
	"language" text NOT NULL,
	"deactivated_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"id" uuid PRIMARY KEY NOT NULL,
	"company_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "membership_company_id_id_unique" UNIQUE("company_id","id"),
	CONSTRAINT "membership_company_id_code_unique" UNIQUE("company_id","code"),
	CONSTRAINT "membership_company_id_person_id_unique" UNIQUE("company_id","person_id"),
	CONSTRAINT "membership_status_check" CHECK ("membership"."status" in ('not_invited', 'invited', 'active', 'deactivated')),
	CONSTRAINT "membership_access_role_check" CHECK ("membership"."access_role" in ('owner', 'admin', 'manager', 'worker', 'client_viewer')),
	CONSTRAINT "membership_client_viewer_check" CHECK (("membership"."access_role" = 'client_viewer') = ("membership"."client_id" is not null))
);
--> statement-breakpoint
ALTER TABLE "membership" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "membership" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "company_counter" ADD CONSTRAINT "company_counter_company_id_company_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."company"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membership" ADD CONSTRAINT "membership_company_id_company_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."company"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "membership_company_email" ON "membership" USING btree ("company_id",lower("email"));--> statement-breakpoint
CREATE UNIQUE INDEX "membership_one_active_owner" ON "membership" USING btree ("company_id") WHERE "membership"."access_role" = 'owner' and "membership"."deactivated_at" is null;--> statement-breakpoint
CREATE INDEX "membership_person_id_index" ON "membership" USING btree ("person_id");--> statement-breakpoint
CREATE POLICY "company_company" ON "company" AS PERMISSIVE FOR ALL TO public USING (id = nullif(current_setting('app.company_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "company_counter_company" ON "company_counter" AS PERMISSIVE FOR ALL TO public USING (company_id = nullif(current_setting('app.company_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "membership_company" ON "membership" AS PERMISSIVE FOR ALL TO public USING (company_id = nullif(current_setting('app.company_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "membership_own" ON "membership" AS PERMISSIVE FOR SELECT TO public USING (person_id = nullif(current_setting('app.person_id', true), '')::uuid and nullif(current_setting('app.company_id', true), '')::uuid is null);--> statement-breakpoint
-- No DELETE: a company and its people are closed or deactivated, never deleted (SCHEMA.md, Archiving).
GRANT SELECT, INSERT, UPDATE ON "company", "company_counter", "membership" TO "app_api";
