CREATE POLICY "message_log_owner" ON "message_log" AS PERMISSIVE FOR ALL TO "app_owner" USING (true);--> statement-breakpoint
-- Two functions that run as app_owner, whose policy above lets them reach every row: those of a
-- closed company and those with no company, which app_api can never see. They return no row's data.

-- Saves a provider's delivery report and says whether the message is known. A failure is final: a
-- late report of delivery does not undo it. An address is marked by an email's first hard failure,
-- and by an SMS's when the last SMS to the same number in the same company was one too.
CREATE FUNCTION "record_delivery"(from_provider text, message_id text, new_status text, hard boolean)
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
  END IF;
  RETURN true;
END $$;--> statement-breakpoint
-- Clears the address of every message older than 90 days, and returns how many (SCHEMA.md).
CREATE FUNCTION "clear_old_addresses"() RETURNS integer
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
  WITH cleared AS (
    UPDATE public.message_log SET to_address = NULL, updated_at = now()
    WHERE to_address IS NOT NULL AND created_at < now() - interval '90 days' RETURNING 1
  )
  SELECT count(*)::integer FROM cleared
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION "record_delivery"(text, text, text, boolean), "clear_old_addresses"() FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION "record_delivery"(text, text, text, boolean), "clear_old_addresses"() TO "app_api";
