-- Migration 0015: hosted pages engine (menu, services, pay, contact, wifi,
-- offers, event, feedback, book) hosted on the creator's QRslice link,
-- e.g. qrslice.com/{username}/menu.
-- Apply AFTER 0014_tool_usage_slugs.sql in the Supabase SQL editor.
-- Safe & idempotent: tables/policies/triggers are created only if missing
-- (policies are dropped and recreated with the same definitions).
--
-- Design notes
-- * One engine, typed rows: hosted_pages.type discriminates the page kind;
--   type-specific fields live in config jsonb and are validated/sanitized
--   in src/lib/hosted.ts before every write and before every public read.
-- * hosted_items is the shared list table (menu dishes, service price list,
--   offers). Categories are a text column, not a table: ordering is by
--   position, and a category rename is a bulk update of its items. This
--   keeps the editor a single replace-items save with no join bookkeeping.
-- * hosted_form_submissions exists because public.leads only stores
--   (profile_id, email); feedback ratings/messages and booking requests
--   (name, contact, preferred time, service) do not fit it. Submissions are
--   inserted only by the server function (service role) after validation,
--   honeypot and rate-limit checks; there is no anon INSERT policy.
-- * config is never anon-readable: anon gets column-level SELECT without
--   config, so a WiFi password stored in config cannot be read directly
--   from the table. Public pages are rendered by a server function that
--   sanitizes config per type (WiFi password only when the owner turned
--   publish_password on; the UPI id is read from profiles server-side and
--   returned only inside the payment intent of a published pay page).
-- * Plan limits are enforced in the database (triggers below) as well as
--   in the server functions and the dashboard UI: Free = 1 page per type
--   and 30 items per page. Pro/Business = unlimited pages/items (the
--   server function still caps a single save at 500 items as an abuse
--   guard). Admins (has_role) bypass the Free caps.

CREATE TABLE IF NOT EXISTS public.hosted_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN (
    'menu', 'services', 'pay', 'contact', 'wifi',
    'offers', 'event', 'feedback', 'book'
  )),
  -- '' is the primary page served at /{username}/{type}; extra pages
  -- (Pro/Business) use a slug served at /{username}/{type}/{slug}.
  slug text NOT NULL DEFAULT '' CHECK (slug = '' OR slug ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 120),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 600),
  published boolean NOT NULL DEFAULT false,
  is_primary boolean NOT NULL DEFAULT false,
  config jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(config) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, type, slug)
);

CREATE TABLE IF NOT EXISTS public.hosted_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES public.hosted_pages(id) ON DELETE CASCADE,
  -- Denormalized so RLS can reuse owns_profile/profile_public directly;
  -- the guard trigger below keeps it equal to the page's profile.
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT '' CHECK (char_length(category) <= 80),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 160),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  price_inr numeric(12, 2) CHECK (price_inr IS NULL OR (price_inr >= 0 AND price_inr <= 10000000)),
  price_label text NOT NULL DEFAULT '' CHECK (char_length(price_label) <= 60),
  -- Menu: 'veg' | 'non-veg' | 'egg'. Services/offers: free-form short tag.
  badge text NOT NULL DEFAULT '' CHECK (char_length(badge) <= 40),
  available boolean NOT NULL DEFAULT true,
  position integer NOT NULL DEFAULT 0,
  config jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(config) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.hosted_form_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES public.hosted_pages(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('feedback', 'book')),
  name text NOT NULL DEFAULT '' CHECK (char_length(name) <= 120),
  contact text NOT NULL DEFAULT '' CHECK (char_length(contact) <= 160),
  rating integer CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
  service text NOT NULL DEFAULT '' CHECK (char_length(service) <= 160),
  preferred_at timestamptz,
  message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 2000),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS hosted_pages_profile_type_idx
  ON public.hosted_pages (profile_id, type, published);
CREATE INDEX IF NOT EXISTS hosted_items_page_position_idx
  ON public.hosted_items (page_id, position);
CREATE INDEX IF NOT EXISTS hosted_items_profile_idx
  ON public.hosted_items (profile_id);
CREATE INDEX IF NOT EXISTS hosted_submissions_profile_created_idx
  ON public.hosted_form_submissions (profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS hosted_submissions_page_idx
  ON public.hosted_form_submissions (page_id, created_at DESC);

ALTER TABLE public.hosted_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hosted_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hosted_form_submissions ENABLE ROW LEVEL SECURITY;

-- Grants: least privilege. Anon can read published pages/items but never
-- the config column of hosted_pages (WiFi password lives there) and never
-- submissions. Authenticated owners get full CRUD on their own rows via
-- the policies below. Service role bypasses RLS for server functions.
REVOKE ALL ON public.hosted_pages FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.hosted_items FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.hosted_form_submissions FROM PUBLIC, anon, authenticated;

GRANT SELECT (id, profile_id, type, slug, title, description, published,
              is_primary, created_at, updated_at)
  ON public.hosted_pages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hosted_pages TO authenticated;
GRANT SELECT ON public.hosted_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hosted_items TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.hosted_form_submissions TO authenticated;
GRANT ALL ON public.hosted_pages, public.hosted_items,
             public.hosted_form_submissions TO service_role;

-- hosted_pages policies -------------------------------------------------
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

-- hosted_items policies -------------------------------------------------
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

-- hosted_form_submissions policies --------------------------------------
-- No anon policy at all: the public form posts to a server function that
-- validates, rate-limits and inserts with the service role.
DROP POLICY IF EXISTS "owner read hosted submissions" ON public.hosted_form_submissions;
CREATE POLICY "owner read hosted submissions" ON public.hosted_form_submissions
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_role(auth.uid(), 'admin')
  );

