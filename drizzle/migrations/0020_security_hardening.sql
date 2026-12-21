-- Migration 0020: security hardening (config / buyer-data column grants,
-- private storage buckets, AAL2 admin writes, tool-usage abuse cap).
--
-- Apply AFTER 0019_site_settings.sql, once, in the Supabase SQL editor.
-- Do NOT apply live until the prerequisites below are deployed/verified.
-- Safe & idempotent where possible: grants are revoked/re-granted to the
-- same end state, policies are dropped and recreated with the same
-- definitions, buckets are upserted, and the trigger is replaced.
-- No applied migration is edited by this file.
--
-- =====================================================================
-- WHY: column grants vs RLS (read before applying)
-- =====================================================================
-- RLS filters ROWS; column grants filter COLUMNS, per database role.
-- There is one shared "authenticated" role for every signed-in user, so
-- a column grant cannot mean "only the owner may read config". If
-- authenticated holds SELECT on hosted_pages.config, then any signed-in
-- user who passes the row policy for a published page (the policy
-- intentionally lets signed-in visitors read published pages) can read
-- that page's config directly through PostgREST -- including a WiFi
-- password. An "owner/admin full read" POLICY therefore does not fix
-- this on its own: policy + table-wide SELECT grant = config exposure.
--
-- The only correct direct-access design is:
--   * anon + authenticated: SELECT on safe columns only (no config,
--     no buyer/sale/PIN columns). Direct reads can never return them,
--     for owners and admins too -- that is expected, not a bug.
--   * owner/admin full read (config, buyer fields): server function
--     only, using the service role (which bypasses RLS and is not
--     bound by these column grants) AFTER the function re-verifies
--     ownership / admin role from the caller's JWT. The service-role
--     key must never reach the browser.
--   * writes: authenticated keeps INSERT/UPDATE/DELETE (write-only
--     config) gated by the existing owner/admin row policies. UPDATE
--     cannot read config back: referencing config in WHERE/RETURNING
--     still needs SELECT on config, which is revoked here.
--
-- =====================================================================
-- PREREQUISITES -- deploy/verify BEFORE applying (else things break)
-- =====================================================================
-- 1. Hosted editor read on the service role: DONE in code, verify it
--    is deployed before applying. getMyHostedPages
--    (src/lib/hosted.functions.ts) now reads hosted_pages/hosted_items
--    with the service-role client after requireOwnedProfile()
--    succeeds (same pattern as qr-assignments.functions.ts), with no
--    caller-JWT fallback. The public-page anon fallback enumerates
--    the safe columns granted in section (a) and defaults config to
--    empty; with the service role it reads explicit full columns and
--    sanitizes config before returning it. Audit at the same time
--    found no other select("*") on hosted_pages, hosted_items or
--    qr_assignments as anon/authenticated, and the only
--    return=representation on those tables as authenticated
--    (saveHostedPage insert) returns just "id", a granted column;
--    qr_assignments access is service-role-only in code. Any FUTURE
--    select("*") on those tables as anon/authenticated will fail
--    with "permission denied for column config" (or the buyer/PIN
--    columns); PostgREST "return=representation" on direct writes
--    likewise fails if it tries to return a revoked column.
-- 2. Admin MFA: enrol a TOTP factor for every admin and make the admin
--    UI step up to AAL2 before admin writes. Section (d) blocks direct
--    (PostgREST, user-JWT) admin writes below AAL2. IMPORTANT: server
--    functions that write with the service role bypass RLS entirely,
--    including these restrictive policies, so the app must ALSO check
--    the caller's aal claim server-side; this migration alone does not
--    AAL2-gate service-role admin writes (site settings, QR inventory,
--    user_roles changes made by server functions).
-- 3. Storage URLs: avatars/products become private with owner-only
--    object reads. The upload flow now stores 1-year signed URLs
--    (src/lib/upload.ts; previously 10-year -- already-stored URLs
--    keep working until their own expiry, and there is no re-sign
--    path yet, so a refresh job or re-upload is needed before a
--    stored URL expires). Verify no stored avatar/product URL is a
--    legacy public-object URL before applying, or those images break.
--    Already-issued signed URLs stay valid until expiry even if the
--    account is later suspended; account_active cannot revoke them.
-- 4. Existing storage objects larger than the new limits, or with a
--    MIME type outside the new allowlist, are not deleted; the limits
--    apply to new uploads/updates only.
--
-- Verification queries are included as comments at the end of the file.

