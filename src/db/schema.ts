import {
  pgTable,
  text,
  integer,
  numeric,
  boolean,
  timestamp,
  uuid,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

// ---------------------------------------------------------------------------
// 1. Users Table
// ---------------------------------------------------------------------------
export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    uid: text('uid').notNull().unique(), // External or local auth identifier
    email: text('email').notNull(),
    phone: text('phone'),
    fullName: text('full_name'),
    passwordHash: text('password_hash'),
    role: text('role').notNull().default('BUYER'), // Legacy primary role label
    emailVerified: boolean('email_verified').notNull().default(false),
    isPlatformAdmin: boolean('is_platform_admin').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    lastSelectedWorkspace: text('last_selected_workspace'),
    residentialAddress: text('residential_address'),
    nextOfKinName: text('next_of_kin_name'),
    nextOfKinPhone: text('next_of_kin_phone'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('users_email_idx').on(table.email),
    index('users_phone_idx').on(table.phone),
    index('users_role_idx').on(table.role),
  ]
);

// ---------------------------------------------------------------------------
// 2. Developers Table (Multi-tenant partition root)
// ---------------------------------------------------------------------------
export const developers = pgTable(
  'developers',
  {
    id: text('id').primaryKey(), // e.g. 'dev-grandview', 'dev-lovegate'
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    contactPerson: text('contact_person').notNull(),
    businessEmail: text('business_email').notNull().unique(),
    phone: text('phone').notNull(),
    address: text('address').notNull(),
    status: text('status').notNull().default('PENDING_REVIEW'), // 'ACTIVE' | 'PENDING_REVIEW' | 'SUSPENDED'
    registrationDate: text('registration_date').notNull(),
    subscriptionPlan: text('subscription_plan').notNull().default('Growth'), // 'Starter' | 'Growth' | 'Professional'
    estatesCount: integer('estates_count').notNull().default(0),
    totalPlotsManaged: integer('total_plots_managed').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('developers_status_idx').on(table.status),
    index('developers_slug_idx').on(table.slug),
  ]
);

// ---------------------------------------------------------------------------
// 3. Developer Memberships Table (Multi-tenant RBAC mapping)
// ---------------------------------------------------------------------------
export const developerMemberships = pgTable(
  'developer_memberships',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    developerId: text('developer_id')
      .notNull()
      .references(() => developers.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role').notNull(), // 'DEVELOPER_ADMIN' | 'SALES_MANAGER' | 'PROPERTY_AGENT' | 'FINANCE_OFFICER' | 'ESTATE_MANAGER'
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('dev_user_membership_idx').on(table.developerId, table.userId),
    index('dev_memberships_user_idx').on(table.userId),
  ]
);

