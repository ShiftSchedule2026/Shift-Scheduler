CREATE TABLE "audit_event" (
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_membership_id" uuid,
	"actor_kind" text NOT NULL,
	"action" text NOT NULL,
	"record_type" text NOT NULL,
	"record_id" uuid NOT NULL,
	"record_code" text NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"sensitive_fields" text[] NOT NULL,
	"request_id" text NOT NULL,
	"prev_hash" text,
	"hash" text NOT NULL,
	"id" uuid PRIMARY KEY NOT NULL,
	"company_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "audit_event_company_id_id_unique" UNIQUE("company_id","id"),
	CONSTRAINT "audit_event_actor_kind_check" CHECK ("audit_event"."actor_kind" in ('person', 'system', 'support_session')),
	CONSTRAINT "audit_event_actor_check" CHECK (("audit_event"."actor_kind" = 'person') = ("audit_event"."actor_membership_id" is not null))
);
--> statement-breakpoint
ALTER TABLE "audit_event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "audit_event" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "audit_event" ADD CONSTRAINT "audit_event_company_id_company_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."company"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_event" ADD CONSTRAINT "audit_event_actor_fk" FOREIGN KEY ("company_id","actor_membership_id") REFERENCES "public"."membership"("company_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_event_company_id_record_type_record_id_index" ON "audit_event" USING btree ("company_id","record_type","record_id");--> statement-breakpoint
CREATE UNIQUE INDEX "audit_event_company_occurred_at" ON "audit_event" USING btree ("company_id","occurred_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE POLICY "audit_event_company" ON "audit_event" AS PERMISSIVE FOR ALL TO public USING (company_id = nullif(current_setting('app.company_id', true), '')::uuid);--> statement-breakpoint
-- The hash of one entry: everything it says, and the hash of the entry before it. Two things are left
-- out: `hash` itself, and `updated_at`, which says nothing. The time goes in as a number, because its
-- text depends on the connection's time zone. Changing this function breaks every existing chain.
CREATE FUNCTION "audit_hash"(entry "public"."audit_event") RETURNS text
LANGUAGE sql STABLE SET search_path = pg_catalog, pg_temp
AS $$
  SELECT encode(sha256(convert_to(jsonb_build_array(
    entry.prev_hash, entry.id, entry.company_id, extract(epoch from entry.occurred_at),
    entry.actor_membership_id, entry.actor_kind, entry.action, entry.record_type, entry.record_id,
    entry.record_code, entry.before, entry.after, entry.sensitive_fields, entry.request_id,
    extract(epoch from entry.created_at), entry.created_by
  )::text, 'UTF8')), 'hex')
$$;--> statement-breakpoint
-- Adds each new entry to the end of its company's chain, whatever time and hashes the insert gave.
-- Other changes in the company wait at the lock until this transaction ends, so two entries never
-- follow the same one. The time is read after the lock, and is always later than the last entry's.
CREATE FUNCTION "chain_audit_event"() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  previous public.audit_event;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('audit/' || NEW.company_id, 0));
  SELECT * INTO previous FROM public.audit_event
  WHERE company_id = NEW.company_id ORDER BY occurred_at DESC LIMIT 1;
  NEW.occurred_at := greatest(clock_timestamp(), previous.occurred_at + interval '1 microsecond');
  NEW.prev_hash := previous.hash;
  NEW.hash := public.audit_hash(NEW);
  RETURN NEW;
END $$;--> statement-breakpoint
CREATE TRIGGER "audit_event_chain" BEFORE INSERT ON "audit_event"
FOR EACH ROW EXECUTE FUNCTION "chain_audit_event"();--> statement-breakpoint
REVOKE ALL ON FUNCTION "audit_hash"("public"."audit_event"), "chain_audit_event"() FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION "audit_hash"("public"."audit_event") TO "app_api";--> statement-breakpoint
-- Append-only (SEC-11): no UPDATE or DELETE. app_auth gets nothing.
GRANT SELECT, INSERT ON "audit_event" TO "app_api";