BEGIN;

-- Preflight: fail loudly (and roll back) instead of half-applying if an
-- earlier migration has not been applied yet.
DO $$
BEGIN
  IF to_regclass('public.hosted_pages') IS NULL
     OR to_regclass('public.hosted_items') IS NULL THEN
    RAISE EXCEPTION 'hosted_pages/hosted_items missing: apply 0015 before 0020';
  END IF;
  IF to_regclass('public.qr_assignments') IS NULL THEN
    RAISE EXCEPTION 'qr_assignments missing: apply 0017 before 0020';
  END IF;
  IF to_regclass('public.site_settings') IS NULL
     OR to_regclass('public.site_content') IS NULL THEN
    RAISE EXCEPTION 'site_settings/site_content missing: apply 0019 before 0020';
  END IF;
  IF to_regclass('public.user_roles') IS NULL
     OR to_regclass('public.tool_usage_events') IS NULL THEN
    RAISE EXCEPTION 'user_roles/tool_usage_events missing: apply 0003 and 0013 before 0020';
  END IF;
  IF to_regprocedure('public.account_active(uuid)') IS NULL
     OR to_regprocedure('public.has_role(uuid,public.app_role)') IS NULL THEN
    RAISE EXCEPTION 'account_active/has_role missing: apply 0003 before 0020';
  END IF;
  IF to_regclass('storage.buckets') IS NULL
     OR to_regclass('storage.objects') IS NULL THEN
    RAISE EXCEPTION 'storage schema missing: this migration targets Supabase Storage';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'storage' AND table_name = 'buckets'
      AND column_name IN ('file_size_limit', 'allowed_mime_types')
    GROUP BY table_schema, table_name
    HAVING count(*) = 2
  ) THEN
    RAISE EXCEPTION 'storage.buckets lacks file_size_limit/allowed_mime_types: upgrade Supabase Storage before 0020';
  END IF;
END $$;

-- =====================================================================
-- (a) hosted_pages / hosted_items: config is server-function-only
-- =====================================================================
-- 0015 already kept config away from anon, but authenticated held a
-- table-wide SELECT, so any signed-in user could read the config of
-- every published hosted page/item (WiFi passwords included). Revoke
-- table-wide SELECT from both roles, revoke the config column grant
-- explicitly (column grants survive a table-level revoke), then grant
-- SELECT on safe columns only. INSERT/UPDATE/DELETE stay table-wide
-- for authenticated so owners can still write config through the
-- existing owner policies; config becomes write-only for direct access.

REVOKE SELECT ON public.hosted_pages FROM PUBLIC, anon, authenticated;
REVOKE SELECT (config) ON public.hosted_pages FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.hosted_pages FROM PUBLIC, anon;
REVOKE INSERT (config), UPDATE (config) ON public.hosted_pages FROM PUBLIC, anon;

GRANT SELECT (id, profile_id, type, slug, title, description, published,
              is_primary, created_at, updated_at)
  ON public.hosted_pages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.hosted_pages TO authenticated;

REVOKE SELECT ON public.hosted_items FROM PUBLIC, anon, authenticated;
REVOKE SELECT (config) ON public.hosted_items FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.hosted_items FROM PUBLIC, anon;
REVOKE INSERT (config), UPDATE (config) ON public.hosted_items FROM PUBLIC, anon;

GRANT SELECT (id, page_id, profile_id, category, name, description,
              price_inr, price_label, badge, available, position,
              created_at, updated_at)
  ON public.hosted_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.hosted_items TO authenticated;

-- Row policies are recreated with their 0015 definitions so the end
-- state is explicit. They now only ever expose safe columns to direct
-- readers. The "admin moderate hosted pages" UPDATE policy from 0019
-- is deliberately left untouched. owns_profile/profile_public already
-- require an active (non-suspended) account, and has_role already
-- rejects suspended admins.
DROP POLICY IF EXISTS "public read published hosted pages" ON public.hosted_pages;
CREATE POLICY "public read published hosted pages" ON public.hosted_pages
  FOR SELECT TO anon
  USING (published AND public.profile_public(profile_id));

DROP POLICY IF EXISTS "owner read hosted pages" ON public.hosted_pages;
CREATE POLICY "owner read hosted pages" ON public.hosted_pages
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR (published AND public.profile_public(profile_id))
    OR public.has_role(auth.uid(), 'admin')
  );

