-- Migration 0014: widen tool_usage_events.tool_slug to all 32 free tools.
-- Apply AFTER 0013_tool_usage_events.sql (which creates the table with the
-- original 14 slugs) in the Supabase SQL editor. Do not apply before 0013.
--
-- Safe & idempotent: re-running replaces the CHECK constraint with the
-- same full 32-slug list. The existing constraint name is not assumed --
-- every CHECK constraint on public.tool_usage_events whose definition
-- mentions tool_slug is dropped first, then one named constraint is added.
-- No rows are touched; existing events keep working because the new list
-- is a superset of the 0013 list. Slug list mirrors TOOL_SLUGS in
-- src/lib/tools-catalog.ts (the single source of truth).

DO $$
DECLARE
  _constraint record;
BEGIN
  IF to_regclass('public.tool_usage_events') IS NULL THEN
    RAISE EXCEPTION 'public.tool_usage_events does not exist. Apply migration 0013 before 0014.';
  END IF;

  FOR _constraint IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'tool_usage_events'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%tool_slug%'
  LOOP
    EXECUTE format(
      'ALTER TABLE public.tool_usage_events DROP CONSTRAINT %I',
      _constraint.conname
    );
  END LOOP;

  ALTER TABLE public.tool_usage_events
    ADD CONSTRAINT tool_usage_events_tool_slug_check
    CHECK (tool_slug IN (
      'url-qr-generator',
      'upi-qr-generator',
      'wifi-qr-generator',
      'whatsapp-qr-generator',
      'vcard-qr-generator',
      'custom-qr-generator',
      'link-in-bio-qr-generator',
      'qr-generator',
      'qr-code-scanner',
      'utm-builder',
      'bio-generator',
      'income-calculator',
      'invoice-generator',
      'rate-calculator',
      'google-review-qr-generator',
      'menu-qr-generator',
      'instagram-qr-generator',
      'social-qr-generator',
      'pdf-qr-generator',
      'bulk-qr-generator',
      'qr-poster-maker',
      'business-card-qr-generator',
      'event-qr-generator',
      'email-qr-generator',
      'phone-qr-generator',
      'location-qr-generator',
      'text-qr-generator',
      'gst-calculator',
      'emi-calculator',
      'discount-calculator',
      'hashtag-generator',
      'qr-safety-checker'
    ));
END
$$;

COMMENT ON CONSTRAINT tool_usage_events_tool_slug_check
  ON public.tool_usage_events IS
  'All 32 free-tool slugs from src/lib/tools-catalog.ts TOOL_SLUGS (migration 0014, after 0013).';