// ---------------------------------------------------------------------------
// 4. Estates Table
// ---------------------------------------------------------------------------
export const estates = pgTable(
  'estates',
  {
    id: text('id').primaryKey(), // e.g. 'estate-velvet-villa', 'estate-love-gate'
    developerId: text('developer_id')
      .notNull()
      .references(() => developers.id, { onDelete: 'restrict' }),
    developerName: text('developer_name').notNull(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    tagline: text('tagline').notNull(),
    description: text('description').notNull(),
    locationState: text('location_state').notNull(),
    locationCity: text('location_city').notNull(),
    district: text('district').notNull(),
    heroImage: text('hero_image').notNull(),
    startingPrice: numeric('starting_price', { precision: 15, scale: 2 }).notNull(),
    plotSizesAvailable: text('plot_sizes_available').array().notNull(),
    status: text('status').notNull().default('SELLING'), // 'PLANNING' | 'SELLING' | 'SOLD_OUT'
    amenities: text('amenities').array().notNull(),
    totalPlots: integer('total_plots').notNull().default(0),
    availablePlots: integer('available_plots').notNull().default(0),
    reservedPlots: integer('reserved_plots').notNull().default(0),
    soldPlots: integer('sold_plots').notNull().default(0),
    developerVerified: boolean('developer_verified').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('estates_developer_idx').on(table.developerId),
    index('estates_city_idx').on(table.locationCity),
    index('estates_status_idx').on(table.status),
  ]
);

// ---------------------------------------------------------------------------
// 5. Plots Table (Demarcated Cadastral Inventory)
// ---------------------------------------------------------------------------
export const plots = pgTable(
  'plots',
  {
    id: text('id').primaryKey(), // e.g. 'plot-vv-a01', 'plot-lg-a01'
    estateId: text('estate_id')
      .notNull()
      .references(() => estates.id, { onDelete: 'restrict' }),
    estateName: text('estate_name').notNull(),
    developerId: text('developer_id')
      .notNull()
      .references(() => developers.id, { onDelete: 'restrict' }),
    plotRef: text('plot_ref').notNull(), // e.g. 'VV-A01', 'LG-A01'
    sizeSqm: integer('size_sqm').notNull(),
    dimensions: text('dimensions').notNull(),
    priceApproved: numeric('price_approved', { precision: 15, scale: 2 }).notNull(),
    status: text('status').notNull().default('AVAILABLE'), // 'AVAILABLE' | 'RESERVED' | 'SOLD'
    category: text('category').notNull().default('Residential Regular'), // 'Residential Regular' | 'Residential Corner Piece' | 'Commercial Boulevard'
    paymentOptions: text('payment_options').array().notNull(),
    currentReservationId: text('current_reservation_id'),
    buyerName: text('buyer_name'),
    buyerId: text('buyer_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('plots_estate_plot_ref_idx').on(table.estateId, table.plotRef),
    index('plots_developer_idx').on(table.developerId),
    index('plots_status_idx').on(table.status),
  ]
);

// ---------------------------------------------------------------------------
// 6. Leads Table (Sales CRM Inbound Leads)
// ---------------------------------------------------------------------------
export const leads = pgTable(
  'leads',
  {
    id: text('id').primaryKey(),
    developerId: text('developer_id')
      .notNull()
      .references(() => developers.id, { onDelete: 'cascade' }),
    estateId: text('estate_id')
      .notNull()
      .references(() => estates.id, { onDelete: 'cascade' }),
    estateName: text('estate_name').notNull(),
    plotRefInterest: text('plot_ref_interest'),
    fullName: text('full_name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    budgetBand: text('budget_band').notNull(),
    source: text('source').notNull().default('MARKETPLACE_WEB'),
    stage: text('stage').notNull().default('NEW_LEAD'), // 'NEW_LEAD' | 'CONTACTED' | 'QUALIFIED' | 'VIEWING_SCHEDULED' | 'RESERVATION_REQUESTED' | 'RESERVATION_APPROVED' | 'PAYMENT_CONFIRMED' | 'LOST'
    assignedAgentId: text('assigned_agent_id'),
    assignedAgentName: text('assigned_agent_name'),
    createdDate: text('created_date').notNull(),
    lastContactedDate: text('last_contacted_date'),
    notes: text('notes').notNull().default(''),
    qualificationScore: integer('qualification_score').default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('leads_developer_idx').on(table.developerId),
    index('leads_estate_idx').on(table.estateId),
    index('leads_stage_idx').on(table.stage),
    index('leads_assigned_agent_idx').on(table.assignedAgentId),
  ]
);

// ---------------------------------------------------------------------------
// 7. Lead Interactions Table
// ---------------------------------------------------------------------------
export const leadInteractions = pgTable(
  'lead_interactions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    leadId: text('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    type: text('type').notNull(), // 'PHONE_CALL' | 'EMAIL' | 'WHATSAPP' | 'IN_PERSON_MEETING' | 'SYSTEM_NOTE'
    notes: text('notes').notNull(),
    agentName: text('agent_name').notNull(),
    date: text('date').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('interactions_lead_idx').on(table.leadId),
  ]
);

// ---------------------------------------------------------------------------
// 8. Viewing Appointments Table
// ---------------------------------------------------------------------------
export const viewingAppointments = pgTable(
  'viewing_appointments',
  {
    id: text('id').primaryKey(),
    developerId: text('developer_id')
      .notNull()
      .references(() => developers.id, { onDelete: 'cascade' }),
    estateId: text('estate_id')
      .notNull()
      .references(() => estates.id, { onDelete: 'cascade' }),
    estateName: text('estate_name').notNull(),
    leadId: text('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    leadName: text('lead_name').notNull(),
    leadPhone: text('lead_phone').notNull(),
    agentId: text('agent_id').notNull(),
    agentName: text('agent_name').notNull(),
    scheduledDate: text('scheduled_date').notNull(),
    scheduledTime: text('scheduled_time').notNull(),
    status: text('status').notNull().default('CONFIRMED'), // 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('viewings_developer_idx').on(table.developerId),
    index('viewings_estate_idx').on(table.estateId),
    index('viewings_scheduled_date_idx').on(table.scheduledDate),
  ]
);

// ---------------------------------------------------------------------------
// 9. Reservations Table (With anti-double-booking constraint)
// ---------------------------------------------------------------------------
export const reservations = pgTable(
  'reservations',
  {
    id: text('id').primaryKey(),
    developerId: text('developer_id')
      .notNull()
      .references(() => developers.id, { onDelete: 'restrict' }),
    estateId: text('estate_id')
      .notNull()
      .references(() => estates.id, { onDelete: 'restrict' }),
    estateName: text('estate_name').notNull(),
    plotId: text('plot_id')
      .notNull()
      .references(() => plots.id, { onDelete: 'restrict' }),
    plotRef: text('plot_ref').notNull(),
    plotSizeSqm: integer('plot_size_sqm').notNull(),
    priceApproved: numeric('price_approved', { precision: 15, scale: 2 }).notNull(),
    buyerOrLeadName: text('buyer_or_lead_name').notNull(),
    buyerEmail: text('buyer_email').notNull(),
    buyerPhone: text('buyer_phone').notNull(),
    initialDepositRequired: numeric('initial_deposit_required', { precision: 15, scale: 2 }).notNull(),
    requestDate: text('request_date').notNull(),
    expiryDate: text('expiry_date').notNull(),
    status: text('status').notNull().default('PENDING_APPROVAL'), // 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'EXPIRED'
    approvedBy: text('approved_by'),
    approvalDate: text('approval_date'),
    rejectionReason: text('rejection_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('reservations_developer_idx').on(table.developerId),
    index('reservations_plot_idx').on(table.plotId),
    index('reservations_status_idx').on(table.status),
    // Partial unique index ensuring that a plot can NEVER have more than one active reservation
    uniqueIndex('unique_active_plot_reservation_idx')
      .on(table.plotId)
      .where(sql`status IN ('PENDING_APPROVAL', 'APPROVED')`),
  ]
);

// ---------------------------------------------------------------------------
// 10. Payment Records Table (Immutable financial ledger entries)
// ---------------------------------------------------------------------------
export const paymentRecords = pgTable(
  'payment_records',
  {
    id: text('id').primaryKey(),
    developerId: text('developer_id')
      .notNull()
      .references(() => developers.id, { onDelete: 'restrict' }),
    estateId: text('estate_id')
      .notNull()
      .references(() => estates.id, { onDelete: 'restrict' }),
    estateName: text('estate_name').notNull(),
    plotId: text('plot_id')
      .notNull()
      .references(() => plots.id, { onDelete: 'restrict' }),
    plotRef: text('plot_ref').notNull(),
    buyerId: text('buyer_id').notNull(),
    buyerName: text('buyer_name').notNull(),
    buyerEmail: text('buyer_email').notNull(),
    amount: numeric('amount', { precision: 15, scale: 2 }).notNull(),
    paymentDate: text('payment_date').notNull(),
    referenceNo: text('reference_no').notNull().unique(), // Cannot be silently overwritten
    paymentMethod: text('payment_method').notNull().default('BANK_TRANSFER'), // 'BANK_TRANSFER' | 'DIRECT_DEBIT' | 'CHEQUE'
    status: text('status').notNull().default('AWAITING_VERIFICATION'), // 'AWAITING_VERIFICATION' | 'VERIFIED' | 'REJECTED'
    verifiedBy: text('verified_by'),
    verifiedDate: text('verified_date'),
    receiptNumber: text('receipt_number'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('payments_reference_no_idx').on(table.referenceNo),
    index('payments_developer_idx').on(table.developerId),
    index('payments_plot_idx').on(table.plotId),
    index('payments_status_idx').on(table.status),
  ]
);

// ---------------------------------------------------------------------------
// 11. Audit Logs Table (Tamper-evident system activity records)
// ---------------------------------------------------------------------------
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    timestamp: text('timestamp').notNull(),
    actor: text('actor').notNull(),
    role: text('role').notNull(),
    action: text('action').notNull(),
    targetEntity: text('target_entity').notNull(),
    targetRef: text('target_ref').notNull(),
    details: text('details').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('audit_target_entity_idx').on(table.targetEntity),
    index('audit_actor_idx').on(table.actor),
    index('audit_timestamp_idx').on(table.timestamp),
  ]
);

// ---------------------------------------------------------------------------
// 12. User Roles Table (Multi-Role RBAC assignments)
// ---------------------------------------------------------------------------
export const userRoles = pgTable(
  'user_roles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role').notNull(), // 'CLIENT' | 'AGENT' | 'DEVELOPER' | 'PLATFORM_ADMIN'
    status: text('status').notNull().default('ACTIVE'), // 'ACTIVE' | 'PENDING' | 'SUSPENDED'
    grantedBy: text('granted_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('user_roles_user_role_idx').on(table.userId, table.role),
    index('user_roles_user_idx').on(table.userId),
  ]
);

// ---------------------------------------------------------------------------
// 13. User Sessions Table (Server-side opaque session storage)
// ---------------------------------------------------------------------------
export const userSessions = pgTable(
  'user_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('user_sessions_token_hash_idx').on(table.tokenHash),
    index('user_sessions_user_idx').on(table.userId),
  ]
);

// ---------------------------------------------------------------------------
// 14. Password Reset Tokens Table
// ---------------------------------------------------------------------------
export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('password_reset_token_hash_idx').on(table.tokenHash),
    index('password_reset_user_idx').on(table.userId),
  ]
);

