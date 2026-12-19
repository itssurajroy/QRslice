-- Migration 0006: Digital Store, Payout Settings, Product Files, Download Tokens, and Discount Codes

-- 1. Extend products table with Gumroad-style fields
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS creator_id uuid;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS cover_url text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS summary text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS pay_what_you_want boolean NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS min_price_inr integer;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS suggested_price_inr integer;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'published';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Drop overly restrictive constraints if present
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_desc_len;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_price_check;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_price_inr_check;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_price_inr_min;
ALTER TABLE public.products ADD CONSTRAINT products_price_inr_min CHECK (price_inr >= 0);

-- 2. Create product_files table
CREATE TABLE IF NOT EXISTS public.product_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  storage_path text NOT NULL,
  size_bytes bigint,
  mime_type text,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_files TO authenticated;
GRANT ALL ON public.product_files TO service_role;
ALTER TABLE public.product_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner manage product_files" ON public.product_files;
CREATE POLICY "owner manage product_files" ON public.product_files
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND public.owns_profile(p.profile_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND public.owns_profile(p.profile_id)));

-- 3. Extend orders table
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS buyer_name text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS gateway_fee_inr integer NOT NULL DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS creator_amount_inr integer NOT NULL DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS razorpay_order_id text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS razorpay_payment_id text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS discount_code_id uuid;

-- 4. Create download_tokens table
CREATE TABLE IF NOT EXISTS public.download_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  downloads_used integer NOT NULL DEFAULT 0,
  max_downloads integer NOT NULL DEFAULT 5,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.download_tokens TO service_role;
ALTER TABLE public.download_tokens ENABLE ROW LEVEL SECURITY;

-- 5. Create payout_settings table
CREATE TABLE IF NOT EXISTS public.payout_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  account_type text NOT NULL DEFAULT 'individual' CHECK (account_type IN ('individual', 'business')),
  method text NOT NULL CHECK (method IN ('bank', 'upi')),
  account_holder_name text NOT NULL,
  bank_account_number text,
  ifsc text,
  upi_id text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.payout_settings TO authenticated;
GRANT ALL ON public.payout_settings TO service_role;
ALTER TABLE public.payout_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner read payout_settings" ON public.payout_settings;
CREATE POLICY "owner read payout_settings" ON public.payout_settings
  FOR SELECT TO authenticated
  USING (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner write payout_settings" ON public.payout_settings;
CREATE POLICY "owner write payout_settings" ON public.payout_settings
  FOR ALL TO authenticated
  USING (public.owns_profile(profile_id))
  WITH CHECK (public.owns_profile(profile_id));

-- 6. Create payouts table
CREATE TABLE IF NOT EXISTS public.payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount_inr integer NOT NULL CHECK (amount_inr >= 50000), -- minimum 50000 paise = 500 INR
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'processing', 'paid', 'rejected')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  note text
);

GRANT SELECT, INSERT ON public.payouts TO authenticated;
GRANT ALL ON public.payouts TO service_role;
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner read payouts" ON public.payouts;
CREATE POLICY "owner read payouts" ON public.payouts
  FOR SELECT TO authenticated
  USING (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner insert payouts" ON public.payouts;
CREATE POLICY "owner insert payouts" ON public.payouts
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_profile(profile_id));

-- 7. Create discount_codes table
CREATE TABLE IF NOT EXISTS public.discount_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  code text NOT NULL,
  percent_off integer NOT NULL CHECK (percent_off BETWEEN 1 AND 100),
  max_redemptions integer,
  redemptions_used integer NOT NULL DEFAULT 0,
  expires_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.discount_codes TO authenticated;
GRANT ALL ON public.discount_codes TO service_role;
ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner manage discount_codes" ON public.discount_codes;
CREATE POLICY "owner manage discount_codes" ON public.discount_codes
  FOR ALL TO authenticated
  USING (public.owns_profile(profile_id))
  WITH CHECK (public.owns_profile(profile_id));
