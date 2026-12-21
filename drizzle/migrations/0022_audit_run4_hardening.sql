-- Migration 0022: audit run 4 hardening (admin AAL2, storage path guard,
-- subscription uniqueness, QR pause attribution, atomic discount
-- redemption, payout reviewer FK, hosted_items policy qualification,
-- profile-limit race guard).
--
-- Apply order: apply 0015, 0016, 0017, 0018, 0019, 0020 and 0021 first,
-- in that order, then this file once in the Supabase SQL editor.
-- Migrations 0011-0014 are already applied live; 0015-0021 are pending
-- at the time of writing, and this file assumes all of them are in
-- place (the preflight below fails loudly and rolls back if not).
-- Do not apply automatically from app code; the owner reviews and
-- applies it like every other migration. Nothing here is applied by
-- writing this file.
--
-- PREREQUISITE (section 1): every admin must enrol a TOTP factor and
-- the admin UI must step up to AAL2 BEFORE this migration is applied
-- and deployed. Section 1 makes admin_overview, admin_user_rows and
-- admin_profile_rows reject AAL1 sessions, so an admin without MFA
-- enrolled is locked out of those RPCs until they enrol and step up.
-- (0020 section (d) already requires AAL2 for direct admin writes;
-- this closes the matching read-RPC gap.)
--
-- Safe & idempotent where sensible: functions are CREATE OR REPLACE,
-- policies are dropped and recreated, the column/index use
-- IF NOT EXISTS, and the FK is looked up and recreated. The whole
-- file runs in one transaction, so a failure (for example duplicate
-- gateway_subscription_id values in section 5) rolls everything back
-- instead of half-applying.
--
-- Pre-checks to run BEFORE applying (read-only):
--
--   -- Section 5: must return 0 rows, otherwise the unique index
--   -- creation fails and the whole migration rolls back. Resolve
--   -- duplicates manually first; this migration deletes nothing.
--   SELECT gateway_subscription_id, count(*)
--   FROM public.subscriptions
--   WHERE gateway_subscription_id IS NOT NULL
--   GROUP BY gateway_subscription_id
--   HAVING count(*) > 1;
--
--   -- Section 3: existing rows the new trigger would reject on their
--   -- next INSERT/UPDATE of storage_path or product_id. The trigger
--   -- does not delete or rewrite them; fix or remove them manually.
--   SELECT pf.id, pf.product_id, pf.storage_path, pr.user_id AS owner_user_id
--   FROM public.product_files pf
--   JOIN public.products p ON p.id = pf.product_id
--   JOIN public.profiles pr ON pr.id = p.profile_id
--   WHERE pf.storage_path LIKE '/%'
--      OR strpos(pf.storage_path, '..') > 0
--      OR strpos(pf.storage_path, chr(92)) > 0
--      OR strpos(pf.storage_path, '%') > 0
--      OR pf.storage_path ~ '[[:cntrl:]]'
--      OR pf.storage_path NOT LIKE pr.user_id::text || '/%';

BEGIN;

-- Preflight: fail loudly (and roll back) instead of half-applying if an
-- earlier migration has not been applied yet.
DO $$
BEGIN
  IF to_regclass('public.hosted_items') IS NULL
     OR to_regclass('public.hosted_pages') IS NULL THEN
    RAISE EXCEPTION 'hosted_pages/hosted_items missing: apply 0015 before 0022';
  END IF;
  IF to_regclass('public.qr_assignments') IS NULL THEN
    RAISE EXCEPTION 'qr_assignments missing: apply 0017 before 0022';
  END IF;
  IF to_regclass('public.site_settings') IS NULL THEN
    RAISE EXCEPTION 'site_settings missing: apply 0019 before 0022';
  END IF;
  IF to_regclass('public.product_files') IS NULL
     OR to_regclass('public.discount_codes') IS NULL
     OR to_regclass('public.payout_settings') IS NULL THEN
    RAISE EXCEPTION 'product_files/discount_codes/payout_settings missing: apply 0006 before 0022';
  END IF;
  IF to_regclass('public.subscriptions') IS NULL THEN
    RAISE EXCEPTION 'subscriptions missing: apply 0009 before 0022';
  END IF;
  IF to_regprocedure('public.admin_overview()') IS NULL
     OR to_regprocedure('public.admin_user_rows()') IS NULL
     OR to_regprocedure('public.admin_profile_rows()') IS NULL
     OR to_regprocedure('public.has_role(uuid,public.app_role)') IS NULL THEN
    RAISE EXCEPTION 'admin RPCs/has_role missing: apply 0003 before 0022';
  END IF;
  IF to_regprocedure('public.profiles_guard()') IS NULL THEN
    RAISE EXCEPTION 'profiles_guard missing: apply 0018 before 0022';
  END IF;