// ---------------------------------------------------------------------------
// 15. Onboarding Applications Table (Controlled Developer & Agent Approval)
// ---------------------------------------------------------------------------
export const onboardingApplications = pgTable(
  'onboarding_applications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    applicationType: text('application_type').notNull(), // 'DEVELOPER' | 'AGENT'
    companyOrAgencyName: text('company_or_agency_name').notNull(),
    contactPerson: text('contact_person').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    licenseOrRcNumber: text('license_or_rc_number'),
    estateOrExperienceDetails: text('estate_or_experience_details').notNull(),
    documentSummary: text('document_summary'),
    targetDeveloperId: text('target_developer_id'),
    status: text('status').notNull().default('PENDING_REVIEW'), // 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED'
    reviewedBy: text('reviewed_by'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    reviewNotes: text('review_notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('onboarding_status_idx').on(table.status),
    index('onboarding_email_idx').on(table.email),
    index('onboarding_type_idx').on(table.applicationType),
  ]
);

// ---------------------------------------------------------------------------
// 16. Client Allocations Table (Company-Assigned Immutable Property & Payment Records)
// ---------------------------------------------------------------------------
export const clientAllocations = pgTable(
  'client_allocations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    developerId: text('developer_id')
      .notNull()
      .references(() => developers.id, { onDelete: 'restrict' }),
    estateId: text('estate_id').notNull(),
    estateName: text('estate_name').notNull(),
    plotRef: text('plot_ref').notNull(),
    plotSizeSqm: integer('plot_size_sqm').notNull(),
    dimensions: text('dimensions').notNull(),
    agreedPrice: numeric('agreed_price', { precision: 15, scale: 2 }).notNull(),
    amountPaid: numeric('amount_paid', { precision: 15, scale: 2 }).notNull(),
    outstandingBalance: numeric('outstanding_balance', { precision: 15, scale: 2 }).notNull(),
    paymentPlan: text('payment_plan').notNull().default('Outright'),
    paymentStatus: text('payment_status').notNull().default('VERIFIED_DEPOSIT'),
    allocationStatus: text('allocation_status').notNull().default('PROVISIONAL_ALLOCATION'),
    passportId: text('passport_id').notNull().unique(),
    assignedBy: text('assigned_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('client_allocations_user_idx').on(table.userId),
    index('client_allocations_developer_idx').on(table.developerId),
  ]
);

// ---------------------------------------------------------------------------
// 17. Visitor & AI Lead Follow-Up Notifications Table
// ---------------------------------------------------------------------------
export const visitorNotifications = pgTable(
  'visitor_notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    developerId: text('developer_id'),
    visitorSessionId: text('visitor_session_id').notNull(),
    visitorName: text('visitor_name').notNull().default('Marketplace Visitor'),
    visitorContact: text('visitor_contact'),
    pageVisited: text('page_visited').notNull(),
    estateId: text('estate_id'),
    estateName: text('estate_name'),
    eventType: text('event_type').notNull().default('SITE_VISIT'), // 'SITE_VISIT' | 'ESTATE_VIEW' | 'DOCUMENT_INSPECTION' | 'ENQUIRY_SUBMITTED' | 'AI_AUTO_FOLLOWUP'
    aiFollowedUp: boolean('ai_followed_up').notNull().default(false),
    aiFollowupChannel: text('ai_followup_channel'),
    aiFollowupMessage: text('ai_followup_message'),
    leadScore: integer('lead_score').notNull().default(65),
    followUpStatus: text('follow_up_status').notNull().default('NEW'), // 'NEW' | 'AI_FOLLOWED_UP' | 'HUMAN_FOLLOWED_UP'
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('visitor_notif_dev_idx').on(table.developerId),
    index('visitor_notif_status_idx').on(table.followUpStatus),
    index('visitor_notif_created_idx').on(table.createdAt),
  ]
);

