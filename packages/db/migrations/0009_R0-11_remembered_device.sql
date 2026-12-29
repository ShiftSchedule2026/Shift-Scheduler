CREATE TABLE "remembered_device" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "remembered_device_token_hash_person_id_unique" UNIQUE("token_hash","person_id")
);
--> statement-breakpoint
ALTER TABLE "remembered_device" ADD CONSTRAINT "remembered_device_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "remembered_device_person_id_index" ON "remembered_device" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "remembered_device_expires_at_index" ON "remembered_device" USING btree ("expires_at");--> statement-breakpoint
-- A login's own data, like the tables of 0006: app_auth alone reaches it. A device only ever changes its token.
GRANT SELECT, INSERT, DELETE, UPDATE ("token_hash") ON "remembered_device" TO "app_auth";
