-- Migration 0009: Security Hardening, Schema Consolidation & Persistence Parity
-- Canonical migration extending drizzle/migrations/0000..0008.
-- Safe & idempotent: can be applied cleanly on both fresh and existing databases.

-- 1. Extend app_role enum with 'moderator'
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'moderator';

-- 2. Consolidate tables previously only present in legacy migrations/0001..0004
CREATE TABLE IF NOT EXISTS public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  utm_source text DEFAULT 'qrslice',
  utm_medium text DEFAULT 'qr',
  utm_campaign text,
  utm_term text,
  utm_content text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS campaigns_profile_idx ON public.campaigns(profile_id);
CREATE INDEX IF NOT EXISTS campaigns_slug_idx ON public.campaigns(profile_id, slug);

GRANT SELECT ON public.campaigns TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;
GRANT ALL ON public.campaigns TO service_role;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public read active campaigns" ON public.campaigns;
CREATE POLICY "public read active campaigns" ON public.campaigns
  FOR SELECT TO anon, authenticated
  USING (is_active = true AND public.profile_public(profile_id));

DROP POLICY IF EXISTS "owner select campaigns" ON public.campaigns;
CREATE POLICY "owner select campaigns" ON public.campaigns
  FOR SELECT TO authenticated
  USING (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner insert campaigns" ON public.campaigns;
CREATE POLICY "owner insert campaigns" ON public.campaigns
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner update campaigns" ON public.campaigns;
CREATE POLICY "owner update campaigns" ON public.campaigns
  FOR UPDATE TO authenticated
  USING (public.owns_profile(profile_id))
  WITH CHECK (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner delete campaigns" ON public.campaigns;
CREATE POLICY "owner delete campaigns" ON public.campaigns
  FOR DELETE TO authenticated
  USING (public.owns_profile(profile_id));

CREATE TABLE IF NOT EXISTS public.dynamic_qrs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES public.campaigns(id) ON DELETE SET NULL,
  code text NOT NULL UNIQUE,
  destination_url text NOT NULL,
  title text NOT NULL DEFAULT 'Untitled QR',
  qr_style jsonb DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT code_format CHECK (code ~ '^[a-zA-Z0-9_-]{3,64}$')
);

ALTER TABLE public.dynamic_qrs
  ADD COLUMN IF NOT EXISTS campaign_id uuid REFERENCES public.campaigns(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS dynamic_qrs_profile_idx ON public.dynamic_qrs(profile_id);
CREATE INDEX IF NOT EXISTS dynamic_qrs_code_idx ON public.dynamic_qrs(code);
CREATE INDEX IF NOT EXISTS dynamic_qrs_campaign_idx ON public.dynamic_qrs(campaign_id);

GRANT SELECT ON public.dynamic_qrs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dynamic_qrs TO authenticated;
GRANT ALL ON public.dynamic_qrs TO service_role;
ALTER TABLE public.dynamic_qrs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public read active dynamic_qrs" ON public.dynamic_qrs;
CREATE POLICY "public read active dynamic_qrs" ON public.dynamic_qrs
  FOR SELECT TO anon, authenticated
  USING (is_active = true AND public.profile_public(profile_id));

DROP POLICY IF EXISTS "owner select dynamic_qrs" ON public.dynamic_qrs;
CREATE POLICY "owner select dynamic_qrs" ON public.dynamic_qrs
  FOR SELECT TO authenticated
  USING (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner insert dynamic_qrs" ON public.dynamic_qrs;
CREATE POLICY "owner insert dynamic_qrs" ON public.dynamic_qrs
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner update dynamic_qrs" ON public.dynamic_qrs;
CREATE POLICY "owner update dynamic_qrs" ON public.dynamic_qrs
  FOR UPDATE TO authenticated
  USING (public.owns_profile(profile_id))
  WITH CHECK (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner delete dynamic_qrs" ON public.dynamic_qrs;
CREATE POLICY "owner delete dynamic_qrs" ON public.dynamic_qrs
  FOR DELETE TO authenticated
  USING (public.owns_profile(profile_id));

CREATE TABLE IF NOT EXISTS public.dynamic_qr_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_id uuid REFERENCES public.dynamic_qrs(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  code text NOT NULL,
  user_agent text,
  device_type text,
  referrer text,
  ip_hash text,
  scanned_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS dynamic_qr_scans_qr_idx ON public.dynamic_qr_scans(qr_id);
CREATE INDEX IF NOT EXISTS dynamic_qr_scans_profile_idx ON public.dynamic_qr_scans(profile_id);
CREATE INDEX IF NOT EXISTS dynamic_qr_scans_ip_hash_idx ON public.dynamic_qr_scans(ip_hash);

GRANT SELECT ON public.dynamic_qr_scans TO authenticated;
GRANT ALL ON public.dynamic_qr_scans TO service_role;
ALTER TABLE public.dynamic_qr_scans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner select dynamic_qr_scans" ON public.dynamic_qr_scans;
CREATE POLICY "owner select dynamic_qr_scans" ON public.dynamic_qr_scans
  FOR SELECT TO authenticated
  USING (public.owns_profile(profile_id));

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  plan text NOT NULL CHECK (plan IN ('pro', 'business')),
  billing_cycle text NOT NULL CHECK (billing_cycle IN ('monthly', 'annual')),
  gateway text NOT NULL DEFAULT 'razorpay',
  gateway_subscription_id text,
  gateway_customer_id text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'cancelled', 'expired')),
  current_period_start timestamptz DEFAULT now(),
  current_period_end timestamptz,
  amount_inr numeric NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS subscriptions_user_idx ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS subscriptions_profile_idx ON public.subscriptions(profile_id);
CREATE INDEX IF NOT EXISTS subscriptions_gateway_sub_idx ON public.subscriptions(gateway_subscription_id);
CREATE INDEX IF NOT EXISTS subscriptions_status_idx ON public.subscriptions(status);

GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user read own subscriptions" ON public.subscriptions;
CREATE POLICY "user read own subscriptions" ON public.subscriptions
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- 3. Ensure profile badge columns exist & remove hardcoded email trigger backdoor
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS verified_badge text DEFAULT 'none' CHECK (verified_badge IN ('none', 'blue', 'gold'));
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS verified_category text;

-- Replace legacy assign_qrslice_role() so new users always default to 'user'
-- (privileged roles are managed explicitly in public.user_roles)
CREATE OR REPLACE FUNCTION public.assign_qrslice_role() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user'::public.app_role)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 4. Sync reserved usernames with all application static routes
CREATE OR REPLACE FUNCTION public.is_reserved_username(u text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT lower(coalesce(u, '')) = ANY(ARRAY[
    'admin',
    'moderator',
    'support',
    'help',
    'api',
    'auth',
    'dashboard',
    'sign-in',
    'sign-up',
    'signin',
    'signup',
    'login',
    'logout',
    'forgot-password',
    'reset-password',
    'qrslice',
    'linktree',
    'pricing',
    'features',
    'about',
    'contact',
    'blog',
    'tools',
    'terms',
    'privacy',
    'refund-policy',
    'cookie-policy',
    'settings',
    'static',
    'public',
    'www',
    'media-kit',
    'store',
    'r',
    's',
    'd'
  ]);
$$;

-- 5. Harden profiles_guard(): protect plan, custom_domain, active, user_id, and verification metadata
CREATE OR REPLACE FUNCTION public.profiles_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n int;
  inherited text;
  sub_plan text;
BEGIN
  NEW.username := lower(NEW.username);
  IF public.is_reserved_username(NEW.username) THEN
    RAISE EXCEPTION 'This username is reserved';
  END IF;

  IF TG_OP = 'INSERT' THEN
    SELECT count(*), max(CASE plan WHEN 'business' THEN 2 WHEN 'pro' THEN 1 ELSE 0 END)::text
    INTO n, inherited
    FROM public.profiles
    WHERE user_id = NEW.user_id;

    SELECT plan INTO sub_plan
    FROM public.subscriptions
    WHERE user_id = NEW.user_id AND status = 'active'
    ORDER BY CASE plan WHEN 'business' THEN 0 WHEN 'pro' THEN 1 ELSE 2 END
    LIMIT 1;

    IF coalesce(auth.role(), '') <> 'service_role' THEN
      IF sub_plan = 'business' OR inherited = '2' THEN
        NEW.plan := 'business';
      ELSIF sub_plan = 'pro' OR inherited = '1' THEN
        NEW.plan := 'pro';
      ELSE
        NEW.plan := 'free';
      END IF;
      NEW.custom_domain := NULL;
      NEW.active := true;
      NEW.verified_badge := 'none';
      NEW.verified_at := NULL;
      NEW.verified_category := NULL;
    END IF;

    IF n >= (CASE NEW.plan WHEN 'business' THEN 3 ELSE 1 END) THEN
      RAISE EXCEPTION 'Profile limit reached for your plan';
    END IF;
  ELSE
    IF coalesce(auth.role(), '') <> 'service_role' THEN
      NEW.plan := OLD.plan;
      NEW.user_id := OLD.user_id;
      NEW.active := OLD.active;
      NEW.verified_badge := OLD.verified_badge;
      NEW.verified_at := OLD.verified_at;
      NEW.verified_category := OLD.verified_category;
      IF NEW.plan <> 'business' THEN
        NEW.custom_domain := OLD.custom_domain;
      END IF;
    END IF;
    NEW.updated_at := now();
  END IF;

  IF NEW.plan NOT IN ('free', 'pro', 'business') THEN
    RAISE EXCEPTION 'Invalid plan';
  END IF;

  IF coalesce(NEW.verified_badge, 'none') NOT IN ('none', 'blue', 'gold') THEN
    RAISE EXCEPTION 'Invalid verified badge';
  END IF;

  IF NEW.plan = 'free' THEN
    IF TG_OP = 'UPDATE' AND NEW.theme IS DISTINCT FROM OLD.theme AND NEW.theme NOT IN ('violet', 'violet-ink', 'lavender') THEN
      RAISE EXCEPTION 'Pro theme';
    END IF;
    NEW.background := NULL;
    NEW.qr_color := NULL;
    NEW.remove_branding := false;
  END IF;

  IF NEW.plan <> 'business' THEN
    NEW.custom_domain := NULL;
  END IF;

  RETURN NEW;
END;
$$;

-- 6. Update blocks_type_check and blocks RLS policies to include 'seo', 'poll', 'announcement'
ALTER TABLE public.blocks DROP CONSTRAINT IF EXISTS blocks_type_check;
ALTER TABLE public.blocks ADD CONSTRAINT blocks_type_check CHECK (type IN (
  'link',
  'header',
  'image',
  'video',
  'audio',
  'social',
  'social_grid',
  'product',
  'upi',
  'email',
  'qr',
  'price_list',
  'countdown',
  'custom_html',
  'seo',
  'poll',
  'announcement'
));

ALTER POLICY "public read active blocks" ON public.blocks
  USING (
    (active AND public.profile_public(profile_id) AND (
      type NOT IN ('product', 'email', 'price_list', 'custom_html', 'audio', 'countdown')
      OR public.profile_paid(profile_id)
    ))
    OR public.owns_profile(profile_id)
  );

ALTER POLICY "owner insert blocks" ON public.blocks
  WITH CHECK (
    public.owns_profile(profile_id) AND (
      type NOT IN ('product', 'email', 'price_list', 'custom_html', 'audio', 'countdown')
      OR public.profile_paid(profile_id)
    )
  );

ALTER POLICY "owner update blocks" ON public.blocks
  USING (public.owns_profile(profile_id))
  WITH CHECK (
    public.owns_profile(profile_id) AND (
      type NOT IN ('product', 'email', 'price_list', 'custom_html', 'audio', 'countdown')
      OR public.profile_paid(profile_id)
      OR NOT active
    )
  );

-- 7. Harden products public RLS & anon column grants (never expose file_url to anon)
ALTER POLICY "public read products" ON public.products
  USING (
    status = 'published'
    AND public.profile_public(profile_id)
    AND public.profile_paid(profile_id)
  );

REVOKE SELECT ON public.products FROM anon;
GRANT SELECT (
  id,
  profile_id,
  creator_id,
  title,
  slug,
  summary,
  price_inr,
  pay_what_you_want,
  min_price_inr,
  suggested_price_inr,
  description,
  image_url,
  cover_url,
  payment_url,
  status,
  created_at,
  updated_at
) ON public.products TO anon;

-- 8. Harden payout_settings & payouts RLS + triggers so creators cannot self-approve or forge paid rows
DROP POLICY IF EXISTS "owner write payout_settings" ON public.payout_settings;
DROP POLICY IF EXISTS "owner insert payout_settings" ON public.payout_settings;
DROP POLICY IF EXISTS "owner update payout_settings" ON public.payout_settings;

CREATE POLICY "owner insert payout_settings" ON public.payout_settings
  FOR INSERT TO authenticated
  WITH CHECK (
    public.owns_profile(profile_id)
    AND status = 'pending'
    AND reviewed_by IS NULL
  );

CREATE POLICY "owner update payout_settings" ON public.payout_settings
  FOR UPDATE TO authenticated
  USING (public.owns_profile(profile_id))
  WITH CHECK (
    public.owns_profile(profile_id)
    AND status = 'pending'
    AND reviewed_by IS NULL
  );

CREATE OR REPLACE FUNCTION public.payout_settings_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' THEN
    NEW.status := 'pending';
    NEW.reviewed_by := NULL;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS payout_settings_guard_trg ON public.payout_settings;
CREATE TRIGGER payout_settings_guard_trg
  BEFORE INSERT OR UPDATE ON public.payout_settings
  FOR EACH ROW EXECUTE FUNCTION public.payout_settings_guard();

DROP POLICY IF EXISTS "owner insert payouts" ON public.payouts;
CREATE POLICY "owner insert payouts" ON public.payouts
  FOR INSERT TO authenticated
  WITH CHECK (
    public.owns_profile(profile_id)
    AND status = 'requested'
    AND paid_at IS NULL
  );

CREATE OR REPLACE FUNCTION public.payouts_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.status := 'requested';
      NEW.paid_at := NULL;
    ELSE
      NEW.status := OLD.status;
      NEW.paid_at := OLD.paid_at;
      NEW.amount_inr := OLD.amount_inr;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS payouts_guard_trg ON public.payouts;
CREATE TRIGGER payouts_guard_trg
  BEFORE INSERT OR UPDATE ON public.payouts
  FOR EACH ROW EXECUTE FUNCTION public.payouts_guard();

-- 9. Persistent operational & community tables (replacing ephemeral local JSON caches)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id text PRIMARY KEY DEFAULT 'default',
  maintenance_mode boolean NOT NULL DEFAULT false,
  signups_allowed boolean NOT NULL DEFAULT true,
  announcement_banner jsonb NOT NULL DEFAULT '{"active":false,"message":"","type":"info"}'::jsonb,
  plan_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  trial_config jsonb NOT NULL DEFAULT '{"free":0,"pro":7,"business":14}'::jsonb,
  draft_plans jsonb NOT NULL DEFAULT '[]'::jsonb,
  coupons jsonb NOT NULL DEFAULT '[]'::jsonb,
  announcements jsonb NOT NULL DEFAULT '[]'::jsonb,
  user_notes jsonb NOT NULL DEFAULT '{}'::jsonb,
  failed_signins jsonb NOT NULL DEFAULT '[]'::jsonb,
  admin_sessions jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.platform_settings TO service_role;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

INSERT INTO public.platform_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.support_messages (
  id text PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text,
  user_email text NOT NULL,
  category text NOT NULL DEFAULT 'support',
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'answered', 'closed')),
  replies jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_messages_user_created
  ON public.support_messages (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_messages_status_created
  ON public.support_messages (status, created_at DESC);

GRANT SELECT ON public.support_messages TO authenticated;
GRANT ALL ON public.support_messages TO service_role;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users read own support_messages" ON public.support_messages;
CREATE POLICY "users read own support_messages" ON public.support_messages
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.profile_reports (
  id text PRIMARY KEY,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  username text NOT NULL,
  reason text NOT NULL,
  reporter_email text NOT NULL,
  details text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profile_reports_status_created
  ON public.profile_reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profile_reports_profile_id
  ON public.profile_reports (profile_id);

GRANT ALL ON public.profile_reports TO service_role;
ALTER TABLE public.profile_reports ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id text PRIMARY KEY,
  action text NOT NULL,
  actor text NOT NULL,
  target text NOT NULL,
  details text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created
  ON public.admin_audit_logs (created_at DESC);

GRANT ALL ON public.admin_audit_logs TO service_role;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  block_id uuid NOT NULL REFERENCES public.blocks(id) ON DELETE CASCADE,
  option_id text NOT NULL,
  voter_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (block_id, voter_hash)
);

CREATE INDEX IF NOT EXISTS idx_poll_votes_block_option
  ON public.poll_votes (block_id, option_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_profile
  ON public.poll_votes (profile_id);

GRANT SELECT ON public.poll_votes TO authenticated;
GRANT ALL ON public.poll_votes TO service_role;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner read poll_votes" ON public.poll_votes;
CREATE POLICY "owner read poll_votes" ON public.poll_votes
  FOR SELECT TO authenticated
  USING (public.owns_profile(profile_id));

CREATE INDEX IF NOT EXISTS verification_requests_user_idx
  ON public.verification_requests (user_id);
