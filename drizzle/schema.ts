import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const appRoleEnum = pgEnum("app_role", ["admin", "moderator", "user"]);

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull(),
    username: text("username").notNull().unique(),
    displayName: text("display_name").notNull().default(""),
    bio: text("bio").notNull().default(""),
    avatarUrl: text("avatar_url"),
    theme: text("theme").notNull().default("violet"),
    background: text("background"),
    upiId: text("upi_id"),
    instagram: text("instagram"),
    youtube: text("youtube"),
    xUrl: text("x_url"),
    linkedin: text("linkedin"),
    plan: text("plan").notNull().default("free"),
    customDomain: text("custom_domain"),
    active: boolean("active").notNull().default(true),
    removeBranding: boolean("remove_branding").notNull().default(true),
    qrColor: text("qr_color"),
    verifiedBadge: text("verified_badge").default("none"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verifiedCategory: text("verified_category"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("profiles_user_idx").on(table.userId)],
);

export const userRoles = pgTable("user_roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().unique(),
  role: appRoleEnum("role").notNull().default("user"),
  suspended: boolean("suspended").notNull().default(false),
});

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    creatorId: uuid("creator_id"),
    title: text("title").notNull(),
    slug: text("slug"),
    summary: text("summary"),
    description: text("description").notNull().default(""),
    priceInr: integer("price_inr").notNull(),
    payWhatYouWant: boolean("pay_what_you_want").notNull().default(false),
    minPriceInr: integer("min_price_inr"),
    suggestedPriceInr: integer("suggested_price_inr"),
    imageUrl: text("image_url"),
    coverUrl: text("cover_url"),
    fileUrl: text("file_url"),
    paymentUrl: text("payment_url"),
    status: text("status").notNull().default("published"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_products_profile_slug_status").on(table.profileId, table.slug, table.status),
  ],
);

export const productFiles = pgTable(
  "product_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    storagePath: text("storage_path").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }),
    mimeType: text("mime_type"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_product_files_product_pos").on(table.productId, table.position)],
);

export const blocks = pgTable(
  "blocks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title"),
    url: text("url"),
    imageUrl: text("image_url"),
    priceInr: integer("price_inr"),
    productId: uuid("product_id").references(() => products.id, { onDelete: "cascade" }),
    data: jsonb("data").notNull().default({}),
    position: integer("position").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("blocks_profile_pos_idx").on(table.profileId, table.position)],
);

export const blockEvents = pgTable(
  "block_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    blockId: uuid("block_id").references(() => blocks.id, { onDelete: "set null" }),
    type: text("type").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("block_events_profile_idx").on(table.profileId, table.createdAt),
    index("idx_block_events_profile_type_created").on(table.profileId, table.type, table.createdAt),
  ],
);

export const leads = pgTable("leads", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    buyerEmail: text("buyer_email"),
    buyerName: text("buyer_name"),
    amountInr: integer("amount_inr").notNull().default(0),
    gatewayFeeInr: integer("gateway_fee_inr").notNull().default(0),
    creatorAmountInr: integer("creator_amount_inr").notNull().default(0),
    razorpayOrderId: text("razorpay_order_id"),
    razorpayPaymentId: text("razorpay_payment_id"),
    discountCodeId: uuid("discount_code_id"),
    status: text("status").notNull().default("paid"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_orders_profile_status_created").on(table.profileId, table.status, table.createdAt),
  ],
);

export const downloadTokens = pgTable(
  "download_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    downloadsUsed: integer("downloads_used").notNull().default(0),
    maxDownloads: integer("max_downloads").notNull().default(5),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_download_tokens_order_id").on(table.orderId)],
);

export const payoutSettings = pgTable("payout_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id")
    .notNull()
    .unique()
    .references(() => profiles.id, { onDelete: "cascade" }),
  accountType: text("account_type").notNull().default("individual"),
  method: text("method").notNull(),
  accountHolderName: text("account_holder_name").notNull(),
  bankAccountNumber: text("bank_account_number"),
  ifsc: text("ifsc"),
  upiId: text("upi_id"),
  status: text("status").notNull().default("pending"),
  reviewedBy: uuid("reviewed_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const payouts = pgTable(
  "payouts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    creatorId: uuid("creator_id"),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    amountInr: integer("amount_inr").notNull(),
    status: text("status").notNull().default("requested"),
    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    note: text("note"),
  },
  (table) => [
    index("idx_payouts_profile_status_requested").on(
      table.profileId,
      table.status,
      table.requestedAt,
    ),
  ],
);