// ---------------------------------------------------------------------------
// Drizzle Relations Declarations
// ---------------------------------------------------------------------------
export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(developerMemberships),
  roles: many(userRoles),
  sessions: many(userSessions),
  onboardingApplications: many(onboardingApplications),
}));

export const developersRelations = relations(developers, ({ many }) => ({
  memberships: many(developerMemberships),
  estates: many(estates),
  plots: many(plots),
  leads: many(leads),
  reservations: many(reservations),
  payments: many(paymentRecords),
}));

export const estatesRelations = relations(estates, ({ one, many }) => ({
  developer: one(developers, {
    fields: [estates.developerId],
    references: [developers.id],
  }),
  plots: many(plots),
  leads: many(leads),
  reservations: many(reservations),
  payments: many(paymentRecords),
}));

export const plotsRelations = relations(plots, ({ one, many }) => ({
  estate: one(estates, {
    fields: [plots.estateId],
    references: [estates.id],
  }),
  developer: one(developers, {
    fields: [plots.developerId],
    references: [developers.id],
  }),
  reservations: many(reservations),
  payments: many(paymentRecords),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  developer: one(developers, {
    fields: [leads.developerId],
    references: [developers.id],
  }),
  estate: one(estates, {
    fields: [leads.estateId],
    references: [estates.id],
  }),
  interactions: many(leadInteractions),
  viewings: many(viewingAppointments),
}));