DROP POLICY IF EXISTS "owner insert hosted pages" ON public.hosted_pages;
CREATE POLICY "owner insert hosted pages" ON public.hosted_pages
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner update hosted pages" ON public.hosted_pages;
CREATE POLICY "owner update hosted pages" ON public.hosted_pages
  FOR UPDATE TO authenticated
  USING (public.owns_profile(profile_id))
  WITH CHECK (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner delete hosted pages" ON public.hosted_pages;
CREATE POLICY "owner delete hosted pages" ON public.hosted_pages
  FOR DELETE TO authenticated
  USING (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "public read hosted items" ON public.hosted_items;
CREATE POLICY "public read hosted items" ON public.hosted_items
  FOR SELECT TO anon
  USING (
    public.profile_public(profile_id)
    AND EXISTS (
      SELECT 1 FROM public.hosted_pages p
      WHERE p.id = page_id AND p.published AND p.profile_id = profile_id
    )
  );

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
        WHERE p.id = page_id AND p.published AND p.profile_id = profile_id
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

COMMENT ON TABLE public.hosted_pages IS
  'Hosted pages on the creator link (menu/services/pay/contact/wifi/offers/event/feedback/book). Migration 0015, hardened 0020: config has NO direct SELECT grant for anon or authenticated (owners/admins included); full config is read only by server functions using the service role after ownership/admin verification.';
COMMENT ON TABLE public.hosted_items IS
  'List items for hosted pages. Migration 0015, hardened 0020: config has NO direct SELECT grant for anon or authenticated; full config is read only by server functions using the service role after ownership/admin verification.';

-- =====================================================================
-- (b) qr_assignments: buyer/sale/PIN columns are server-function-only
-- =====================================================================
-- 0017 gave authenticated a table-wide SELECT. The row policy limits
-- rows to admins and the owning buyer, but an owning buyer could still
-- read buyer_name, buyer_phone, sale_price_inr, notes and
-- claim_pin_hash on their own row directly. Revoke table-wide SELECT,
-- revoke those five columns explicitly, and grant SELECT on the
-- remaining columns to authenticated only. Anon keeps no access at
-- all. Admins also lose direct SELECT on the five columns (same shared
-- role problem as (a)); the admin UI already reads through server
-- functions using the service role, which is unaffected. Direct admin
-- INSERT/UPDATE/DELETE grants stay, gated by the admin row policies
-- plus the AAL2 restrictive policies in section (d).

REVOKE ALL ON public.qr_assignments FROM PUBLIC, anon;
REVOKE SELECT ON public.qr_assignments FROM authenticated;
REVOKE SELECT (buyer_name, buyer_phone, sale_price_inr, notes, claim_pin_hash)
  ON public.qr_assignments FROM PUBLIC, anon, authenticated;
-- Column grants survive table-level revokes, so clear any safe-column
-- grant anon/PUBLIC might hold from an earlier manual change too.
REVOKE SELECT (id, code, product_type, print_format, batch_label, label,
               status, destination_type, destination_url,
               destination_profile_id, destination_hosted_type,
               destination_hosted_slug, destination_label,
               owner_profile_id, sold_at, pause_reason,
               claim_expires_at, claimed_by, claimed_at, scans_count,
               last_scanned_at, created_by, assigned_by, assigned_at,
               created_at, updated_at)
  ON public.qr_assignments FROM PUBLIC, anon;

GRANT SELECT (id, code, product_type, print_format, batch_label, label,
              status, destination_type, destination_url,
              destination_profile_id, destination_hosted_type,
              destination_hosted_slug, destination_label,
              owner_profile_id, sold_at, pause_reason,
              claim_expires_at, claimed_by, claimed_at, scans_count,
              last_scanned_at, created_by, assigned_by, assigned_at,
              created_at, updated_at)
  ON public.qr_assignments TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.qr_assignments TO authenticated;

-- Row policy recreated with its 0017 definition; it now only ever
-- exposes the safe columns above to direct readers.
DROP POLICY IF EXISTS "admin read qr assignments" ON public.qr_assignments;
CREATE POLICY "admin read qr assignments" ON public.qr_assignments
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR (owner_profile_id IS NOT NULL AND public.owns_profile(owner_profile_id))
  );

COMMENT ON TABLE public.qr_assignments IS
  'Assignable printed QR inventory (qrslice.com/q/{code}). Migration 0017, hardened 0020: buyer_name, buyer_phone, sale_price_inr, notes and claim_pin_hash have NO direct SELECT grant for anon or authenticated (owning buyers and admins included); they are read only by server functions using the service role after admin/owner verification. Claim PIN is stored as a SHA-256 hash only.';

-- =====================================================================
-- (c) Storage buckets: private, size/MIME limits, active-account writes
-- =====================================================================
-- Bucket rows are codified here so the live settings stop depending on
-- manual dashboard state. All three buckets are private: objects are
-- served through signed URLs (the app already stores signed URLs for
-- avatars/product images) or the service role, never public URLs.
--   avatars       5 MiB, raster images only (no SVG: script-bearing).
--   products     10 MiB, raster images only (no SVG).
--   product-files 50 MiB (matches MAX_PRODUCT_FILE_BYTES in
--                 src/lib/upload.ts). allowed_mime_types stays NULL on
--                 purpose: digital deliverables are arbitrary file
--                 types and the app forces application/octet-stream,
--                 so an allowlist would either break legitimate
--                 uploads or be meaningless (the uploader sets the
--                 content type). The bucket is private, owner-folder
--                 scoped, and downloads go through signed URLs; the
--                 app-side dangerous-extension denylist still applies.
--                 Residual risk: an owner can direct-upload an HTML
--                 file into their own folder with an HTML content
--                 type and share its signed URL. Closing that needs
--                 an app/server-side upload path or a MIME allowlist
--                 decision, not a bucket flag alone.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', false, 5242880,
   ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']::text[]),
  ('products', 'products', false, 10485760,
   ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']::text[]),
  ('product-files', 'product-files', false, 52428800, NULL)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Policies from 0001, dropped and recreated under the same names.
-- Changes vs 0001:
--   * "public read media objects" is no longer public: anon gets no
--     object SELECT at all (a private bucket plus an anon SELECT
--     policy would still let anon download known paths). The name is
--     kept only so re-running this migration stays idempotent.
--   * Every policy requires public.account_active(auth.uid()), so a
--     suspended account cannot read, upload, replace or delete objects
--     with its still-valid JWT.
--   * UPDATE gets an explicit WITH CHECK, so an object cannot be moved
--     into another user's folder or another bucket.
-- Objects stay scoped to the owner's folder: {auth.uid()}/...
DROP POLICY IF EXISTS "public read media objects" ON storage.objects;
CREATE POLICY "public read media objects" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id IN ('avatars', 'products')
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.account_active(auth.uid())
  );

DROP POLICY IF EXISTS "owner upload media" ON storage.objects;
CREATE POLICY "owner upload media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('avatars', 'products', 'product-files')
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.account_active(auth.uid())
  );

