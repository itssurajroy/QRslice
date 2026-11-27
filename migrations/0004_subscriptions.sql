-- SUBSCRIPTIONS & MULTI-PROFILE MIGRATION
-- Defines public.subscriptions table for billing lifecycle, gateway tracking, and entitlement quotas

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

CREATE POLICY "user read own subscriptions" ON public.subscriptions
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- ENHANCED PROFILES GUARD TRIGGER
-- Enforces multi-profile quotas: 3 profiles for Business, 1 for Free/Pro
CREATE OR REPLACE FUNCTION public.profiles_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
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

    -- Query active subscription tier if any
    SELECT plan INTO sub_plan FROM public.subscriptions
    WHERE user_id = NEW.user_id AND status = 'active'
    ORDER BY CASE plan WHEN 'business' THEN 0 WHEN 'pro' THEN 1 ELSE 2 END
    LIMIT 1;

    IF coalesce(auth.role(),'') <> 'service_role' THEN
      IF sub_plan = 'business' OR inherited = '2' THEN
        NEW.plan := 'business';
      ELSIF sub_plan = 'pro' OR inherited = '1' THEN
        NEW.plan := 'pro';
      ELSE
        NEW.plan := 'free';
      END IF;
      NEW.custom_domain := NULL;
      NEW.active := true;
    END IF;

    -- Quota enforcement: Business allows up to 3 profiles, Free/Pro allows 1
    IF n >= (CASE NEW.plan WHEN 'business' THEN 3 ELSE 1 END) THEN
      RAISE EXCEPTION 'Profile limit reached for your plan';
    END IF;
  ELSE
    IF coalesce(auth.role(),'') <> 'service_role' THEN
      NEW.plan := OLD.plan;
      NEW.user_id := OLD.user_id;
      NEW.active := OLD.active;
    END IF;
    NEW.updated_at := now();
  END IF;

  IF NEW.plan NOT IN ('free','pro','business') THEN
    RAISE EXCEPTION 'Invalid plan';
  END IF;

  IF NEW.plan = 'free' THEN
    IF TG_OP = 'UPDATE' AND NEW.theme IS DISTINCT FROM OLD.theme AND NEW.theme NOT IN ('violet','violet-ink','lavender') THEN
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