END $$;

-- =====================================================================
-- 1. HIGH: admin read RPCs require AAL2 (MFA step-up)
-- =====================================================================
-- Bodies are copied exactly from migration 0003 (no later migration
-- redefines these three functions; verified against 0004, 0007, 0008,
-- 0010, 0012 and 0015-0021). The only changes are:
--   * the guard also requires coalesce(auth.jwt()->>'aal','aal1') =
--     'aal2', matching the restrictive write policies in 0020 (d);
--   * SET search_path = '' instead of 'public'. Every object in the
--     bodies was already schema-qualified (public.*, auth.*), and the
--     remaining names (count, coalesce, jsonb_build_object, now,
--     interval) live in pg_catalog, which is always searched, so this
--     hardening does not change behaviour.
-- Note: a service-role call has no auth.uid(), so has_role already
-- rejected it before this change; nothing that worked via the service
-- role stops working. Admins must enrol TOTP first (see header).

CREATE OR REPLACE FUNCTION public.admin_overview()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin')
     OR coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2' THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  RETURN jsonb_build_object(
    'users', (SELECT count(*) FROM auth.users),
    'profiles', (SELECT count(*) FROM public.profiles),
    'views', (SELECT count(*) FROM public.block_events WHERE type = 'view'),
    'clicks', (SELECT count(*) FROM public.block_events WHERE type = 'click'),
    'links', (SELECT count(*) FROM public.blocks WHERE type = 'link'),
    'products', (SELECT count(*) FROM public.products),
    'orders', (SELECT count(*) FROM public.orders),
    'signups30', (SELECT count(*) FROM auth.users
                  WHERE created_at >= now() - interval '30 days')
  );