DROP POLICY IF EXISTS "owner update media" ON storage.objects;
CREATE POLICY "owner update media" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('avatars', 'products', 'product-files')
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.account_active(auth.uid())
  )
  WITH CHECK (
    bucket_id IN ('avatars', 'products', 'product-files')
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.account_active(auth.uid())
  );

DROP POLICY IF EXISTS "owner delete media" ON storage.objects;
CREATE POLICY "owner delete media" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('avatars', 'products', 'product-files')
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.account_active(auth.uid())
  );

DROP POLICY IF EXISTS "owner read product files" ON storage.objects;
CREATE POLICY "owner read product files" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'product-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.account_active(auth.uid())
  );

-- =====================================================================
-- (d) AAL2 (MFA step-up) required for direct admin writes
-- =====================================================================
-- Restrictive policies are ANDed with the existing permissive admin
-- policies, so a direct PostgREST write with the admin's user JWT now
-- needs BOTH has_role(admin) AND an AAL2 session (TOTP verified in
-- this session). Reads are not gated. One policy per command: a
-- FOR ALL restrictive policy would also gate SELECT.
--
-- Scope limits, honestly:
--   * The service role bypasses RLS, so server-function admin writes
--     are NOT gated here; the app must check the aal claim itself.
--   * user_roles currently grants authenticated SELECT only, so these
--     policies are defence in depth there: if a write grant/policy is
--     ever added for authenticated, AAL2 already applies. Role changes
--     made by server functions (service role) need the app-side check.
--   * An admin without an enrolled MFA factor is locked out of direct
--     writes until they enrol and step up (prerequisite 2 above).

