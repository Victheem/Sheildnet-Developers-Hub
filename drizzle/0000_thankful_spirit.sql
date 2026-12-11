CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"timestamp" text NOT NULL,
	"actor" text NOT NULL,
	"role" text NOT NULL,
	"action" text NOT NULL,
	"target_entity" text NOT NULL,
	"target_ref" text NOT NULL,
	"details" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "developer_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"developer_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"role" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "developers" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"contact_person" text NOT NULL,
	"business_email" text NOT NULL,
	"phone" text NOT NULL,
	"address" text NOT NULL,
	"status" text DEFAULT 'PENDING_REVIEW' NOT NULL,
	"registration_date" text NOT NULL,
	"subscription_plan" text DEFAULT 'Growth' NOT NULL,
	"estates_count" integer DEFAULT 0 NOT NULL,
	"total_plots_managed" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "developers_slug_unique" UNIQUE("slug"),
	CONSTRAINT "developers_business_email_unique" UNIQUE("business_email")
);
--> statement-breakpoint
CREATE TABLE "estates" (
	"id" text PRIMARY KEY NOT NULL,
	"developer_id" text NOT NULL,
	"developer_name" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"tagline" text NOT NULL,
	"description" text NOT NULL,
	"location_state" text NOT NULL,
	"location_city" text NOT NULL,
	"district" text NOT NULL,
	"hero_image" text NOT NULL,
	"starting_price" numeric(15, 2) NOT NULL,
	"plot_sizes_available" text[] NOT NULL,
	"status" text DEFAULT 'SELLING' NOT NULL,
	"amenities" text[] NOT NULL,
	"total_plots" integer DEFAULT 0 NOT NULL,
	"available_plots" integer DEFAULT 0 NOT NULL,
	"reserved_plots" integer DEFAULT 0 NOT NULL,
	"sold_plots" integer DEFAULT 0 NOT NULL,
	"developer_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lead_interactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lead_id" text NOT NULL,
	"type" text NOT NULL,
	"notes" text NOT NULL,
	"agent_name" text NOT NULL,
	"date" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" text PRIMARY KEY NOT NULL,
	"developer_id" text NOT NULL,
	"estate_id" text NOT NULL,
	"estate_name" text NOT NULL,
	"plot_ref_interest" text,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"budget_band" text NOT NULL,
	"source" text DEFAULT 'MARKETPLACE_WEB' NOT NULL,
	"stage" text DEFAULT 'NEW_LEAD' NOT NULL,
	"assigned_agent_id" text,
	"assigned_agent_name" text,
	"created_date" text NOT NULL,
	"last_contacted_date" text,
	"notes" text DEFAULT '' NOT NULL,
	"qualification_score" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_records" (
	"id" text PRIMARY KEY NOT NULL,
	"developer_id" text NOT NULL,
	"estate_id" text NOT NULL,
	"estate_name" text NOT NULL,
	"plot_id" text NOT NULL,
	"plot_ref" text NOT NULL,
	"buyer_id" text NOT NULL,
	"buyer_name" text NOT NULL,
	"buyer_email" text NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"payment_date" text NOT NULL,
	"reference_no" text NOT NULL,
	"payment_method" text DEFAULT 'BANK_TRANSFER' NOT NULL,
	"status" text DEFAULT 'AWAITING_VERIFICATION' NOT NULL,
	"verified_by" text,
	"verified_date" text,
	"receipt_number" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_records_reference_no_unique" UNIQUE("reference_no")
);
--> statement-breakpoint
CREATE TABLE "plots" (
	"id" text PRIMARY KEY NOT NULL,
	"estate_id" text NOT NULL,
	"estate_name" text NOT NULL,
	"developer_id" text NOT NULL,
	"plot_ref" text NOT NULL,
	"size_sqm" integer NOT NULL,
	"dimensions" text NOT NULL,
	"price_approved" numeric(15, 2) NOT NULL,
	"status" text DEFAULT 'AVAILABLE' NOT NULL,
	"category" text DEFAULT 'Residential Regular' NOT NULL,
	"payment_options" text[] NOT NULL,
	"current_reservation_id" text,
	"buyer_name" text,
	"buyer_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" text PRIMARY KEY NOT NULL,
	"developer_id" text NOT NULL,
	"estate_id" text NOT NULL,
	"estate_name" text NOT NULL,
	"plot_id" text NOT NULL,
	"plot_ref" text NOT NULL,
	"plot_size_sqm" integer NOT NULL,
	"price_approved" numeric(15, 2) NOT NULL,
	"buyer_or_lead_name" text NOT NULL,
	"buyer_email" text NOT NULL,
	"buyer_phone" text NOT NULL,
	"initial_deposit_required" numeric(15, 2) NOT NULL,
	"request_date" text NOT NULL,
	"expiry_date" text NOT NULL,
	"status" text DEFAULT 'PENDING_APPROVAL' NOT NULL,
	"approved_by" text,
	"approval_date" text,
	"rejection_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"uid" text NOT NULL,
	"email" text NOT NULL,
	"full_name" text,
	"role" text DEFAULT 'BUYER' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_uid_unique" UNIQUE("uid")
);
--> statement-breakpoint
CREATE TABLE "viewing_appointments" (
	"id" text PRIMARY KEY NOT NULL,
	"developer_id" text NOT NULL,
	"estate_id" text NOT NULL,
	"estate_name" text NOT NULL,
	"lead_id" text NOT NULL,
	"lead_name" text NOT NULL,
	"lead_phone" text NOT NULL,
	"agent_id" text NOT NULL,
	"agent_name" text NOT NULL,
	"scheduled_date" text NOT NULL,
	"scheduled_time" text NOT NULL,
	"status" text DEFAULT 'CONFIRMED' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "developer_memberships" ADD CONSTRAINT "developer_memberships_developer_id_developers_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "developer_memberships" ADD CONSTRAINT "developer_memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estates" ADD CONSTRAINT "estates_developer_id_developers_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lead_interactions" ADD CONSTRAINT "lead_interactions_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_developer_id_developers_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_estate_id_estates_id_fk" FOREIGN KEY ("estate_id") REFERENCES "public"."estates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_records" ADD CONSTRAINT "payment_records_developer_id_developers_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_records" ADD CONSTRAINT "payment_records_estate_id_estates_id_fk" FOREIGN KEY ("estate_id") REFERENCES "public"."estates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_records" ADD CONSTRAINT "payment_records_plot_id_plots_id_fk" FOREIGN KEY ("plot_id") REFERENCES "public"."plots"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plots" ADD CONSTRAINT "plots_estate_id_estates_id_fk" FOREIGN KEY ("estate_id") REFERENCES "public"."estates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plots" ADD CONSTRAINT "plots_developer_id_developers_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_developer_id_developers_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_estate_id_estates_id_fk" FOREIGN KEY ("estate_id") REFERENCES "public"."estates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_plot_id_plots_id_fk" FOREIGN KEY ("plot_id") REFERENCES "public"."plots"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viewing_appointments" ADD CONSTRAINT "viewing_appointments_developer_id_developers_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viewing_appointments" ADD CONSTRAINT "viewing_appointments_estate_id_estates_id_fk" FOREIGN KEY ("estate_id") REFERENCES "public"."estates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viewing_appointments" ADD CONSTRAINT "viewing_appointments_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_target_entity_idx" ON "audit_logs" USING btree ("target_entity");--> statement-breakpoint
CREATE INDEX "audit_actor_idx" ON "audit_logs" USING btree ("actor");--> statement-breakpoint
CREATE INDEX "audit_timestamp_idx" ON "audit_logs" USING btree ("timestamp");--> statement-breakpoint
CREATE UNIQUE INDEX "dev_user_membership_idx" ON "developer_memberships" USING btree ("developer_id","user_id");--> statement-breakpoint
CREATE INDEX "dev_memberships_user_idx" ON "developer_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "developers_status_idx" ON "developers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "developers_slug_idx" ON "developers" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "estates_developer_idx" ON "estates" USING btree ("developer_id");--> statement-breakpoint
CREATE INDEX "estates_city_idx" ON "estates" USING btree ("location_city");--> statement-breakpoint
CREATE INDEX "estates_status_idx" ON "estates" USING btree ("status");--> statement-breakpoint
CREATE INDEX "interactions_lead_idx" ON "lead_interactions" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "leads_developer_idx" ON "leads" USING btree ("developer_id");--> statement-breakpoint
CREATE INDEX "leads_estate_idx" ON "leads" USING btree ("estate_id");--> statement-breakpoint
CREATE INDEX "leads_stage_idx" ON "leads" USING btree ("stage");--> statement-breakpoint
CREATE INDEX "leads_assigned_agent_idx" ON "leads" USING btree ("assigned_agent_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_reference_no_idx" ON "payment_records" USING btree ("reference_no");--> statement-breakpoint
CREATE INDEX "payments_developer_idx" ON "payment_records" USING btree ("developer_id");--> statement-breakpoint
CREATE INDEX "payments_plot_idx" ON "payment_records" USING btree ("plot_id");--> statement-breakpoint
CREATE INDEX "payments_status_idx" ON "payment_records" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "plots_estate_plot_ref_idx" ON "plots" USING btree ("estate_id","plot_ref");--> statement-breakpoint
CREATE INDEX "plots_developer_idx" ON "plots" USING btree ("developer_id");--> statement-breakpoint
CREATE INDEX "plots_status_idx" ON "plots" USING btree ("status");--> statement-breakpoint
CREATE INDEX "reservations_developer_idx" ON "reservations" USING btree ("developer_id");--> statement-breakpoint
CREATE INDEX "reservations_plot_idx" ON "reservations" USING btree ("plot_id");--> statement-breakpoint
CREATE INDEX "reservations_status_idx" ON "reservations" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "unique_active_plot_reservation_idx" ON "reservations" USING btree ("plot_id") WHERE status IN ('PENDING_APPROVAL', 'APPROVED');--> statement-breakpoint
CREATE INDEX "users_email_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_role_idx" ON "users" USING btree ("role");--> statement-breakpoint
CREATE INDEX "viewings_developer_idx" ON "viewing_appointments" USING btree ("developer_id");--> statement-breakpoint
CREATE INDEX "viewings_estate_idx" ON "viewing_appointments" USING btree ("estate_id");--> statement-breakpoint
CREATE INDEX "viewings_scheduled_date_idx" ON "viewing_appointments" USING btree ("scheduled_date");