END;
$$;
REVOKE ALL ON FUNCTION public.admin_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_overview() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_user_rows()
RETURNS TABLE(id uuid, email text, name text, joined timestamptz,
              suspended boolean, role text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin')
     OR coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2' THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  RETURN QUERY
    SELECT u.id, u.email::text,
           coalesce(u.raw_user_meta_data ->> 'full_name', ''),
           u.created_at, r.suspended, r.role::text
    FROM auth.users u
    JOIN public.user_roles r ON r.user_id = u.id
    ORDER BY u.created_at DESC;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_user_rows() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_user_rows() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_profile_rows()
RETURNS TABLE(id uuid, user_id uuid, username text, display_name text,
              plan text, active boolean, views bigint, clicks bigint,
              links bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin')
     OR coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2' THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  RETURN QUERY
    SELECT p.id, p.user_id, p.username, p.display_name, p.plan, p.active,
           (SELECT count(*) FROM public.block_events e
            WHERE e.profile_id = p.id AND e.type = 'view'),
           (SELECT count(*) FROM public.block_events e
            WHERE e.profile_id = p.id AND e.type = 'click'),
           (SELECT count(*) FROM public.blocks b
            WHERE b.profile_id = p.id AND b.type = 'link')
    FROM public.profiles p
    ORDER BY p.created_at DESC;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_profile_rows() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_profile_rows() TO authenticated;

-- =====================================================================
-- 3. HIGH: product_files.storage_path must stay in the owner's folder
-- =====================================================================
-- Schema (migration 0006): product_files has product_id, file_name,
-- storage_path, size_bytes, mime_type, position, created_at -- there
-- is no owner column on the row itself. The owner is resolved through
-- product_files.product_id -> products.profile_id (0000) ->
-- profiles.user_id (0000), the same chain the "owner manage
-- product_files" RLS policy uses via owns_profile(p.profile_id).
-- (products.creator_id, added nullable and unreferenced in 0006, is
-- not the ownership chain and is deliberately not used here.)
-- Storage objects already live under {auth.uid()}/... (0020 section
-- (c)), so a legitimate storage_path always starts with
-- "{owner user_id}/". This trigger enforces that in the table too,
-- so a row can never point at another user's object (or outside the
-- bucket layout) even when written by the service role.
--
-- Existing bad rows are NOT deleted or rewritten by this migration;
-- the trigger only fires on INSERT, or on UPDATE of storage_path /
-- product_id, so unrelated updates to a legacy row still work. Run
-- the section-3 pre-check in the header to find and fix such rows.
-- The '..' check is deliberately strict: it also rejects a file name
-- containing two consecutive dots, which no upload path should need.
-- Percent signs are rejected too (merged from the duplicate draft
-- 0022_security_audit_fixes.sql): a stored path is a bare object key,
-- never URL-encoded, so '%' can only become an encoded-traversal
-- attempt (for example %2e%2e) if a later consumer decodes it.
-- Control characters (including DEL, via [[:cntrl:]]) are likewise
-- rejected: no legitimate object key contains them, and they enable
-- log/header smuggling in downstream consumers.
--
-- products.file_url (0000) is intentionally NOT guarded here: in the
-- migrations it is a plain text URL column (hidden from anon in 0009,
-- owner-only in 0012), with no evidence it stores a bare storage
-- path rather than a URL, so an owner-prefix check could break
-- legitimate external/signed URLs. If the app does store bare
-- product-files paths in file_url, add the same guard for it in a
-- follow-up after confirming the stored format.

CREATE OR REPLACE FUNCTION public.product_files_storage_path_guard()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  _owner_user_id uuid;
BEGIN
  SELECT pr.user_id INTO _owner_user_id
  FROM public.products p
  JOIN public.profiles pr ON pr.id = p.profile_id
  WHERE p.id = NEW.product_id;

  IF _owner_user_id IS NULL THEN
    RAISE EXCEPTION 'Product not found for product file';
  END IF;

  IF NEW.storage_path IS NULL
     OR NEW.storage_path LIKE '/%'
     OR strpos(NEW.storage_path, '..') > 0
     OR strpos(NEW.storage_path, chr(92)) > 0
     OR strpos(NEW.storage_path, '%') > 0
     OR NEW.storage_path ~ '[[:cntrl:]]'
     OR NEW.storage_path NOT LIKE _owner_user_id::text || '/%'
     OR char_length(NEW.storage_path) <= char_length(_owner_user_id::text) + 1 THEN
    RAISE EXCEPTION 'storage_path must be inside the owner folder';
  END IF;

  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.product_files_storage_path_guard()
  FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS product_files_storage_path_guard_trg
  ON public.product_files;
CREATE TRIGGER product_files_storage_path_guard_trg
  BEFORE INSERT OR UPDATE OF storage_path, product_id
  ON public.product_files
  FOR EACH ROW EXECUTE FUNCTION public.product_files_storage_path_guard();

COMMENT ON COLUMN public.product_files.storage_path IS
  'Object path in the private product-files bucket, always inside the owner folder {profiles.user_id}/... (enforced by product_files_storage_path_guard_trg, migration 0022). No leading slash, no ''..'', no backslashes, no percent signs, no control characters.';

-- =====================================================================
-- 5. MEDIUM: one subscription row per gateway subscription
-- =====================================================================
-- subscriptions.gateway_subscription_id (migration 0009) only had a
-- plain index (subscriptions_gateway_sub_idx, left in place), so a
-- retried webhook/checkout could insert duplicate rows for the same
-- Razorpay subscription. Partial unique index: NULLs (rows created
-- before the gateway id is known) stay unrestricted.
-- WARNING: if duplicate non-NULL values already exist live, index
-- creation fails and this whole migration rolls back. Run the
-- section-5 pre-check in the header first and resolve duplicates
-- manually; this migration does not delete or merge any rows.

-- The duplicate draft 0022_security_audit_fixes.sql created this same
-- index under a different name; drop that name first so applying this
-- file after the draft cannot leave two identical unique indexes.
-- No-op when the draft was never applied, and transactional either way.
DROP INDEX IF EXISTS public.subscriptions_gateway_sub_unique_idx;

CREATE UNIQUE INDEX IF NOT EXISTS uq_subscriptions_gateway_subscription_id
  ON public.subscriptions (gateway_subscription_id)
  WHERE gateway_subscription_id IS NOT NULL;

-- =====================================================================
-- 7. MEDIUM: record who paused a QR assignment
-- =====================================================================
-- qr_assignments (0017) has pause_reason but nothing saying whether
-- the admin or the owning buyer paused the code, which the resume
-- rules need. Nullable: NULL means not paused, or paused before this
-- column existed. 0020 granted authenticated SELECT on an explicit
-- safe-column list, so grant the new column the same way (it holds
-- only 'admin'/'owner', like the already-granted pause_reason);
-- writes still go through the existing admin policies plus the 0020
-- AAL2 restrictive policies, or the service role.

ALTER TABLE public.qr_assignments
  ADD COLUMN IF NOT EXISTS paused_by text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint con
    JOIN pg_catalog.pg_class rel ON rel.oid = con.conrelid
    JOIN pg_catalog.pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'qr_assignments'
      AND con.conname = 'qr_assignments_paused_by_check'
  ) THEN
    ALTER TABLE public.qr_assignments
      ADD CONSTRAINT qr_assignments_paused_by_check
      CHECK (paused_by IN ('admin', 'owner'));
  END IF;
