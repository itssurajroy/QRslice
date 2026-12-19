-- Migration 0008: Backend Hardening — Payment Idempotency Constraints & High-Performance Indexes
-- Safe & idempotent: can be applied cleanly on both fresh and existing databases without downtime.

-- 1. Payment & Store Idempotency Unique Constraints (Fulfil-Exactly-Once DB guard)
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_razorpay_order_id
  ON public.orders (razorpay_order_id)
  WHERE razorpay_order_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_razorpay_payment_id
  ON public.orders (razorpay_payment_id)
  WHERE razorpay_payment_id IS NOT NULL;

-- 2. Store Catalog & Discount Uniqueness
CREATE UNIQUE INDEX IF NOT EXISTS uq_products_profile_slug
  ON public.products (profile_id, slug)
  WHERE slug IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_discount_codes_profile_code
  ON public.discount_codes (profile_id, upper(code));

-- 3. Order, Payout & Fulfilment Performance Indexes
CREATE INDEX IF NOT EXISTS idx_orders_profile_status_created
  ON public.orders (profile_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_pending_created
  ON public.orders (created_at DESC)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_orders_buyer_email_paid
  ON public.orders (buyer_email, created_at DESC)
  WHERE status = 'paid';

CREATE INDEX IF NOT EXISTS idx_products_profile_slug_status
  ON public.products (profile_id, slug, status);

CREATE INDEX IF NOT EXISTS idx_product_files_product_pos
  ON public.product_files (product_id, position);

CREATE INDEX IF NOT EXISTS idx_download_tokens_order_id
  ON public.download_tokens (order_id);

CREATE INDEX IF NOT EXISTS idx_payouts_profile_status_requested
  ON public.payouts (profile_id, status, requested_at DESC);

-- 4. High-Volume Telemetry & Dynamic QR Performance Indexes
CREATE INDEX IF NOT EXISTS idx_block_events_profile_type_created
  ON public.block_events (profile_id, type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_dynamic_qr_scans_qr_scanned
  ON public.dynamic_qr_scans (qr_id, scanned_at DESC);

CREATE INDEX IF NOT EXISTS idx_dynamic_qr_scans_profile_scanned
  ON public.dynamic_qr_scans (profile_id, scanned_at DESC);