export const leadInteractionsRelations = relations(leadInteractions, ({ one }) => ({
  lead: one(leads, {
    fields: [leadInteractions.leadId],
    references: [leads.id],
  }),
}));

export const viewingAppointmentsRelations = relations(viewingAppointments, ({ one }) => ({
  lead: one(leads, {
    fields: [viewingAppointments.leadId],
    references: [leads.id],
  }),
  estate: one(estates, {
    fields: [viewingAppointments.estateId],
    references: [estates.id],
  }),
  developer: one(developers, {
    fields: [viewingAppointments.developerId],
    references: [developers.id],
  }),
}));

export const reservationsRelations = relations(reservations, ({ one }) => ({
  plot: one(plots, {
    fields: [reservations.plotId],
    references: [plots.id],
  }),
  estate: one(estates, {
    fields: [reservations.estateId],
    references: [estates.id],
  }),
  developer: one(developers, {
    fields: [reservations.developerId],
    references: [developers.id],
  }),
}));

export const paymentRecordsRelations = relations(paymentRecords, ({ one }) => ({
  plot: one(plots, {
    fields: [paymentRecords.plotId],
    references: [plots.id],
  }),
  estate: one(estates, {
    fields: [paymentRecords.estateId],
    references: [estates.id],
  }),
  developer: one(developers, {
    fields: [paymentRecords.developerId],
    references: [developers.id],
  }),
}));