DROP POLICY IF EXISTS "aal2 required to insert" ON public.site_settings;
CREATE POLICY "aal2 required to insert" ON public.site_settings
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');
DROP POLICY IF EXISTS "aal2 required to update" ON public.site_settings;
CREATE POLICY "aal2 required to update" ON public.site_settings
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2')
  WITH CHECK (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');
DROP POLICY IF EXISTS "aal2 required to delete" ON public.site_settings;
CREATE POLICY "aal2 required to delete" ON public.site_settings
  AS RESTRICTIVE FOR DELETE TO authenticated
  USING (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');

DROP POLICY IF EXISTS "aal2 required to insert" ON public.site_content;
CREATE POLICY "aal2 required to insert" ON public.site_content
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');
DROP POLICY IF EXISTS "aal2 required to update" ON public.site_content;
CREATE POLICY "aal2 required to update" ON public.site_content
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2')
  WITH CHECK (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');
DROP POLICY IF EXISTS "aal2 required to delete" ON public.site_content;
CREATE POLICY "aal2 required to delete" ON public.site_content
  AS RESTRICTIVE FOR DELETE TO authenticated
  USING (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');

DROP POLICY IF EXISTS "aal2 required to insert" ON public.qr_assignments;
CREATE POLICY "aal2 required to insert" ON public.qr_assignments
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');
DROP POLICY IF EXISTS "aal2 required to update" ON public.qr_assignments;
CREATE POLICY "aal2 required to update" ON public.qr_assignments
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2')
  WITH CHECK (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');
DROP POLICY IF EXISTS "aal2 required to delete" ON public.qr_assignments;
CREATE POLICY "aal2 required to delete" ON public.qr_assignments
  AS RESTRICTIVE FOR DELETE TO authenticated
  USING (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');

DROP POLICY IF EXISTS "aal2 required to insert" ON public.user_roles;
CREATE POLICY "aal2 required to insert" ON public.user_roles
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');
DROP POLICY IF EXISTS "aal2 required to update" ON public.user_roles;
CREATE POLICY "aal2 required to update" ON public.user_roles
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2')
  WITH CHECK (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');
DROP POLICY IF EXISTS "aal2 required to delete" ON public.user_roles;
CREATE POLICY "aal2 required to delete" ON public.user_roles
  AS RESTRICTIVE FOR DELETE TO authenticated
  USING (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2');

-- =====================================================================
-- (e) tool_usage_events: active accounts only + per-user insert cap
-- =====================================================================
-- 0013 let any signed-in user insert unlimited events for themselves,
-- including a suspended account with a still-valid JWT. Inserts now
-- require an active account, and a trigger caps volume at 300 events
-- per rolling hour and 1500 per rolling 24 hours per user (a heavy
-- legitimate session is a few events per tool action, so this only
-- bites scripted abuse / table flooding). created_at is forced to
-- now() for user-JWT inserts so rows cannot be backdated to dodge the
-- rolling windows. Service-role and direct-database inserts (no user
-- JWT) are exempt so backfills and admin tooling keep working.

REVOKE UPDATE, DELETE ON public.tool_usage_events FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "users insert own tool events" ON public.tool_usage_events;
CREATE POLICY "users insert own tool events" ON public.tool_usage_events
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.account_active(auth.uid())
  );

CREATE OR REPLACE FUNCTION public.tool_usage_insert_cap()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _last_hour integer;
  _last_day integer;
BEGIN
  IF auth.uid() IS NULL OR coalesce(auth.role(), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  NEW.created_at := now();
  -- Serialize concurrent inserts per user so the count below cannot be
  -- raced past the cap by parallel requests.
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 0));
  SELECT count(*) INTO _last_hour
  FROM public.tool_usage_events
  WHERE user_id = NEW.user_id
    AND created_at > now() - interval '1 hour';
  IF _last_hour >= 300 THEN
    RAISE EXCEPTION 'Tool usage rate limit reached. Try again later.';
  END IF;
  SELECT count(*) INTO _last_day
  FROM public.tool_usage_events
  WHERE user_id = NEW.user_id
    AND created_at > now() - interval '24 hours';
  IF _last_day >= 1500 THEN
    RAISE EXCEPTION 'Tool usage rate limit reached. Try again later.';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.tool_usage_insert_cap() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tool_usage_insert_cap_trg ON public.tool_usage_events;
CREATE TRIGGER tool_usage_insert_cap_trg
  BEFORE INSERT ON public.tool_usage_events
  FOR EACH ROW EXECUTE FUNCTION public.tool_usage_insert_cap();

COMMENT ON TABLE public.tool_usage_events IS
  'Counts-only free-tool usage for signed-in users. Stores tool slug, event type and timestamp only; never QR payload contents. Migration 0013, hardened 0020: inserts require an active account and are capped at 300/hour and 1500/24h per user.';

COMMIT;

-- =====================================================================
-- Verification (run manually after applying; all read-only except the
-- rolled-back simulations at the end)
-- =====================================================================
-- 1. Revoked columns must be unreadable directly; safe columns readable:
--    SELECT
--      has_column_privilege('anon', 'public.hosted_pages', 'config', 'SELECT') AS anon_hosted_config,          -- expect false
--      has_column_privilege('authenticated', 'public.hosted_pages', 'config', 'SELECT') AS auth_hosted_config, -- expect false
--      has_column_privilege('authenticated', 'public.hosted_items', 'config', 'SELECT') AS auth_items_config,  -- expect false
--      has_column_privilege('authenticated', 'public.hosted_pages', 'title', 'SELECT') AS auth_hosted_title,   -- expect true
--      has_column_privilege('anon', 'public.qr_assignments', 'code', 'SELECT') AS anon_qr_code,                -- expect false
--      has_column_privilege('authenticated', 'public.qr_assignments', 'buyer_phone', 'SELECT') AS auth_qr_phone,-- expect false
--      has_column_privilege('authenticated', 'public.qr_assignments', 'claim_pin_hash', 'SELECT') AS auth_qr_pin,-- expect false
--      has_column_privilege('authenticated', 'public.qr_assignments', 'code', 'SELECT') AS auth_qr_code,        -- expect true
--      has_table_privilege('service_role', 'public.hosted_pages', 'SELECT') AS service_hosted,                 -- expect true
--      has_table_privilege('service_role', 'public.qr_assignments', 'SELECT') AS service_qr;                    -- expect true
--
-- 2. Buckets are private with the intended limits:
--    SELECT id, public, file_size_limit, allowed_mime_types
--    FROM storage.buckets
--    WHERE id IN ('avatars', 'products', 'product-files') ORDER BY id;
--    -- expect public = false for all three; 5242880 / 10485760 /
--    -- 52428800; image allowlist on avatars+products, NULL on product-files.
--
-- 3. Storage policies: owner-folder + account_active, no anon policy:
--    SELECT policyname, roles, cmd, qual, with_check
--    FROM pg_policies
--    WHERE schemaname = 'storage' AND tablename = 'objects'
--    ORDER BY policyname;
--
-- 4. Restrictive AAL2 policies exist on all four tables (12 rows,
--    polpermissive = false, polcmd a/w/d = insert/update/delete):
--    SELECT c.relname AS table_name, p.polname, p.polpermissive, p.polcmd
--    FROM pg_policy p
--    JOIN pg_class c ON c.oid = p.polrelid
--    JOIN pg_namespace n ON n.oid = c.relnamespace
--    WHERE n.nspname = 'public' AND NOT p.polpermissive
--    ORDER BY c.relname, p.polname;
--
-- 5. Tool-usage insert policy + cap trigger:
--    SELECT policyname, cmd, with_check FROM pg_policies
--    WHERE schemaname = 'public' AND tablename = 'tool_usage_events';
--    SELECT tgname FROM pg_trigger
--    WHERE tgrelid = 'public.tool_usage_events'::regclass AND NOT tgisinternal;
--
-- 6. Simulated direct access (replace the UUID with a real non-owner
--    user id, then a real admin id for the AAL2 check). Each block is
--    rolled back; the config/buyer selects must ERROR with
--    "permission denied for column ...", and the AAL1 admin update
--    must affect 0 rows / be rejected while AAL2 succeeds:
--    BEGIN;
--    SELECT set_config('request.jwt.claims',
--      json_build_object('sub', '00000000-0000-0000-0000-000000000000',
--                        'role', 'authenticated', 'aal', 'aal1')::text, true);
--    SET LOCAL ROLE authenticated;
--    SELECT id, title FROM public.hosted_pages LIMIT 5;      -- safe: ok
--    SELECT config FROM public.hosted_pages LIMIT 5;         -- must error
--    SELECT buyer_phone FROM public.qr_assignments LIMIT 5;  -- must error
--    ROLLBACK;