END $$;

GRANT SELECT (paused_by) ON public.qr_assignments TO authenticated;

COMMENT ON COLUMN public.qr_assignments.paused_by IS
  'Who paused this code: ''admin'' or ''owner'' (the claiming buyer). NULL when not paused, or paused before migration 0022.';

-- =====================================================================
-- 10. MEDIUM: atomic discount-code redemption
-- =====================================================================
-- Column names verified against migration 0006: discount_codes.id,
-- discount_codes.max_redemptions (nullable = unlimited) and
-- discount_codes.redemptions_used. A single conditional UPDATE makes
-- the cap check and the increment atomic, so parallel checkouts
-- cannot redeem past max_redemptions. Returns true only when a row
-- was actually incremented; false means unknown id or cap reached
-- (the caller already knows which code it looked up). Expiry/active
-- checks stay with the caller, as before. Service role only: the
-- checkout server function calls this after validating the code.

CREATE OR REPLACE FUNCTION public.redeem_discount_code(
  p_discount_code_id uuid
)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  _rows integer;
BEGIN
  UPDATE public.discount_codes
  SET redemptions_used = redemptions_used + 1
  WHERE id = p_discount_code_id
    AND (max_redemptions IS NULL OR redemptions_used < max_redemptions);
  GET DIAGNOSTICS _rows = ROW_COUNT;
  RETURN _rows > 0;
END;
$$;
REVOKE ALL ON FUNCTION public.redeem_discount_code(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_discount_code(uuid)
  TO service_role;

COMMENT ON FUNCTION public.redeem_discount_code(uuid) IS
  'Atomically increments discount_codes.redemptions_used if below max_redemptions (NULL max = unlimited). Returns true when redeemed. Service role only. Migration 0022.';

-- =====================================================================
-- 11. LOW: payout_settings.reviewed_by survives reviewer deletion
-- =====================================================================
-- Migration 0006 declared reviewed_by as an inline
-- REFERENCES auth.users(id) with no ON DELETE action and no explicit
-- constraint name, so Postgres auto-named it (expected:
-- payout_settings_reviewed_by_fkey) and deleting a reviewer who ever
-- reviewed a payout would be blocked. Look the constraint up instead
-- of assuming the name, drop it, and recreate it with
-- ON DELETE SET NULL (reviewed_by is already nullable). Re-running
-- this section drops and recreates the same end state.

DO $$
DECLARE
  _constraint record;
BEGIN
  FOR _constraint IN
    SELECT con.conname
    FROM pg_catalog.pg_constraint con
    JOIN pg_catalog.pg_class rel ON rel.oid = con.conrelid
    JOIN pg_catalog.pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'payout_settings'
      AND con.contype = 'f'
      AND con.confrelid = 'auth.users'::regclass
      AND pg_catalog.pg_get_constraintdef(con.oid)
          ILIKE 'FOREIGN KEY (reviewed_by)%'
  LOOP
    EXECUTE format(
      'ALTER TABLE public.payout_settings DROP CONSTRAINT %I',
      _constraint.conname
    );
  END LOOP;

  ALTER TABLE public.payout_settings
    ADD CONSTRAINT payout_settings_reviewed_by_fkey
    FOREIGN KEY (reviewed_by) REFERENCES auth.users(id)
    ON DELETE SET NULL;
END $$;

-- =====================================================================
-- 12. LOW: hosted_items policies -- qualify the page subquery
-- =====================================================================
-- Policies recreated with their exact 0020 definitions, except the
-- EXISTS subquery in the two read policies. In 0020 it read
--   WHERE p.id = page_id AND p.published AND p.profile_id = profile_id
-- where the unqualified profile_id resolves to p.profile_id (the
-- inner table wins), making that comparison a tautology, and page_id
-- only worked by falling through to the outer row. Both are now
-- explicitly qualified against hosted_items, so the policy really
-- requires the item's page to be published and to belong to the
-- item's profile. (The 0015 guard trigger already keeps
-- hosted_items.profile_id equal to the page's profile, so this is
-- defence in depth and correctness of the policy text, not a
-- behaviour change for well-formed rows.)

DROP POLICY IF EXISTS "public read hosted items" ON public.hosted_items;
CREATE POLICY "public read hosted items" ON public.hosted_items
  FOR SELECT TO anon
  USING (
    public.profile_public(profile_id)
    AND EXISTS (
      SELECT 1 FROM public.hosted_pages p
      WHERE p.id = hosted_items.page_id
        AND p.published
        AND p.profile_id = hosted_items.profile_id
    )
  );

