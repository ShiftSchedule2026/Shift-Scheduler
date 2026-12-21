CREATE TABLE "rate_limit" (
	"class" text NOT NULL,
	"subject" text NOT NULL,
	"hits" integer NOT NULL,
	"resets_at" timestamp with time zone NOT NULL,
	CONSTRAINT "rate_limit_class_subject_pk" PRIMARY KEY("class","subject")
);
--> statement-breakpoint
CREATE INDEX "rate_limit_resets_at_index" ON "rate_limit" USING btree ("resets_at");--> statement-breakpoint
-- No company_id and no policy: calls are counted before any company is known (SCHEMA.md, Tenancy
-- and access). Only app_api may use it; app_auth gets nothing.
GRANT SELECT, INSERT, UPDATE, DELETE ON "rate_limit" TO "app_api";