DROP POLICY IF EXISTS "owner update hosted submissions" ON public.hosted_form_submissions;
CREATE POLICY "owner update hosted submissions" ON public.hosted_form_submissions
  FOR UPDATE TO authenticated
  USING (public.owns_profile(profile_id))
  WITH CHECK (public.owns_profile(profile_id));

DROP POLICY IF EXISTS "owner delete hosted submissions" ON public.hosted_form_submissions;
CREATE POLICY "owner delete hosted submissions" ON public.hosted_form_submissions
  FOR DELETE TO authenticated
  USING (public.owns_profile(profile_id));

-- Guards: same-profile items/submissions + Free plan caps ----------------
CREATE OR REPLACE FUNCTION public.hosted_page_profile_guard()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _page_profile uuid;
BEGIN
  SELECT profile_id INTO _page_profile
  FROM public.hosted_pages WHERE id = NEW.page_id;
  IF _page_profile IS NULL OR _page_profile <> NEW.profile_id THEN
    RAISE EXCEPTION 'Hosted row does not belong to this profile';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hosted_items_profile_guard_trg ON public.hosted_items;
CREATE TRIGGER hosted_items_profile_guard_trg
  BEFORE INSERT OR UPDATE OF page_id, profile_id ON public.hosted_items
  FOR EACH ROW EXECUTE FUNCTION public.hosted_page_profile_guard();

DROP TRIGGER IF EXISTS hosted_submissions_profile_guard_trg
  ON public.hosted_form_submissions;
CREATE TRIGGER hosted_submissions_profile_guard_trg
  BEFORE INSERT OR UPDATE OF page_id, profile_id ON public.hosted_form_submissions
  FOR EACH ROW EXECUTE FUNCTION public.hosted_page_profile_guard();

CREATE OR REPLACE FUNCTION public.hosted_free_limits_guard()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _plan text;
  _count integer;
BEGIN
  -- Service-role writes (server functions) already enforce the caps after
  -- resolving the caller's plan; auth.uid() is null there. Direct
  -- authenticated writes are checked here so the caps cannot be bypassed
  -- by calling PostgREST directly.
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  SELECT plan INTO _plan FROM public.profiles WHERE id = NEW.profile_id;
  IF _plan IN ('pro', 'business') THEN
    RETURN NEW;
  END IF;
  IF TG_TABLE_NAME = 'hosted_pages' THEN
    SELECT count(*) INTO _count FROM public.hosted_pages
    WHERE profile_id = NEW.profile_id AND type = NEW.type;
    IF _count >= 1 THEN
      RAISE EXCEPTION 'Free plan includes 1 hosted page per type. Upgrade to Pro for unlimited pages.';
    END IF;
  ELSIF TG_TABLE_NAME = 'hosted_items' THEN
    SELECT count(*) INTO _count FROM public.hosted_items
    WHERE page_id = NEW.page_id;
    IF _count >= 30 THEN
      RAISE EXCEPTION 'Free plan includes up to 30 items per hosted page. Upgrade to Pro for unlimited items.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hosted_pages_free_limits_trg ON public.hosted_pages;
CREATE TRIGGER hosted_pages_free_limits_trg
  BEFORE INSERT ON public.hosted_pages
  FOR EACH ROW EXECUTE FUNCTION public.hosted_free_limits_guard();

DROP TRIGGER IF EXISTS hosted_items_free_limits_trg ON public.hosted_items;
CREATE TRIGGER hosted_items_free_limits_trg
  BEFORE INSERT ON public.hosted_items
  FOR EACH ROW EXECUTE FUNCTION public.hosted_free_limits_guard();

-- updated_at maintenance --------------------------------------------------
CREATE OR REPLACE FUNCTION public.hosted_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hosted_pages_touch_trg ON public.hosted_pages;
CREATE TRIGGER hosted_pages_touch_trg
  BEFORE UPDATE ON public.hosted_pages
  FOR EACH ROW EXECUTE FUNCTION public.hosted_touch_updated_at();

DROP TRIGGER IF EXISTS hosted_items_touch_trg ON public.hosted_items;
CREATE TRIGGER hosted_items_touch_trg
  BEFORE UPDATE ON public.hosted_items
  FOR EACH ROW EXECUTE FUNCTION public.hosted_touch_updated_at();

COMMENT ON TABLE public.hosted_pages IS
  'Hosted pages on the creator link (menu/services/pay/contact/wifi/offers/event/feedback/book). Migration 0015, apply after 0014. config is owner/server only; anon has no SELECT on it.';
COMMENT ON TABLE public.hosted_form_submissions IS
  'Feedback and booking-request submissions for hosted pages. Inserted only by the server function (service role) after validation, honeypot and rate-limit checks.';