-- The duplicate draft 0022_security_audit_fixes.sql named the
-- authenticated read policy "authenticated read hosted items" (and
-- omitted the admin branch); drop that name too so it cannot survive
-- alongside the owner policy below if the draft was ever applied.
DROP POLICY IF EXISTS "authenticated read hosted items" ON public.hosted_items;

DROP POLICY IF EXISTS "owner read hosted items" ON public.hosted_items;
CREATE POLICY "owner read hosted items" ON public.hosted_items
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_role(auth.uid(), 'admin')
    OR (
      public.profile_public(profile_id)
      AND EXISTS (
        SELECT 1 FROM public.hosted_pages p
        WHERE p.id = hosted_items.page_id
          AND p.published
          AND p.profile_id = hosted_items.profile_id
      )
    )
  );

DROP POLICY IF EXISTS "owner insert hosted items" ON public.hosted_items;
CREATE POLICY "owner insert hosted items" ON public.hosted_items
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner update hosted items" ON public.hosted_items;
CREATE POLICY "owner update hosted items" ON public.hosted_items
  FOR UPDATE TO authenticated
  USING (public.owns_profile(profile_id))
  WITH CHECK (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner delete hosted items" ON public.hosted_items;
CREATE POLICY "owner delete hosted items" ON public.hosted_items
  FOR DELETE TO authenticated
  USING (public.owns_profile(profile_id));

-- =====================================================================
-- 13. LOW: profiles_guard -- serialize profile creation per user
-- =====================================================================
-- Body copied exactly from migration 0018 (the latest definition;
-- 0009's version is superseded). The only change is the advisory
-- lock at the top of the INSERT branch, before the profile count:
-- without it, two parallel INSERTs for the same user can both read
-- the same count and both pass the plan limit. The lock is
-- transaction-scoped, so it releases on commit/rollback, and seed 1
-- keeps it distinct from the tool-usage cap lock in 0020 (seed 0).
-- search_path stays 'public' as in 0018; this section changes
-- nothing else about the guard.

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
    -- Serialize concurrent profile creation for this user so the
    -- count/limit check below cannot be raced (migration 0022).
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 1));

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

COMMIT;

-- =====================================================================
-- Verification (run manually after applying; read-only)
-- =====================================================================
-- 1. Admin RPCs carry the AAL2 check and empty search_path:
--    SELECT proname, proconfig, pg_get_functiondef(oid) LIKE '%aal2%' AS has_aal2
--    FROM pg_proc
--    WHERE pronamespace = 'public'::regnamespace
--      AND proname IN ('admin_overview', 'admin_user_rows',
--                      'admin_profile_rows', 'redeem_discount_code',
--                      'profiles_guard');
--    -- expect has_aal2 = true for the three admin RPCs,
--    -- proconfig containing search_path= (empty) for them and for
--    -- redeem_discount_code.
--
-- 2. Trigger, index, column and FK end state:
--    SELECT tgname FROM pg_trigger
--    WHERE tgrelid = 'public.product_files'::regclass
--      AND NOT tgisinternal;
--    SELECT indexname, indexdef FROM pg_indexes
--    WHERE schemaname = 'public'
--      AND indexname = 'uq_subscriptions_gateway_subscription_id';
--    SELECT column_name, data_type FROM information_schema.columns
--    WHERE table_schema = 'public' AND table_name = 'qr_assignments'
--      AND column_name = 'paused_by';
--    SELECT conname, pg_get_constraintdef(oid)
--    FROM pg_constraint
--    WHERE conrelid = 'public.payout_settings'::regclass
--      AND contype = 'f';
--    -- expect reviewed_by FK to end with ON DELETE SET NULL.
--
-- 3. hosted_items read policies are qualified:
--    SELECT policyname, qual FROM pg_policies
--    WHERE schemaname = 'public' AND tablename = 'hosted_items'
--    ORDER BY policyname;
--    -- expect the two read policies to reference
--    -- hosted_items.page_id and hosted_items.profile_id.
--
-- 4. redeem_discount_code is service-role only:
--    SELECT has_function_privilege('anon',
--             'public.redeem_discount_code(uuid)', 'EXECUTE') AS anon_exec,
--           has_function_privilege('authenticated',
--             'public.redeem_discount_code(uuid)', 'EXECUTE') AS auth_exec,
--           has_function_privilege('service_role',
--             'public.redeem_discount_code(uuid)', 'EXECUTE') AS service_exec;
--    -- expect false, false, true.
