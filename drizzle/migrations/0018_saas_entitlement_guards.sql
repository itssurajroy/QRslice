-- Migration 0018: SaaS entitlement guards (proper-SaaS audit, 20 Dec 2026)
-- Safe & idempotent. Apply after 0015, 0016 and 0017 in the Supabase SQL
-- editor. Nothing here grants access; every change only closes a gap
-- between what the dashboard sells and what the database enforces.
--
-- 1. profiles_guard free-theme list was stale: it allowed only 3 themes
--    on Free, but the theme registry (src/lib/themes.ts) ships 12 free
--    classic themes, so Free users picking Porcelain/Blush/Ocean/etc.
--    were rejected with 'Pro theme'. The function below is migration
--    0009's guard with only the free-theme list corrected.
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
      AND (current_period_end IS NULL OR current_period_end > now())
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
    -- 12 free classic themes; keep in sync with FREE_THEMES in
    -- src/lib/themes.ts. Pro themes: aurora, nebula, prism,
    -- ultraviolet, noir-gold, retro-pop.
    IF TG_OP = 'UPDATE' AND NEW.theme IS DISTINCT FROM OLD.theme AND NEW.theme NOT IN (
      'violet', 'violet-ink', 'lavender', 'porcelain', 'blush', 'ocean',
      'mint', 'sunset', 'sand', 'midnight', 'mono', 'forest'
    ) THEN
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

-- 2. Countdown is a Business block in the dashboard, but block RLS only
--    required any paid plan, so a Pro account could insert one through
--    the API. Add a business check and tighten the three block policies.
CREATE OR REPLACE FUNCTION public.profile_business(_profile uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(SELECT 1 FROM public.profiles WHERE id = _profile AND plan = 'business');
$$;
REVOKE ALL ON FUNCTION public.profile_business(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.profile_business(uuid) TO anon, authenticated, service_role;

ALTER POLICY "public read active blocks" ON public.blocks
  USING (
    (active AND public.profile_public(profile_id) AND (
      (type NOT IN ('product', 'email', 'price_list', 'custom_html', 'audio', 'countdown')
        OR public.profile_paid(profile_id))
      AND (type <> 'countdown' OR public.profile_business(profile_id))
    ))
    OR public.owns_profile(profile_id)
  );

ALTER POLICY "owner insert blocks" ON public.blocks
  WITH CHECK (
    public.owns_profile(profile_id) AND (
      (type NOT IN ('product', 'email', 'price_list', 'custom_html', 'audio', 'countdown')
        OR public.profile_paid(profile_id))
      AND (type <> 'countdown' OR public.profile_business(profile_id))
    )
  );

ALTER POLICY "owner update blocks" ON public.blocks
  USING (public.owns_profile(profile_id))
  WITH CHECK (
    public.owns_profile(profile_id) AND (
      (
        (type NOT IN ('product', 'email', 'price_list', 'custom_html', 'audio', 'countdown')
          OR public.profile_paid(profile_id))
        AND (type <> 'countdown' OR public.profile_business(profile_id))
      )
      OR NOT active
    )
  );

-- 3. Dynamic QR codes and marketing campaigns are Business features.
--    Server functions now enforce that (src/lib/plan-gate.server.ts);
--    this trigger closes the direct-table path for authenticated
--    clients. Service-role writes (the server functions, after their
--    own plan/admin check) are exempt.
CREATE OR REPLACE FUNCTION public.business_feature_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF NOT public.profile_business(NEW.profile_id) THEN
    RAISE EXCEPTION 'This feature requires the Business plan';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS dynamic_qrs_business_guard_trg ON public.dynamic_qrs;
CREATE TRIGGER dynamic_qrs_business_guard_trg
  BEFORE INSERT OR UPDATE ON public.dynamic_qrs
  FOR EACH ROW EXECUTE FUNCTION public.business_feature_guard();
DROP TRIGGER IF EXISTS campaigns_business_guard_trg ON public.campaigns;
CREATE TRIGGER campaigns_business_guard_trg
  BEFORE INSERT OR UPDATE ON public.campaigns
  FOR EACH ROW EXECUTE FUNCTION public.business_feature_guard();

-- 4. Subscription expiry sweep. Paid access runs to the end of the paid
--    period (including after cancellation); once every paid period for
--    a user has ended, their profiles return to Free. Admin-granted
--    plans (no subscription row) and admin accounts are untouched.
--    Billing settings also reconciles lazily on read; this sweep covers
--    accounts that never open settings. Schedule it hourly with
--    pg_cron when the extension is available; otherwise run it from any
--    scheduler that can call the function with the service role.
CREATE OR REPLACE FUNCTION public.expire_subscriptions() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  changed integer;
BEGIN
  WITH expired_users AS (
    SELECT DISTINCT s.user_id
    FROM public.subscriptions s
    WHERE NOT EXISTS (
      SELECT 1 FROM public.subscriptions live
      WHERE live.user_id = s.user_id
        AND live.status IN ('active', 'cancelled')
        AND live.current_period_end > now()
    )
  ), downgraded AS (
    UPDATE public.profiles p
    SET plan = 'free', updated_at = now()
    FROM expired_users e
    WHERE p.user_id = e.user_id
      AND p.plan <> 'free'
      AND NOT EXISTS (
        SELECT 1 FROM public.user_roles r
        WHERE r.user_id = p.user_id AND r.role = 'admin'
      )
    RETURNING p.id
  )
  SELECT count(*) INTO changed FROM downgraded;

  UPDATE public.subscriptions
  SET status = 'past_due', updated_at = now()
  WHERE status = 'active'
    AND current_period_end IS NOT NULL
    AND current_period_end <= now();

  RETURN changed;
END;
$$;
REVOKE ALL ON FUNCTION public.expire_subscriptions() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.expire_subscriptions() TO service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'qrslice-expire-subscriptions';
    PERFORM cron.schedule(
      'qrslice-expire-subscriptions',
      '17 * * * *',
      'SELECT public.expire_subscriptions()'
    );
  END IF;
END;
$$;
