CREATE TABLE "notification" (
	"membership_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"event_key" text NOT NULL,
	"channel" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"link" text,
	"email_parts" jsonb,
	"state" text DEFAULT 'queued' NOT NULL,
	"sent_at" timestamp with time zone,
	"read_at" timestamp with time zone,
	"error" text,
	"id" uuid PRIMARY KEY NOT NULL,
	"company_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "notification_company_id_id_unique" UNIQUE("company_id","id"),
	CONSTRAINT "notification_company_id_event_key_membership_id_channel_unique" UNIQUE("company_id","event_key","membership_id","channel"),
	CONSTRAINT "notification_channel_check" CHECK ("notification"."channel" in ('in_app', 'email', 'sms', 'push')),
	CONSTRAINT "notification_state_check" CHECK ("notification"."state" in ('queued', 'sent', 'delivered', 'failed', 'read')),
	CONSTRAINT "notification_email_parts_check" CHECK (("notification"."channel" = 'email') = ("notification"."email_parts" is not null))
);
--> statement-breakpoint
ALTER TABLE "notification" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notification" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_company_id_company_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."company"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_membership_fk" FOREIGN KEY ("company_id","membership_id") REFERENCES "public"."membership"("company_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notification_company_id_membership_id_state_created_at_index" ON "notification" USING btree ("company_id","membership_id","state","created_at" DESC NULLS LAST);--> statement-breakpoint
ALTER TABLE "message_log" ADD CONSTRAINT "message_log_notification_fk" FOREIGN KEY ("company_id","notification_id") REFERENCES "public"."notification"("company_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "notification_company" ON "notification" AS PERMISSIVE FOR ALL TO public USING (company_id = nullif(current_setting('app.company_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "notification_owner" ON "notification" AS PERMISSIVE FOR ALL TO "app_owner" USING (true);--> statement-breakpoint
-- What a message says and who gets it never change; only its delivery does. No DELETE. app_auth gets
-- nothing.
GRANT SELECT, INSERT, UPDATE ("state", "sent_at", "read_at", "error", "updated_at") ON "notification" TO "app_api";--> statement-breakpoint
-- As in 0005, and it now moves the message's notification too. The error is a code: message_log says
-- whether the failure was a hard one.
CREATE OR REPLACE FUNCTION "record_delivery"(from_provider text, message_id text, new_status text, hard boolean)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  message public.message_log;
BEGIN
  SELECT * INTO message FROM public.message_log
  WHERE provider = from_provider AND provider_message_id = message_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  IF message.status = 'sent' OR (new_status = 'failed' AND NOT message.hard_failure) THEN
    UPDATE public.message_log
    SET status = new_status, hard_failure = hard, updated_at = now(),
        address_undeliverable = hard AND (message.channel = 'email' OR coalesce((
          SELECT earlier.hard_failure FROM public.message_log earlier
          WHERE earlier.channel = 'sms' AND earlier.to_address = message.to_address
            AND earlier.company_id IS NOT DISTINCT FROM message.company_id
            AND (earlier.created_at, earlier.id) < (message.created_at, message.id)
          ORDER BY earlier.created_at DESC, earlier.id DESC LIMIT 1
        ), false))
    WHERE id = message.id;
    UPDATE public.notification
    SET state = new_status, updated_at = now(),
        error = CASE WHEN new_status = 'failed' THEN 'not_delivered' END
    WHERE company_id = message.company_id AND id = message.notification_id;
  END IF;
  RETURN true;
END $$;
