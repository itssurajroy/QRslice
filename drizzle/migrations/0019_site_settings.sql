-- Migration 0019: admin-managed site settings + content (Integrations & Site).
-- Apply AFTER 0018 in the Supabase SQL editor. Safe & idempotent.
--
-- What this enables (Admin > Integrations & Site, no code changes after):
-- * integrations: GA4 / GTM / Search Console / AdSense / Ezoic / Mediavine /
--   Monumetric IDs, ads.txt lines, allowlisted custom script URLs, ad
--   placements and per-plan ad visibility.
-- * site: name, logo URL, support email, announcement bar, maintenance
--   mode, SEO defaults, social links.
-- * plans: display prices/features + feature toggles (tools/hosted/ads/
--   signups). Display only: real charges still come from Razorpay plan IDs
--   in server env, which is deliberate (payment config must not be editable
--   from a web form).
-- * email: templates with {{variables}}, used once SMTP is configured in env.
-- * site_content: legal page overrides (privacy/terms/cookie/refund) and
--   guides, markdown-lite, versioned, publish/unpublish.
--
-- Security:
-- * Public sections contain only values served to every visitor anyway
--   (IDs, script URLs, display prices). No secrets, ever, in site_settings.
--   Public read is what lets the server build a dynamic CSP and ads.txt
--   from enabled vendors only.
-- * The email section is private (is_public = false): admin read/write only.
-- * Writes: RLS allows only has_role(uid, 'admin'); the server function
--   additionally re-validates every field and writes admin_audit_logs.
-- * Empty table = current hardcoded defaults in src/lib/site-settings.ts.

CREATE TABLE IF NOT EXISTS public.site_settings (
  section text PRIMARY KEY CHECK (section IN ('integrations', 'site', 'plans', 'email')),
  value jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(value) = 'object'),
  is_public boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

CREATE TABLE IF NOT EXISTS public.site_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('legal', 'guide')),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 160),
  body_markdown text NOT NULL DEFAULT '' CHECK (char_length(body_markdown) <= 60000),
  published boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid,
  UNIQUE (kind, slug)
);

CREATE INDEX IF NOT EXISTS site_content_kind_published_idx
  ON public.site_content (kind, published, slug);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.site_settings FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.site_content FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT SELECT ON public.site_content TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_content TO authenticated;
GRANT ALL ON public.site_settings, public.site_content TO service_role;

-- site_settings policies -------------------------------------------------
DROP POLICY IF EXISTS "public read public site settings" ON public.site_settings;
CREATE POLICY "public read public site settings" ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (is_public OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admin insert site settings" ON public.site_settings;
CREATE POLICY "admin insert site settings" ON public.site_settings
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admin update site settings" ON public.site_settings;
CREATE POLICY "admin update site settings" ON public.site_settings
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admin delete site settings" ON public.site_settings;
CREATE POLICY "admin delete site settings" ON public.site_settings
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- The email section must never become public, even by a buggy client.
CREATE OR REPLACE FUNCTION public.site_settings_privacy_guard()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.section = 'email' THEN
    NEW.is_public := false;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS site_settings_privacy_guard_trg ON public.site_settings;
CREATE TRIGGER site_settings_privacy_guard_trg
  BEFORE INSERT OR UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.site_settings_privacy_guard();

-- site_content policies ----------------------------------------------------
DROP POLICY IF EXISTS "public read published site content" ON public.site_content;
CREATE POLICY "public read published site content" ON public.site_content
  FOR SELECT TO anon, authenticated
  USING (published OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admin insert site content" ON public.site_content;
CREATE POLICY "admin insert site content" ON public.site_content
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admin update site content" ON public.site_content;
CREATE POLICY "admin update site content" ON public.site_content
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admin delete site content" ON public.site_content;
CREATE POLICY "admin delete site content" ON public.site_content
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Version + updated_at maintenance: every body/title change bumps version,
-- so legal pages always show a truthful version and effective date.
CREATE OR REPLACE FUNCTION public.site_content_version_guard()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.body_markdown IS DISTINCT FROM OLD.body_markdown
     OR NEW.title IS DISTINCT FROM OLD.title THEN
    NEW.version := OLD.version + 1;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS site_content_version_guard_trg ON public.site_content;
CREATE TRIGGER site_content_version_guard_trg
  BEFORE UPDATE ON public.site_content
  FOR EACH ROW EXECUTE FUNCTION public.site_content_version_guard();

-- Hosted pages moderation: admins may unpublish (update) any hosted page.
-- 0015 already lets admins read them; this adds the moderation write.
DO $$
BEGIN
  IF to_regclass('public.hosted_pages') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "admin moderate hosted pages" ON public.hosted_pages';
    EXECUTE 'CREATE POLICY "admin moderate hosted pages" ON public.hosted_pages
      FOR UPDATE TO authenticated
      USING (public.has_role(auth.uid(), ''admin''))
      WITH CHECK (public.has_role(auth.uid(), ''admin''))';
  END IF;
END $$;

COMMENT ON TABLE public.site_settings IS
  'Admin-managed site configuration (integrations/site/plans/email), one jsonb row per section. Public sections hold no secrets. Migration 0019.';
COMMENT ON TABLE public.site_content IS
  'Admin-managed legal overrides and guides, markdown-lite, versioned. Published rows are public-readable. Migration 0019.';
