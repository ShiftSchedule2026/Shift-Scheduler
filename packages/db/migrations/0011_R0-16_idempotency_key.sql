CREATE TABLE "idempotency_key" (
	"person_id" uuid NOT NULL,
	"key" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"status" integer NOT NULL,
	"response" json,
	"id" uuid PRIMARY KEY NOT NULL,
	"company_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "idempotency_key_company_id_id_unique" UNIQUE("company_id","id"),
	CONSTRAINT "idempotency_key_company_id_person_id_key_unique" UNIQUE("company_id","person_id","key")
);
--> statement-breakpoint
ALTER TABLE "idempotency_key" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "idempotency_key" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "idempotency_key" ADD CONSTRAINT "idempotency_key_company_id_company_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."company"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idempotency_key_company_id_created_at_index" ON "idempotency_key" USING btree ("company_id","created_at");--> statement-breakpoint
CREATE POLICY "idempotency_key_company" ON "idempotency_key" AS PERMISSIVE FOR ALL TO public USING (company_id = nullif(current_setting('app.company_id', true), '')::uuid);--> statement-breakpoint
-- An answer is stored once and deleted after a day, never changed: no UPDATE. app_auth gets nothing.
GRANT SELECT, INSERT, DELETE ON "idempotency_key" TO "app_api";