export const discountCodes = pgTable("discount_codes", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  percentOff: integer("percent_off").notNull(),
  maxRedemptions: integer("max_redemptions"),
  redemptionsUsed: integer("redemptions_used").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mediaKits = pgTable("media_kits", {
  profileId: uuid("profile_id")
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  niche: text("niche"),
  location: text("location"),
  languages: text("languages"),
  instagramFollowers: integer("instagram_followers"),
  youtubeSubscribers: integer("youtube_subscribers"),
  xFollowers: integer("x_followers"),
  linkedinFollowers: integer("linkedin_followers"),
  avgViews: integer("avg_views"),
  engagementRate: numeric("engagement_rate", { precision: 5, scale: 2 }),
  ratePost: integer("rate_post"),
  rateReel: integer("rate_reel"),
  rateVideo: integer("rate_video"),
  rateStory: integer("rate_story"),
  contactEmail: text("contact_email"),
  pastBrands: text("past_brands"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const campaigns = pgTable(
  "campaigns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    utmSource: text("utm_source").default("qrslice"),
    utmMedium: text("utm_medium").default("qr"),
    utmCampaign: text("utm_campaign"),
    utmTerm: text("utm_term"),
    utmContent: text("utm_content"),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index("campaigns_profile_idx").on(table.profileId),
    index("campaigns_slug_idx").on(table.profileId, table.slug),
  ],
);

export const dynamicQrs = pgTable(
  "dynamic_qrs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    campaignId: uuid("campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
    code: text("code").notNull().unique(),
    destinationUrl: text("destination_url").notNull(),
    title: text("title").notNull().default("Untitled QR"),
    qrStyle: jsonb("qr_style").default({}),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index("dynamic_qrs_profile_idx").on(table.profileId),
    index("dynamic_qrs_code_idx").on(table.code),
    index("dynamic_qrs_campaign_idx").on(table.campaignId),
  ],
);

export const dynamicQrScans = pgTable(
  "dynamic_qr_scans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    qrId: uuid("qr_id").references(() => dynamicQrs.id, { onDelete: "cascade" }),
    profileId: uuid("profile_id").references(() => profiles.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    userAgent: text("user_agent"),
    deviceType: text("device_type"),
    referrer: text("referrer"),
    ipHash: text("ip_hash"),
    scannedAt: timestamp("scanned_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("dynamic_qr_scans_qr_idx").on(table.qrId),
    index("dynamic_qr_scans_profile_idx").on(table.profileId),
    index("dynamic_qr_scans_ip_hash_idx").on(table.ipHash),
  ],
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull(),
    profileId: uuid("profile_id").references(() => profiles.id, { onDelete: "set null" }),
    plan: text("plan").notNull(),
    billingCycle: text("billing_cycle").notNull(),
    gateway: text("gateway").notNull().default("razorpay"),
    gatewaySubscriptionId: text("gateway_subscription_id"),
    gatewayCustomerId: text("gateway_customer_id"),
    status: text("status").notNull().default("active"),
    currentPeriodStart: timestamp("current_period_start", { withTimezone: true }).defaultNow(),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    amountInr: numeric("amount_inr").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index("subscriptions_user_idx").on(table.userId),
    index("subscriptions_profile_idx").on(table.profileId),
    index("subscriptions_gateway_sub_idx").on(table.gatewaySubscriptionId),
    index("subscriptions_status_idx").on(table.status),
  ],
);

export const rateHits = pgTable(
  "rate_hits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    hits: integer("hits").notNull().default(1),
  },
  (table) => [primaryKey({ columns: [table.key, table.windowStart] })],
);

export const verificationRequests = pgTable(
  "verification_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull(),
    requestedBadge: text("requested_badge").notNull().default("blue"),
    category: text("category").notNull(),
    evidenceUrl: text("evidence_url"),
    notes: text("notes"),
    status: text("status").notNull().default("pending"),
    reviewedBy: text("reviewed_by"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("verification_requests_profile_idx").on(table.profileId),
    index("verification_requests_status_idx").on(table.status),
    index("verification_requests_user_idx").on(table.userId),
  ],
);

export const platformSettings = pgTable("platform_settings", {
  id: text("id").primaryKey().default("default"),
  maintenanceMode: boolean("maintenance_mode").notNull().default(false),
  signupsAllowed: boolean("signups_allowed").notNull().default(true),
  announcementBanner: jsonb("announcement_banner")
    .notNull()
    .default({ active: false, message: "", type: "info" }),
  planConfig: jsonb("plan_config").notNull().default({}),
  trialConfig: jsonb("trial_config").notNull().default({ free: 0, pro: 7, business: 14 }),
  draftPlans: jsonb("draft_plans").notNull().default([]),
  coupons: jsonb("coupons").notNull().default([]),
  announcements: jsonb("announcements").notNull().default([]),
  userNotes: jsonb("user_notes").notNull().default({}),
  failedSignins: jsonb("failed_signins").notNull().default([]),
  adminSessions: jsonb("admin_sessions").notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const supportMessages = pgTable(
  "support_messages",
  {
    id: text("id").primaryKey(),
    userId: uuid("user_id"),
    name: text("name"),
    userEmail: text("user_email").notNull(),
    category: text("category").notNull().default("support"),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    status: text("status").notNull().default("open"),
    replies: jsonb("replies").notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_support_messages_user_created").on(table.userId, table.createdAt),
    index("idx_support_messages_status_created").on(table.status, table.createdAt),
  ],
);

export const profileReports = pgTable(
  "profile_reports",
  {
    id: text("id").primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    username: text("username").notNull(),
    reason: text("reason").notNull(),
    reporterEmail: text("reporter_email").notNull(),
    details: text("details"),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_profile_reports_status_created").on(table.status, table.createdAt),
    index("idx_profile_reports_profile_id").on(table.profileId),
  ],
);

export const adminAuditLogs = pgTable(
  "admin_audit_logs",
  {
    id: text("id").primaryKey(),
    action: text("action").notNull(),
    actor: text("actor").notNull(),
    target: text("target").notNull(),
    details: text("details").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_admin_audit_logs_created").on(table.createdAt)],
);

export const pollVotes = pgTable(
  "poll_votes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    blockId: uuid("block_id")
      .notNull()
      .references(() => blocks.id, { onDelete: "cascade" }),
    optionId: text("option_id").notNull(),
    voterHash: text("voter_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("poll_votes_block_id_voter_hash_key").on(table.blockId, table.voterHash),
    index("idx_poll_votes_block_option").on(table.blockId, table.optionId),
    index("idx_poll_votes_profile").on(table.profileId),
  ],
);
